// label-nhap-ghep-dang.test.mjs — va-nhap-ghep-luu-dang-tra-loi E1–E5 (+ chiều đỏ của E6): trần token ra, bảy dạng trả lời,
// đếm theo dạng, tệp --ghi-dang. Từ BT9 (mot-cua-goi-model) nháp gọi model qua cửa agent: tác tử là tacTuCua thật nói với một
// tiến trình cửa giả theo giao thức dòng của agent/src/runtime/cua-dong.ts; sổ ai_calls do cửa ghi (agent/tests/cua-mot-loi.test.ts),
// đường ống không ghi. Không DB, không mạng: client pg giả ghi lại câu lệnh.
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

import * as l from "../label-nhap-ghep.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CHAN_DOAN = path.join(ROOT, "pipeline/scripts/label-nhap-ghep-chan-doan.mjs");

/** Tham số gửi đi phải mang trần MAX_TOKEN_RA — sai thì gọi tên chỗ. */
function kiemTran(maxTokens, cho) {
  if (maxTokens !== l.MAX_TOKEN_RA) throw new Error(`TRAN SAI ${cho}: ${maxTokens} != ${l.MAX_TOKEN_RA}`);
}

/** Dòng trả của cửa cho một lời gọi thành công (finish giữ nguyên stop_reason của đường anthropic). */
const tinNhan = (text, stop = "end_turn", out = 40) => ({
  ok: true, text: text ?? "", finish: stop, model: "anthropic/claude-haiku-5.5", duong: "anthropic", usage: { in: 300, out }, loi_ra: null,
});
/** Tiến trình cửa giả: trả lần lượt theo kịch bản (vòng lại); ghi mỗi dòng vào và đối số dòng lệnh. */
function cuaGia(kichBan) {
  const gui = [], doiSo = [];
  const chay = (_root, ds) => {
    doiSo.push(ds);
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
        tt.stdout.write(JSON.stringify({ id: v.id, ...kichBan[(gui.length - 1) % kichBan.length] }) + "\n");
      }
    });
    tt.stdin.on("finish", () => { tt.stdout.write(JSON.stringify({ het: true, da_chi: 0.001 }) + "\n"); tt.stdout.end(); });
    return tt;
  };
  return { chay, gui, doiSo };
}

const OBJ = '```json\n{"building":{"v":"S1.01","trich":"S1.01"},"stack":{"v":null,"trich":null},"unit_number":{"v":null,"trich":null}}\n```';
const CHU_BAI = (i) => `Bán căn S1.01 tầng cao mã bài ${i} view hồ`;

/** Client pg giả cho nhapLat: danh bạ rỗng, n bài của khu op1; ghi lại UPDATE và mọi câu nhắm ai_calls. */
function clientPg(n) {
  const upd = [], ai = [];
  return {
    upd, ai,
    query: async (sql, params) => {
      if (/FROM eval_label_items i/.test(sql)) {
        return { rows: Array.from({ length: n }, (_, k) => ({ item_id: k + 1, ref_id: `p${k + 1}`, co_nhap: false, text: CHU_BAI(k + 1), group_name: "Cư dân OCP1", co_nguoi: false })) };
      }
      if (/^\s*UPDATE/i.test(sql)) { upd.push(params); return { rows: [], rowCount: 1 }; }
      if (/ai_calls/.test(sql)) { ai.push({ sql, params }); return { rows: [], rowCount: 1 }; }
      return { rows: [] };
    },
  };
}

/** Bốn bài: object · cắt ở max_tokens · mảng · lỗi gọi (máy chủ 500, cửa phân lớp may-chu). */
const KICH_BAN_4 = () => [
  tinNhan(OBJ, "end_turn", 120), tinNhan('{"building":{"v":"PR5","trich', "max_tokens", 8000),
  tinNhan('[{"building":{"v":null}},{"building":{"v":null}}]'), { ok: false, lop: "may-chu", loi: "APICallError: máy chủ giả 500" },
];
const tacTuGia = async (kb) => {
  const ca = cuaGia(kb);
  return { ca, tacTu: await l.tacTuCua({ chay: ca.chay }) };
};

