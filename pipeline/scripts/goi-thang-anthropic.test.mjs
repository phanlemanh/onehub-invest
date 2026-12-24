// goi-thang-anthropic.test.mjs — hồ sơ _acceptance/goi-thang-anthropic (E7, E8): bước đêm doc-gop-hang-ngay.sh và bước mau-soat
// dừng sớm khi đọc gộp thoát 4 (hết tiền); nháp PL35 (label-nhap-ghep) — từ BT9 qua cửa agent — gọi API Anthropic và dừng lát khi 402.
// DB chỉ cho lớp trần chung (HT87: cửa xin tiền ở DB của riêng lượt); node giả (DOC_GOP_NODE) ghi đối số và trả mã dựng sẵn; máy chủ Anthropic giả qua ANTHROPIC_BASE_URL (tiến trình cửa
// thật, cấu hình một đường); tiến trình cửa giả cho bảng lớp lỗi; client pg giả.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { EventEmitter } from "node:events";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { PassThrough } from "node:stream";

import { apNeuThieu183 } from "../lib/ap-183-neu-thieu.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const URL_DB = process.env.DATABASE_URL;

/** Node giả: ghi đối số mỗi lần gọi, trả mã theo thứ tự `ma`. */
function nodeGia(ma) {
  const thuMuc = mkdtempSync(path.join(tmpdir(), "gta-node-"));
  const so = path.join(thuMuc, "goi.txt");
  const gia = path.join(thuMuc, "node-gia.sh");
  writeFileSync(gia, `#!/bin/bash\necho "$*" >> "${so}"\nn=$(wc -l < "${so}" | tr -d ' ')\nma=(${ma.join(" ")})\nexit "\${ma[$((n-1))]:-0}"\n`);
  chmodSync(gia, 0o755);
  const goi = () => { try { return readFileSync(so, "utf8").trim().split("\n"); } catch { return []; } };
  return { gia, goi };
}

function chayBuocDem(ma) {
  const n = nodeGia(ma);
  const r = spawnSync("bash", [path.join(ROOT, "pipeline/doc-gop-hang-ngay.sh")], {
    env: { ...process.env, DOC_GOP_NODE: n.gia, DOC_GOP_BAY_GIO: "2026-11-15T01:00:00+07:00" }, encoding: "utf8",
  });
  return { status: r.status, stderr: r.stderr, goi: n.goi() };
}

test("GTA-AC-7 bước đêm: hôm qua thoát 4 (hết tiền) → bỏ hôm kia, thoát 4, dòng JOB FAIL het-tien; thoát 3 giữ hành vi cũ", () => {
  const a = chayBuocDem([4, 0]);
  assert.equal(a.status, 4, `HET TIEN KHONG THOAT 4: ${a.stderr}`);
  assert.equal(a.goi.length, 1, `HET TIEN VAN CHAY HOM KIA: ${a.goi.join(" | ")}`);
  assert.match(a.goi[0], /hang-ngay --ngay 2026-11-14$/); // HT87: không còn trần riêng mặc định, tiền theo trần chung
  assert.ok(a.stderr.includes("JOB FAIL [doc-gop-hang-ngay] bước hom-qua mã 4"), a.stderr);
  assert.ok(a.stderr.includes("JOB FAIL [doc-gop-hang-ngay] het-tien"), a.stderr);
  const b = chayBuocDem([3, 0]);
  assert.equal(b.status, 3);
  assert.equal(b.goi.length, 2, "CHAM TRAN MA BO HOM KIA");
  const c = chayBuocDem([5, 0]);
  assert.equal(c.status, 5);
  assert.equal(c.goi.length, 1, "THIEU KHOA VAN CHAY HOM KIA");
  assert.ok(c.stderr.includes("JOB FAIL [doc-gop-hang-ngay] thieu-khoa"), c.stderr);
});

