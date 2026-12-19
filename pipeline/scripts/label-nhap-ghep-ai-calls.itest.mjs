// label-nhap-ghep-ai-calls.itest.mjs — va-nhap-ghep-luu-dang-tra-loi E4b (AC-4): câu ghi sổ của nhapLat chạy trên bảng ai_calls
// THẬT dựng từ db/migrations/052_ai_calls.sql trong một lược đồ tạm, trong giao dịch ROLLBACK. Chạy trên cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_vng --chay-trong node --test pipeline/scripts/label-nhap-ghep-ai-calls.itest.mjs
// Không đọc bảng nào của DB (client lai: câu ai_calls đi DB thật, câu đọc lát/danh bạ do giả trả) — nên chạy được trên DB trống.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import pg from "pg";

import * as l from "../label-nhap-ghep.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const SQL_052 = readFileSync(path.join(ROOT, "db/migrations/052_ai_calls.sql"), "utf8");
const URL = process.env.DATABASE_URL;
const CHU_BAI = (i) => `Bán căn S1.01 mã bài itest ${i}`;
const OBJ = '{"building":{"v":"S1.01","trich":"S1.01"}}';
const tin = (text, stop, out) => ({ content: [{ type: "text", text }], stop_reason: stop, usage: { input_tokens: 300, output_tokens: out } });

/** Client lai: câu INSERT ai_calls chạy trên DB thật; câu đọc lát/danh bạ và UPDATE draft do giả trả. */
function clientLai(that, n) {
  return {
    query: async (sql, params) => {
      if (/INSERT INTO ai_calls/.test(sql)) return that.query(sql, params);
      if (/FROM eval_label_items i/.test(sql)) {
        return { rows: Array.from({ length: n }, (_, k) => ({ item_id: k + 1, ref_id: `p${k + 1}`, co_nhap: false, text: CHU_BAI(k + 1), group_name: "Cư dân OCP1", co_nguoi: false })) };
      }
      if (/^\s*UPDATE/i.test(sql)) return { rows: [], rowCount: 1 };
      return { rows: [] };
    },
  };
}
const tacTu = () => {
  const kb = [tin(OBJ, "end_turn", 120), tin('{"building":{"v":"PR5","trich', "max_tokens", 8000), Object.assign(new Error("máy chủ giả 500"), { status: 500 })];
  let i = 0;
  return l.tacTuAnthropic({
    model: "anthropic/claude-haiku-5.5",
    taoClient: () => ({ messages: { create: async () => { const x = kb[i++]; if (x instanceof Error) throw x; return x; } } }),
  });
};

test("VNG-AC-4b sổ ai_calls trên bảng thật của 052: ba dòng đúng cột, không chữ; lược đồ không có bảng → một WARN (đối chứng)", { skip: !URL && "thiếu DATABASE_URL" }, async () => {
  process.env.ANTHROPIC_API_KEY ??= "khoa-gia-vng";
  const c = new pg.Client({ connectionString: URL });
  await c.connect();
  const lt = `vng_${process.pid}`;
  try {
    await c.query("BEGIN");
    await c.query(`CREATE SCHEMA ${lt}`);
    await c.query(`SET LOCAL search_path = ${lt}`);
    await c.query(SQL_052);
    const warn = [];
    const kq = await l.nhapLat(clientLai(c, 3), { lat: "hai-khu-ghep", tacTu: tacTu(), log: (d) => warn.push(d) });
    assert.deepEqual(warn, [], `CAU GHI ai_calls LOI TREN BANG THAT: ${warn.join(" | ")}`);
    assert.equal(kq.goi, 3);
    const { rows } = await c.query(`SELECT khach, viec, model, input_tokens, output_tokens, latency_ms, ok, loi, trace FROM ${lt}.ai_calls ORDER BY id`);
    assert.equal(rows.length, 3, "SO DONG ai_calls");
    assert.deepEqual(rows.map((r) => [r.khach, r.viec, r.model]), Array(3).fill(["pipeline", "label-nhap-ghep", "anthropic/claude-haiku-5.5"]));
    assert.deepEqual(rows.map((r) => r.ok), [true, false, false]);
    assert.deepEqual(rows.map((r) => r.loi), [null, "dang:cat-max-tokens", "goi"]);
    assert.deepEqual(rows.map((r) => r.trace), ["hai-khu-ghep/1", "hai-khu-ghep/2", "hai-khu-ghep/3"]);
    assert.deepEqual(rows.map((r) => [r.input_tokens, r.output_tokens]), [[300, 120], [300, 8000], [null, null]]);
    assert.ok(rows.every((r) => r.latency_ms >= 0));
    const tat = JSON.stringify(rows);
    for (let k = 1; k <= 3; k++) assert.ok(!tat.includes(CHU_BAI(k)), "SO CHUA CHU BAI");

    // Đối chứng cùng fixture: lược đồ trống (không có ai_calls) → đúng một WARN gọi 42P01, lát vẫn chạy hết.
    await c.query("SAVEPOINT trong");
    await c.query(`CREATE SCHEMA ${lt}_trong`);
    await c.query(`SET LOCAL search_path = ${lt}_trong`);
    const warn2 = [];
    const c2 = clientLai({ query: async (sql, p) => { await c.query("SAVEPOINT g"); try { const r = await c.query(sql, p); await c.query("RELEASE SAVEPOINT g"); return r; } catch (e) { await c.query("ROLLBACK TO SAVEPOINT g"); throw e; } } }, 3);
    const kq2 = await l.nhapLat(c2, { lat: "hai-khu-ghep", tacTu: tacTu(), log: (d) => warn2.push(d) });
    assert.equal(warn2.length, 1, warn2.join(" | "));
    assert.match(warn2[0], /^JOB WARN \[label-nhap-ghep\] ai_calls: .*42P01/);
    assert.equal(kq2.goi, 3);
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
});