// ---- E1 · AC-1 ----
test("VNG-AC-1 trần token ra 8000 gửi qua cửa (đối số mở cửa và mỗi lời), bằng MAX_TOKEN_RA của đọc gộp S03; đột biến 600 đỏ gọi tên chỗ", async () => {
  const doc = readFileSync(path.join(ROOT, "agent/src/enrich/doc-gop-s03/doc.ts"), "utf8");
  const m = doc.match(/export const MAX_TOKEN_RA = (\d+);/);
  assert.ok(m, "KHONG THAY MAX_TOKEN_RA TRONG doc-gop-s03/doc.ts");
  assert.equal(l.MAX_TOKEN_RA, Number(m[1]), "MAX_TOKEN_RA LECH DOC GOP S03");
  assert.equal(l.MAX_TOKEN_RA, 8000);

  const { ca, tacTu } = await tacTuGia([tinNhan(OBJ)]);
  await tacTu({ chu: "x", toa: ["S1.01"], truc: [] }, { trace: "lat/1" });
  assert.equal(ca.doiSo[0][0], "label-nhap-ghep", "TEN VIEC CUA CUA");
  kiemTran(Number(ca.doiSo[0][ca.doiSo[0].indexOf("--max-tokens") + 1]), "doi-so");
  kiemTran(ca.gui[0].max_tokens, "loi");
  assert.deepEqual(Object.keys(ca.gui[0]).sort(), ["id", "input", "kieu_ra", "max_tokens", "system", "trace"], "LOI GUI CUA MANG KHOA LA");
  assert.equal(ca.gui[0].kieu_ra, "json-object");
  assert.equal(ca.gui[0].trace, "lat/1");
  assert.match(ca.gui[0].system, /ba ô vị trí/);
  assert.match(ca.gui[0].input, /Danh sách toà: S1\.01/);

  // Chiều đỏ, cùng fixture: trần 600 tiêm vào dòng gửi và vào đối số → kiemTran ném, gọi tên chỗ.
  assert.throws(() => kiemTran({ ...ca.gui[0], max_tokens: 600 }.max_tokens, "loi"), /TRAN SAI loi: 600/);
  assert.throws(() => kiemTran(Number("600"), "doi-so"), /TRAN SAI doi-so: 600/);
});

// ---- E2 · AC-2 ----
const MA_TRAN = [
  ["tu-choi", { text: OBJ, stop: "refusal" }, "tu-choi"],
  ["object trong rào json", { text: OBJ, stop: "end_turn" }, "object"],
  ["cắt ở max_tokens", { text: '{"building":{"v":"PR5","trich', stop: "max_tokens" }, "cat-max-tokens"],
  ["chữ rỗng", { text: "", stop: "end_turn" }, "rong"],
  ["mảng", { text: '[{"building":{"v":null}},{"building":{"v":null}}]', stop: "end_turn" }, "mang"],
  ["không ngoặc", { text: "xin lỗi, tôi không biết", stop: "end_turn" }, "khong-ngoac"],
  ["JSON hỏng", { text: '{"building": {"v": "S1",, }', stop: "end_turn" }, "json-hong"],
  ["ưu tiên: object đủ mà stop max_tokens", { text: OBJ, stop: "max_tokens" }, "object"],
  ["ưu tiên: stop length của gateway", { text: '{"building":{"v":"S', stop: "length" }, "cat-max-tokens"],
];
test("VNG-AC-2 bảy dạng trả lời + hai ca ưu tiên, ma trận viết trước", () => {
  assert.deepEqual([...l.DANG], ["tu-choi", "object", "cat-max-tokens", "rong", "mang", "khong-ngoac", "json-hong"]);
  assert.equal(MA_TRAN.length, l.DANG.length + 2, "MA TRAN THIEU CA");
  assert.deepEqual(new Set(MA_TRAN.slice(0, 7).map((x) => x[2])), new Set(l.DANG), "MA TRAN KHONG PHU DU BAY DANG");
  for (const [ten, vao, mong] of MA_TRAN) assert.equal(l.dangTraLoi(vao).dang, mong, `ca «${ten}»`);
  assert.deepEqual(Object.keys(l.dangTraLoi({ text: OBJ, stop: "end_turn" }).o), ["building", "stack", "unit_number"]);
});

// ---- E3 · AC-3 ----
test("VNG-AC-3 lỗi mang dạng; nhapLat đếm theo dạng; dòng in ghim", async () => {
  const cat = await tacTuGia([tinNhan('{"building":{"v":"PR5","trich', "max_tokens", 8000)]);
  await assert.rejects(cat.tacTu({ chu: "x", toa: [], truc: [] }), /trả lời của model không phải object JSON \(dạng: cat-max-tokens\)/);

  const { tacTu } = await tacTuGia(KICH_BAN_4());
  const kq = await l.nhapLat(clientPg(4), { lat: "hai-khu-ghep", tacTu });
  assert.deepEqual(kq.dang, { object: 1, "cat-max-tokens": 1, mang: 1, "loi-goi": 1 });
  assert.equal(kq.loi, 3);
  assert.equal(kq.ghi, 1);
  assert.equal(l.dongDang(kq.dang), "dạng trả lời: object 1 · cat-max-tokens 1 · mang 1 · loi-goi 1");

  // Đối chứng dương: lát toàn object.
  const ok = await tacTuGia([tinNhan(OBJ)]);
  const kq2 = await l.nhapLat(clientPg(3), { lat: "hai-khu-ghep", tacTu: ok.tacTu });
  assert.deepEqual(kq2.dang, { object: 3 });
  assert.equal(kq2.loi, 0);
  assert.equal(kq2.ghi, 3);
});