test("GTA-AC-7 mau-soat: con doc-gop thoát 4 → lỗi het_tien, main in JOB FAIL [cloud-sync] … het-tien và thoát 4; thoát 3 là chạm trần như cũ", async () => {
  const m = await import("../mau-soat-cuon-chieu.mjs");
  const cu = process.env.DOC_GOP_NODE;
  try {
    const bon = nodeGia([4]);
    process.env.DOC_GOP_NODE = bon.gia;
    const loi = await m.goiDocGopThat(["p1", "p2"], 0.05, { runId: "gta-test" }).then(() => null, (e) => e);
    assert.ok(loi?.het_tien, `MAU SOAT KHONG NHAN HET TIEN: ${loi?.message}`);
    assert.equal(bon.goi().length, 1);
    const x = m.xuLyLoiMain(loi);
    assert.equal(x.ma, 4);
    assert.ok(x.dong.includes("JOB FAIL [cloud-sync] bước mau-soat-cuon-chieu het-tien"), x.dong.join("\n"));
    const ba = nodeGia([3]);
    process.env.DOC_GOP_NODE = ba.gia;
    assert.deepEqual(await m.goiDocGopThat(["p1"], 0.05, { runId: "gta-test" }), { goi: 1, cham_tran: true });
    assert.equal(m.xuLyLoiMain(new Error("khác")).ma, 1);
  } finally {
    if (cu === undefined) delete process.env.DOC_GOP_NODE; else process.env.DOC_GOP_NODE = cu;
  }
});

/** Máy chủ Anthropic giả: ghi từng lời gọi (đường, header, thân), trả theo `tra(i)` → { status, body }. */
async function mayChuGia(tra) {
  const ghi = [];
  const sv = createServer((req, res) => {
    let b = "";
    req.on("data", (d) => (b += d));
    req.on("end", () => {
      ghi.push({ url: req.url, auth: req.headers.authorization, xkey: req.headers["x-api-key"], body: b ? JSON.parse(b) : null });
      const { status, body } = tra(ghi.length - 1);
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(body));
    });
  });
  await new Promise((r) => sv.listen(0, "127.0.0.1", r));
  return { url: `http://127.0.0.1:${sv.address().port}`, ghi, dong: () => new Promise((r) => sv.close(r)) };
}
const tinNhan = (text) => ({
  id: "msg_gia", type: "message", role: "assistant", model: "claude-haiku-5-5", content: [{ type: "text", text }],
  stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 300, output_tokens: 40 },
});
const HET_TIEN = { status: 402, body: { type: "error", error: { type: "billing_error", message: "chữ máy chủ giả không được chép" } } };

/** Client pg giả cho nhapLat: danh bạ rỗng, ba bài của khu op1, ghi lại mọi UPDATE. */
function clientGia() {
  const ghi = [];
  return {
    ghi,
    query: async (sql) => {
      if (/FROM eval_label_items i/.test(sql)) {
        return { rows: [1, 2, 3].map((i) => ({ item_id: i, ref_id: `p${i}`, co_nhap: false, text: `Bán căn S1.01-12${i}0`, group_name: "Cư dân OCP1", co_nguoi: false })) };
      }
      if (/^\s*UPDATE/i.test(sql)) { ghi.push(sql); return { rows: [], rowCount: 1 }; }
      return { rows: [] };
    },
  };
}

/** Tiến trình cửa THẬT (agent/src/runtime/cua-dong.ts qua tsx), không nạp .env của kho: tệp cấu hình thử một đường anthropic
 * (không tự lùi sang Gateway — không lời gọi mạng thật nào), sổ ai_calls trỏ vào cổng đóng (bộ ghi fail-soft, không chạm DB). */
function chayCuaThat(env) {
  return (_root, doiSo) => spawn("node", ["--import", "tsx", "src/runtime/cua-dong.ts", ...doiSo], {
    cwd: path.join(ROOT, "agent"), stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, ...env },
  });
}
function cauHinhThu() {
  const dir = mkdtempSync(path.join(tmpdir(), "gta-cau-hinh-"));
  const tep = path.join(dir, "model-agent.json");
  writeFileSync(tep, JSON.stringify({
    phien_ban: 1, mac_dinh: "haiku", tu_lui: false,
    model: { haiku: { gateway: "anthropic/claude-haiku-5.5", duong: ["anthropic"], gia_vao: 0.1, gia_ra: 0.5 } },
    agent: { "label-nhap-ghep": { model: "haiku", tran_usd: 1 } },
  }));
  return tep;
}

