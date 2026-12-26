// label-nhap-ghep-ai-calls.itest.mjs — va-nhap-ghep-luu-dang-tra-loi E4b, từ BT9 (mot-cua-goi-model) đo đường ĐẦU-CUỐI: nhapLat →
// tiến trình cửa agent THẬT (agent/src/runtime/cua-dong.ts) → máy chủ Anthropic giả → sổ ai_calls do cửa ghi trên bảng THẬT dựng
// từ db/migrations/052_ai_calls.sql trong một lược đồ tạm. Tiến trình cửa có kết nối riêng nên lược đồ phải commit; tệp xoá nó
// ở cuối. Chạy trên cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_vng --chay-trong node --test pipeline/scripts/label-nhap-ghep-ai-calls.itest.mjs
// Không đọc bảng nào của DB (câu đọc lát/danh bạ của nhapLat do client giả trả) — chạy được trên DB trống. Không lời gọi mạng
// thật: cấu hình model thử một đường anthropic, không tự lùi; không nạp .env của kho.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import pg from "pg";

import * as l from "../label-nhap-ghep.mjs";
import { apNeuThieu183 } from "../lib/ap-183-neu-thieu.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SQL_052 = readFileSync(path.join(ROOT, "db/migrations/052_ai_calls.sql"), "utf8");
const URL_DB = process.env.DATABASE_URL;
const CHU_BAI = (i) => `Bán căn S1.01 mã bài itest ${i}`;
const OBJ = '{"building":{"v":"S1.01","trich":"S1.01"}}';
const tin = (text, stop, out) => ({
  status: 200,
  body: { id: "msg_gia", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text }], stop_reason: stop, stop_sequence: null, usage: { input_tokens: 300, output_tokens: out } },
});
// Ba lời: đạt · cắt ở max_tokens · 400 (lỗi khác — lát đi tiếp; 5xx thì SDK tự thử lại nên không dùng).
const KICH_BAN = [tin(OBJ, "end_turn", 120), tin('{"building":{"v":"PR5","trich', "max_tokens", 8000),
  { status: 400, body: { type: "error", error: { type: "invalid_request_error", message: "chữ máy chủ giả không được chép" } } }];