// ---- E4 · AC-4 (BT9: sổ ai_calls dời về cửa agent) ----
test("VNG-AC-4 mỗi lời gọi đi qua cửa mang trace <lát>/<item_id>; đường ống không ghi ai_calls (kể cả --thu); --thu không ghi nháp", async () => {
  const pg = clientPg(4);
  const { ca, tacTu } = await tacTuGia(KICH_BAN_4());
  const kq = await l.nhapLat(pg, { lat: "hai-khu-ghep", tacTu });
  assert.equal(kq.goi, 4);
  assert.equal(ca.gui.length, 4, "SO LOI QUA CUA");
  assert.deepEqual(ca.gui.map((x) => x.trace), ["hai-khu-ghep/1", "hai-khu-ghep/2", "hai-khu-ghep/3", "hai-khu-ghep/4"]);
  assert.equal(pg.ai.length, 0, "DUONG ONG VAN GHI ai_calls — so la cua cua agent");
  // Chữ bài chỉ đi trong lời gửi model, không vào trace (trace là cột của sổ ai_calls).
  for (const x of ca.gui) for (let k = 1; k <= 4; k++) assert.ok(!String(x.trace).includes(CHU_BAI(k)), `TRACE CHUA CHU BAI ${k}`);

  const thu = clientPg(4);
  const t = await tacTuGia(KICH_BAN_4());
  await l.nhapLat(thu, { lat: "hai-khu-ghep", tacTu: t.tacTu, thu: true });
  assert.equal(thu.ai.length, 0, "--thu ghi ai_calls");
  assert.equal(thu.upd.length, 0, "--thu ghi draft");
  assert.equal(t.ca.gui.length, 4, "--thu van goi qua cua");
});

// ---- E5 · AC-5 ----
test("VNG-AC-5 tệp --ghi-dang: dòng đầu xuất xứ, mỗi lời gọi một dòng; chữ đầu/cuối chỉ khi không đọc được; không cờ không tệp", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "vng-dang-"));
  const tep = path.join(dir, "dang.jsonl");
  await l.nhapLat(clientPg(4), { lat: "hai-khu-ghep", tacTu: (await tacTuGia(KICH_BAN_4())).tacTu, ghiDang: tep, dauDang: { sha: "abc" } });
  const dong = readFileSync(tep, "utf8").trim().split("\n").map((x) => JSON.parse(x));
  assert.equal(dong.length, 5);
  assert.equal(dong[0].dau, true);
  assert.equal(dong[0].sha, "abc");
  assert.equal(dong[0].max_token_ra, 8000);
  assert.equal(dong[0].model, "anthropic/claude-haiku-5.5", "DONG DAU THIEU MODEL CUA CUA");
  const goi = dong.slice(1);
  for (const d of goi) for (const k of ["item_id", "dang", "ghi_draft", "stop", "in", "out", "ky_tu"]) assert.ok(k in d, `thiếu khoá ${k}`);
  assert.deepEqual(goi.map((d) => d.dang), ["object", "cat-max-tokens", "mang", "loi-goi"]);
  assert.deepEqual(goi.map((d) => d.ghi_draft), [true, false, false, false]);
  assert.deepEqual(goi.map((d) => d.in), [300, 300, 300, null]);
  assert.deepEqual(goi.map((d) => d.out), [120, 8000, 40, null]);
  assert.ok(!("dau" in goi[0]) && !("cuoi" in goi[0]), "dòng object không kèm chữ");
  assert.ok(goi[1].dau.startsWith('{"building":{"v":"PR5"') && goi[1].dau.length <= 160 && goi[1].cuoi.length <= 160);
  assert.ok("dau" in goi[2]);
  assert.ok(!("dau" in goi[3]), "lỗi gọi không có chữ");

  // --thu vẫn ghi tệp; không cờ thì không tệp nào.
  const tep2 = path.join(dir, "thu.jsonl");
  await l.nhapLat(clientPg(2), { lat: "hai-khu-ghep", tacTu: (await tacTuGia([tinNhan(OBJ)])).tacTu, thu: true, ghiDang: tep2 });
  assert.equal(readFileSync(tep2, "utf8").trim().split("\n").length, 3);
  const dir2 = mkdtempSync(path.join(tmpdir(), "vng-khong-co-"));
  const cwd = process.cwd();
  const tt = (await tacTuGia([tinNhan(OBJ)])).tacTu;
  try { process.chdir(dir2); await l.nhapLat(clientPg(2), { lat: "hai-khu-ghep", tacTu: tt }); }
  finally { process.chdir(cwd); }
  assert.deepEqual(readdirSync(dir2), []);
});