test("GTA-AC-8 nháp PL35 qua cửa agent (BT9), đầu-cuối với tiến trình cửa thật: POST /v1/messages model claude-haiku-5-5, khoá ANTHROPIC_API_KEY, trần MAX_TOKEN_RA; thiếu khoá → lời đầu lớp cau-hinh, dừng lát; 402 bài đầu → dừng lát", { skip: !URL_DB && "thiếu DATABASE_URL", timeout: 60000 }, async () => {
  await apNeuThieu183(URL_DB);
  const l = await import("../label-nhap-ghep.mjs");
  const sv = await mayChuGia(() => ({ status: 200, body: tinNhan('{"building":{"v":null,"trich":""}}') }));
  const env = { MODEL_AGENT_CAU_HINH: cauHinhThu(), ANTHROPIC_BASE_URL: sv.url, ANTHROPIC_API_KEY: "khoa-gia-gta", AI_GATEWAY_API_KEY: "", DATABASE_URL: "postgres://127.0.0.1:9/x", AI_SPEND_DATABASE_URL: URL_DB };
  try {
    const tacTu = await l.tacTuCua({ chay: chayCuaThat(env) });
    assert.equal(tacTu.model, "anthropic/claude-haiku-5.5");
    const tl = await tacTu({ chu: "Bán căn", toa: ["S1.01"], truc: [] }, { trace: "gta/1" });
    assert.deepEqual(tl, { building: { v: null, trich: "" } });
    assert.equal(sv.ghi.length, 1);
    assert.equal(sv.ghi[0].url, "/v1/messages");
    assert.equal(sv.ghi[0].body.model, "claude-haiku-5-5");
    assert.ok(sv.ghi[0].auth === "Bearer khoa-gia-gta" || sv.ghi[0].xkey === "khoa-gia-gta", "KHOA KHONG TU ANTHROPIC_API_KEY");
    assert.equal(sv.ghi[0].body.temperature, undefined, "GUI TEMPERATURE CHO HAIKU 5.5");
    assert.equal(sv.ghi[0].body.thinking, undefined, "GUI THINKING");
    assert.equal(sv.ghi[0].body.max_tokens, l.MAX_TOKEN_RA, "TRAN TOKEN RA KHONG PHAI MAX_TOKEN_RA");
    assert.match(String(sv.ghi[0].body.system), /ba ô vị trí/);
    assert.match(JSON.stringify(sv.ghi[0].body.messages), /Danh sách toà: S1\.01/);
    assert.equal(typeof (await tacTu.dong()), "number", "CUA KHONG TRA DA_CHI");

    // Thiếu khoá: cửa mở (khoá đọc lúc gọi), lời đầu trả lớp cau-hinh → lát dừng, không lời nào tới máy chủ.
    const thieu = await l.tacTuCua({ chay: chayCuaThat({ ...env, ANTHROPIC_API_KEY: "" }) });
    const kqThieu = await l.nhapLat(clientGia(), { lat: "hai-khu-ghep", tacTu: thieu });
    await thieu.dong();
    assert.equal(kqThieu.cua_hong, "cau-hinh", `THIEU KHOA KHONG DUNG LAT: ${JSON.stringify(kqThieu)}`);
    assert.equal(kqThieu.goi, 1);
    assert.match(String(kqThieu.loi_cuoi), /ANTHROPIC_API_KEY/);
    assert.equal(sv.ghi.length, 1, "THIEU KHOA VAN GOI");
  } finally {
    await sv.dong();
  }
  const sv2 = await mayChuGia(() => HET_TIEN);
  try {
    const tacTu = await l.tacTuCua({ chay: chayCuaThat({ ...env, ANTHROPIC_BASE_URL: sv2.url }) });
    const c = clientGia();
    const kq = await l.nhapLat(c, { lat: "hai-khu-ghep", tacTu });
    await tacTu.dong();
    assert.equal(sv2.ghi.length, 1, `HET TIEN VAN GOI TIEP: ${sv2.ghi.length}`);
    assert.equal(kq.het_tien, true, kq.loi_cuoi);
    assert.equal(kq.goi, 1);
    assert.equal(c.ghi.length, 0, "HET TIEN VAN GHI NHAP");
    assert.ok(!String(kq.loi_cuoi).includes("chữ máy chủ giả"), kq.loi_cuoi);
  } finally {
    await sv2.dong();
  }
});