async function mayChuGia() {
  const ghi = [];
  const sv = createServer((req, res) => {
    let b = "";
    req.on("data", (d) => (b += d));
    req.on("end", () => {
      ghi.push(b ? JSON.parse(b) : null);
      const { status, body } = KICH_BAN[Math.min(ghi.length - 1, KICH_BAN.length - 1)];
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(body));
    });
  });
  await new Promise((r) => sv.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${sv.address().port}`, ghi, dong: () => new Promise((r) => sv.close(r)) };
}

function cauHinhThu() {
  const tep = path.join(mkdtempSync(path.join(tmpdir(), "vng-cau-hinh-")), "model-agent.json");
  writeFileSync(tep, JSON.stringify({
    phien_ban: 1, mac_dinh: "haiku", tu_lui: false,
    model: { haiku: { gateway: "anthropic/claude-haiku-5.5", duong: ["anthropic"], gia_vao: 0.1, gia_ra: 0.5 } },
    agent: { "label-nhap-ghep": { model: "haiku", tran_usd: 1 } },
  }));
  return tep;
}

/** DATABASE_URL trỏ lược đồ `lt` (search_path qua tham số options của chuỗi kết nối). */
function urlLuocDo(lt) {
  const u = new URL(URL_DB);
  u.searchParams.set("options", `-c search_path=${lt}`);
  return u.toString();
}
const chayCua = (env) => (_root, doiSo) => spawn("node", ["--import", "tsx", "src/runtime/cua-dong.ts", ...doiSo], {
  cwd: path.join(ROOT, "agent"), stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, ...env },
});

/** Client pg giả cho nhapLat: danh bạ rỗng, n bài của khu op1. */
const clientGia = (n) => ({
  query: async (sql) => {
    if (/FROM eval_label_items i/.test(sql)) {
      return { rows: Array.from({ length: n }, (_, k) => ({ item_id: k + 1, ref_id: `p${k + 1}`, co_nhap: false, text: CHU_BAI(k + 1), group_name: "Cư dân OCP1", co_nguoi: false })) };
    }
    if (/^\s*UPDATE/i.test(sql)) return { rows: [], rowCount: 1 };
    return { rows: [] };
  },
});

test("VNG-AC-4b + BT9 sổ ai_calls do cửa agent ghi trên bảng thật của 052: mỗi lời một dòng đúng cột, không chữ; lược đồ không có bảng → lát vẫn chạy hết (đối chứng)", { skip: !URL_DB && "thiếu DATABASE_URL", timeout: 90000 }, async () => {
  const ten = new URL(URL_DB).pathname.slice(1);
  assert.ok(/^oneinvest_/.test(ten), `itest chỉ chạy trên DB dùng một lần oneinvest_*, nhận ${ten}`);
  const c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
  const lt = `vng_bt9_${process.pid}`;
  const sv = await mayChuGia();
  const env = { MODEL_AGENT_CAU_HINH: cauHinhThu(), ANTHROPIC_BASE_URL: sv.url, ANTHROPIC_API_KEY: "khoa-gia-vng", AI_GATEWAY_API_KEY: "", AI_SPEND_DATABASE_URL: URL_DB };
  await apNeuThieu183(URL_DB);
  try {
    await c.query(`CREATE SCHEMA ${lt}`);
    await c.query(`SET search_path = ${lt}`);
    await c.query(SQL_052);
    await c.query("RESET search_path");

    const tacTu = await l.tacTuCua({ chay: chayCua({ ...env, DATABASE_URL: urlLuocDo(lt) }) });
    const kq = await l.nhapLat(clientGia(3), { lat: "hai-khu-ghep", tacTu });
    await tacTu.dong();
    assert.equal(kq.goi, 3);
    assert.equal(sv.ghi.length, 3, "SO LOI TOI MAY CHU");
    const { rows } = await c.query(`SELECT khach, viec, model, input_tokens, output_tokens, latency_ms, ok, loi, trace FROM ${lt}.ai_calls ORDER BY id`);
    assert.equal(rows.length, 3, "SO DONG ai_calls — moi loi qua cua mot dong");
    assert.deepEqual(rows.map((r) => [r.khach, r.viec]), Array(3).fill(["pipeline", "label-nhap-ghep"]));
    assert.ok(rows.every((r) => /claude-haiku/.test(r.model) && r.model === rows[0].model), `model: ${rows.map((r) => r.model)}`);
    assert.deepEqual(rows.map((r) => r.ok), [true, false, false]);
    assert.equal(rows[0].loi, null);
    assert.equal(rows[1].loi, "dau-ra:cat-max-tokens");
    assert.ok(rows[2].loi && rows[2].loi.length <= 80, `loi: ${rows[2].loi}`);
    assert.deepEqual(rows.map((r) => r.trace), ["hai-khu-ghep/1", "hai-khu-ghep/2", "hai-khu-ghep/3"]);
    assert.deepEqual(rows.map((r) => [r.input_tokens, r.output_tokens]), [[300, 120], [300, 8000], [null, null]]);
    assert.ok(rows.every((r) => r.latency_ms >= 0));
    const tat = JSON.stringify(rows);
    for (let k = 1; k <= 3; k++) assert.ok(!tat.includes(CHU_BAI(k)), "SO CHUA CHU BAI");
    assert.ok(!tat.includes("chữ máy chủ giả"), "SO CHEP THAN LOI NHA CUNG CAP");

    // Đối chứng cùng fixture: lược đồ trống (không có ai_calls) → cửa ghi sổ hỏng nhưng không giữ lượt; lát chạy hết, 0 dòng.
    await c.query(`CREATE SCHEMA ${lt}_trong`);
    sv.ghi.length = 0;
    const tacTu2 = await l.tacTuCua({ chay: chayCua({ ...env, DATABASE_URL: urlLuocDo(`${lt}_trong`) }) });
    const t2 = await l.nhapLat(clientGia(3), { lat: "hai-khu-ghep", tacTu: tacTu2 });
    await tacTu2.dong();
    assert.equal(t2.goi, 3);
    assert.equal(sv.ghi.length, 3);
    assert.equal((await c.query(`SELECT count(*)::int n FROM ${lt}.ai_calls`)).rows[0].n, 3, "DOI CHUNG GHI NHAM LUOC DO");
  } finally {
    await sv.dong();
    await c.query(`DROP SCHEMA IF EXISTS ${lt} CASCADE`).catch(() => {});
    await c.query(`DROP SCHEMA IF EXISTS ${lt}_trong CASCADE`).catch(() => {});
    await c.end();
  }
});