// ---- Chiều đỏ của E6 (label-nhap-ghep-chan-doan.mjs --kiem) trên cùng fixture ----
function bangChanDoan(dir, dem, tong) {
  const dong = l.DANG.concat("loi-goi").map((d) => `| ${d} | 0 | ${dem[d] ?? 0} |`).join("\n");
  writeFileSync(path.join(dir, "chan-doan.md"), `# x\n\n| Dạng | Trước | Sau |\n|---|---|---|\n${dong}\n| tổng | 0 | ${tong} |\n`);
}
function tomSau(dir, dangs, { them = {} } = {}) {
  const sha = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  const ls = [JSON.stringify({ dau: true, sha, max_token_ra: 8000, model: "anthropic/claude-haiku-5.5", at: "2026-12-01T00:00:00Z" })];
  dangs.forEach((d, i) => ls.push(JSON.stringify({ item_id: i + 1, dang: d, ghi_draft: d === "object", stop: d === "object" ? "end_turn" : "max_tokens", in: 3000, out: 500, ky_tu: 100, ...(i === 0 ? them : {}) })));
  writeFileSync(path.join(dir, "dang-sau.jsonl"), ls.join("\n") + "\n");
}
const kiem = (dir) => { try { execFileSync("node", [CHAN_DOAN, "--kiem", dir], { encoding: "utf8", stdio: "pipe" }); return { ma: 0, ra: "" }; } catch (e) { return { ma: e.status, ra: `${e.stdout}${e.stderr}` }; } };

test("VNG-AC-6 thước chẩn đoán: bản lành xanh; lệch số, cắt max_tokens, dưới 95%, kèm chữ, sha lạ → đỏ gọi tên", () => {
  const lanh = mkdtempSync(path.join(tmpdir(), "vng-cd-"));
  const dangs = Array(20).fill("object");
  bangChanDoan(lanh, { object: 20 }, 20); tomSau(lanh, dangs);
  assert.deepEqual(kiem(lanh), { ma: 0, ra: "" });

  const lech = mkdtempSync(path.join(tmpdir(), "vng-cd-"));
  bangChanDoan(lech, { object: 19 }, 20); tomSau(lech, dangs);
  const r1 = kiem(lech); assert.equal(r1.ma, 1); assert.match(r1.ra, /LECH object: bang 19 != dem 20/);

  const cat = mkdtempSync(path.join(tmpdir(), "vng-cd-"));
  const d2 = [...dangs.slice(1), "cat-max-tokens"];
  bangChanDoan(cat, { object: 19, "cat-max-tokens": 1 }, 20); tomSau(cat, d2);
  const r2 = kiem(cat); assert.equal(r2.ma, 1); assert.match(r2.ra, /CON cat-max-tokens: 1/);

  const thap = mkdtempSync(path.join(tmpdir(), "vng-cd-"));
  const d3 = [...Array(18).fill("object"), "mang", "json-hong"];
  bangChanDoan(thap, { object: 18, mang: 1, "json-hong": 1 }, 20); tomSau(thap, d3);
  const r3 = kiem(thap); assert.equal(r3.ma, 1); assert.match(r3.ra, /DUOI NGUONG object 18\/20/);

  const chu = mkdtempSync(path.join(tmpdir(), "vng-cd-"));
  bangChanDoan(chu, { object: 20 }, 20); tomSau(chu, dangs, { them: { dau: "Bán căn" } });
  const r4 = kiem(chu); assert.equal(r4.ma, 1); assert.match(r4.ra, /CO CHU item 1: dau/);

  const sha = mkdtempSync(path.join(tmpdir(), "vng-cd-"));
  bangChanDoan(sha, { object: 20 }, 20); tomSau(sha, dangs);
  const t = readFileSync(path.join(sha, "dang-sau.jsonl"), "utf8").replace(/"sha":"[0-9a-f]+"/, '"sha":"0000000000000000000000000000000000000000"');
  writeFileSync(path.join(sha, "dang-sau.jsonl"), t);
  const r5 = kiem(sha); assert.equal(r5.ma, 1); assert.match(r5.ra, /SHA KHONG THUOC NHANH/);
});