/** Tiến trình cửa giả: trả lần lượt theo kịch bản; ghi mỗi dòng vào. */
function cuaGia(kichBan) {
  const gui = [];
  const chay = () => {
    const tt = new EventEmitter();
    tt.stdin = new PassThrough();
    tt.stdout = new PassThrough();
    tt.stdout.on("end", () => setImmediate(() => tt.emit("close", 0, null)));
    tt.stdout.write(JSON.stringify({ san: true, viec: "label-nhap-ghep", model: "anthropic/claude-haiku-5.5", tran_usd: 1 }) + "\n");
    let buf = "";
    tt.stdin.on("data", (ch) => {
      buf += ch;
      for (let k = buf.indexOf("\n"); k >= 0; k = buf.indexOf("\n")) {
        const v = JSON.parse(buf.slice(0, k));
        buf = buf.slice(k + 1);
        gui.push(v);
        const r = kichBan[(gui.length - 1) % kichBan.length];
        if (r === "chet") { tt.stdout.end(); return; }
        tt.stdout.write(JSON.stringify({ id: v.id, ...r }) + "\n");
      }
    });
    tt.stdin.on("finish", () => { tt.stdout.write(JSON.stringify({ het: true, da_chi: 0 }) + "\n"); tt.stdout.end(); });
    return tt;
  };
  return { chay, gui };
}

test("GTA-AC-8 nháp PL35 qua cửa: lớp lỗi của cửa → dừng lát sau đúng một lời (het-tien, khoa, het-tran, cau-hinh, chet); lỗi máy chủ thì đi tiếp", async () => {
  const l = await import("../label-nhap-ghep.mjs");
  const OBJ = { ok: true, text: '{"building":{"v":null,"trich":""}}', finish: "end_turn", usage: { in: 1, out: 1 } };
  const BANG = [
    ["het-tien", (kq) => kq.het_tien === true],
    ["khoa", (kq) => kq.khoa_sai === true],
    ["het-tran", (kq) => kq.het_tran === true],
    ["cau-hinh", (kq) => kq.cua_hong === "cau-hinh"],
  ];
  for (const [lop, dung] of BANG) {
    const g = cuaGia([{ ok: false, lop, loi: `Loi: ${lop}` }, OBJ]);
    const kq = await l.nhapLat(clientGia(), { lat: "hai-khu-ghep", tacTu: await l.tacTuCua({ chay: g.chay }) });
    assert.equal(g.gui.length, 1, `${lop}: VAN GOI TIEP ${g.gui.length}`);
    assert.ok(dung(kq), `${lop}: ${JSON.stringify(kq)}`);
  }
  const chet = cuaGia(["chet"]);
  const kqChet = await l.nhapLat(clientGia(), { lat: "hai-khu-ghep", tacTu: await l.tacTuCua({ chay: chet.chay }) });
  assert.equal(kqChet.cua_hong, "chet");
  assert.equal(kqChet.goi, 1);
  const mc = cuaGia([{ ok: false, lop: "may-chu", loi: "APICallError: 500" }, OBJ, OBJ]);
  const c = clientGia();
  const kqMc = await l.nhapLat(c, { lat: "hai-khu-ghep", tacTu: await l.tacTuCua({ chay: mc.chay }) });
  assert.equal(mc.gui.length, 3, "LOI MAY CHU LAM DUNG LAT");
  assert.equal(kqMc.loi, 1);
  assert.equal(c.ghi.length, 2);
  // Bảng lớp → lỗi của lát.
  assert.ok(l.loiTuCua({ lop: "het-tien" }) instanceof l.LoiHetTien);
  assert.ok(l.loiTuCua({ lop: "khoa" }) instanceof l.LoiKhoa);
  assert.ok(l.loiTuCua({ lop: "het-tran" }) instanceof l.LoiHetTran);
  assert.equal(l.loiTuCua({ lop: "cau-hinh" }).lop_dung, "cau-hinh");
  assert.ok(l.loiTuCua({ lop: "het-tran-chung" }) instanceof l.LoiHetTran); // HT87: hết trần chung cũng dừng cả lát
  assert.equal(l.loiTuCua({ lop: "tran-khong-doc-duoc" }).lop_dung, "tran-khong-doc-duoc");
  assert.equal(l.loiTuCua({ lop: "may-chu" }).lop_dung, undefined);
});
