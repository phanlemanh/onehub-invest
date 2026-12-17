// label-nhap-ghep-dang.test.mjs — va-nhap-ghep-luu-dang-tra-loi E1–E5 (+ chiều đỏ của E6): trần token ra hai đường, bảy dạng trả
// lời, đếm theo dạng, sổ ai_calls, tệp --ghi-dang. Không DB, không mạng: client Anthropic giả đi qua đúng tacTuAnthropic thật
// (round-trip từ bên ghi thật), client pg giả ghi lại câu lệnh.
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

import * as l from "../label-nhap-ghep.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CHAN_DOAN = path.join(ROOT, "pipeline/scripts/label-nhap-ghep-chan-doan.mjs");

/** Tham số gửi đi phải mang trần MAX_TOKEN_RA — sai thì gọi tên đường. */
function kiemTran(maxTokens, duong) {
  if (maxTokens !== l.MAX_TOKEN_RA) throw new Error(`TRAN SAI duong ${duong}: ${maxTokens} != ${l.MAX_TOKEN_RA}`);
}

const tinNhan = (text, stop = "end_turn", out = 40) => ({
  content: [{ type: "thinking", thinking: "" }, ...(text === null ? [] : [{ type: "text", text }])],
  stop_reason: stop, usage: { input_tokens: 300, output_tokens: out },
});
/** Client Anthropic giả: trả lần lượt theo kịch bản; phần tử là Error thì ném. Ghi tham số mỗi lời gọi. */
function clientAnthropic(kichBan) {
  const ts = [];
  let i = 0;
  return { ts, tao: () => ({ messages: { create: async (p) => { ts.push(p); const x = kichBan[i++ % kichBan.length]; if (x instanceof Error) throw x; return x; } } }) };
}

const OBJ = '```json\n{"building":{"v":"S1.01","trich":"S1.01"},"stack":{"v":null,"trich":null},"unit_number":{"v":null,"trich":null}}\n```';
const CHU_BAI = (i) => `Bán căn S1.01 tầng cao mã bài ${i} view hồ`;

/** Client pg giả cho nhapLat: danh bạ rỗng, n bài của khu op1; ghi lại UPDATE và INSERT ai_calls. */
function clientPg(n, { aiCallsLoi = false } = {}) {
  const upd = [], ai = [];
  return {
    upd, ai,
    query: async (sql, params) => {
      if (/FROM eval_label_items i/.test(sql)) {
        return { rows: Array.from({ length: n }, (_, k) => ({ item_id: k + 1, ref_id: `p${k + 1}`, co_nhap: false, text: CHU_BAI(k + 1), group_name: "Cư dân OCP1", co_nguoi: false })) };
      }
      if (/^\s*UPDATE/i.test(sql)) { upd.push(params); return { rows: [], rowCount: 1 }; }
      if (/INSERT INTO ai_calls/.test(sql)) {
        if (aiCallsLoi) { const e = new Error('relation "ai_calls" does not exist'); e.code = "42P01"; throw e; }
        ai.push({ sql, params }); return { rows: [], rowCount: 1 };
      }
      return { rows: [] };
    },
  };
}

/** Bốn bài: object · cắt ở max_tokens · mảng · lỗi gọi (500). */
const KICH_BAN_4 = () => {
  const e500 = Object.assign(new Error("máy chủ giả 500"), { status: 500 });
  return [tinNhan(OBJ, "end_turn", 120), tinNhan('{"building":{"v":"PR5","trich', "max_tokens", 8000), tinNhan('[{"building":{"v":null}},{"building":{"v":null}}]'), e500];
};
const tacTuGia = (kb) => {
  const ca = clientAnthropic(kb);
  return { ca, tacTu: l.tacTuAnthropic({ model: "anthropic/claude-haiku-5.5", taoClient: ca.tao }) };
};

process.env.ANTHROPIC_API_KEY ??= "khoa-gia-vng";
process.env.AI_GATEWAY_API_KEY ??= "khoa-gia-vng";

// ---- E1 · AC-1 ----
test("VNG-AC-1 trần token ra 8000 hai đường, bằng MAX_TOKEN_RA của đọc gộp S03; đột biến 600 đỏ gọi tên đường", async () => {
  const doc = readFileSync(path.join(ROOT, "agent/src/enrich/doc-gop-s03/doc.ts"), "utf8");
  const m = doc.match(/export const MAX_TOKEN_RA = (\d+);/);
  assert.ok(m, "KHONG THAY MAX_TOKEN_RA TRONG doc-gop-s03/doc.ts");
  assert.equal(l.MAX_TOKEN_RA, Number(m[1]), "MAX_TOKEN_RA LECH DOC GOP S03");
  assert.equal(l.MAX_TOKEN_RA, 8000);

  const ca = clientAnthropic([tinNhan(OBJ)]);
  await l.tacTuAnthropic({ model: "anthropic/claude-haiku-5.5", taoClient: ca.tao })({ chu: "x", toa: [], truc: [] });
  kiemTran(ca.ts[0].max_tokens, "anthropic");
  assert.equal(ca.ts[0].thinking, undefined, "GUI THINKING");
  assert.equal(ca.ts[0].temperature, undefined, "GUI TEMPERATURE");

  let than;
  const fetchGia = async (_u, o) => { than = JSON.parse(o.body); return { ok: true, json: async () => ({ choices: [{ message: { content: OBJ }, finish_reason: "stop" }], usage: { prompt_tokens: 10, completion_tokens: 5 } }) }; };
  await l.tacTuGateway({ model: "zai/glm-5.3-flash", fetchFn: fetchGia })({ chu: "x", toa: [], truc: [] });
  kiemTran(than.max_tokens, "gateway");

  // Chiều đỏ, cùng fixture: trần 600 tiêm vào từng đường → kiemTran ném, gọi tên đường.
  const ca6 = clientAnthropic([tinNhan(OBJ)]);
  await l.tacTuAnthropic({ model: "anthropic/claude-haiku-5.5", taoClient: ca6.tao, maxTokens: 600 })({ chu: "x", toa: [], truc: [] });
  assert.throws(() => kiemTran(ca6.ts[0].max_tokens, "anthropic"), /TRAN SAI duong anthropic: 600/);
  await l.tacTuGateway({ model: "zai/glm-5.3-flash", fetchFn: fetchGia, maxTokens: 600 })({ chu: "x", toa: [], truc: [] });
  assert.throws(() => kiemTran(than.max_tokens, "gateway"), /TRAN SAI duong gateway: 600/);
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
  const ca = clientAnthropic([tinNhan('{"building":{"v":"PR5","trich', "max_tokens", 8000)]);
  await assert.rejects(l.tacTuAnthropic({ model: "anthropic/claude-haiku-5.5", taoClient: ca.tao })({ chu: "x", toa: [], truc: [] }),
    /trả lời của model không phải object JSON \(dạng: cat-max-tokens\)/);

  const { tacTu } = tacTuGia(KICH_BAN_4());
  const kq = await l.nhapLat(clientPg(4), { lat: "hai-khu-ghep", tacTu, log: () => {} });
  assert.deepEqual(kq.dang, { object: 1, "cat-max-tokens": 1, mang: 1, "loi-goi": 1 });
  assert.equal(kq.loi, 3);
  assert.equal(kq.ghi, 1);
  assert.equal(l.dongDang(kq.dang), "dạng trả lời: object 1 · cat-max-tokens 1 · mang 1 · loi-goi 1");

  // Đối chứng dương: lát toàn object.
  const ok = tacTuGia([tinNhan(OBJ)]);
  const kq2 = await l.nhapLat(clientPg(3), { lat: "hai-khu-ghep", tacTu: ok.tacTu, log: () => {} });
  assert.deepEqual(kq2.dang, { object: 3 });
  assert.equal(kq2.loi, 0);
  assert.equal(kq2.ghi, 3);
});

// ---- E4 · AC-4 ----
test("VNG-AC-4 sổ ai_calls mỗi lời gọi, không chép chữ; --thu không ghi; bảng thiếu → một WARN, lát chạy hết", async () => {
  const pg = clientPg(4);
  const { tacTu } = tacTuGia(KICH_BAN_4());
  await l.nhapLat(pg, { lat: "hai-khu-ghep", tacTu, log: () => {} });
  assert.equal(pg.ai.length, 4, "SO DONG ai_calls");
  assert.ok(pg.ai.every((x) => /VALUES \('pipeline', 'label-nhap-ghep'/.test(x.sql)), "khach/viec");
  const [model, vao, ra, ms, ok, loi, trace] = [0, 1, 2, 3, 4, 5, 6];
  assert.deepEqual(pg.ai.map((x) => x.params[ok]), [true, false, false, false]);
  assert.deepEqual(pg.ai.map((x) => x.params[loi]), [null, "dang:cat-max-tokens", "dang:mang", "goi"]);
  assert.deepEqual(pg.ai.map((x) => x.params[trace]), ["hai-khu-ghep/1", "hai-khu-ghep/2", "hai-khu-ghep/3", "hai-khu-ghep/4"]);
  assert.deepEqual(pg.ai.map((x) => x.params[vao]), [300, 300, 300, null]);
  assert.deepEqual(pg.ai.map((x) => x.params[ra]), [120, 8000, 40, null]);
  for (const x of pg.ai) {
    assert.equal(x.params[model], "anthropic/claude-haiku-5.5");
    assert.ok(Number.isInteger(x.params[ms]) && x.params[ms] >= 0, "latency");
    assert.ok(x.params[loi] === null || x.params[loi].length <= 80);
    for (const p of x.params) {
      const s = String(p ?? "");
      for (let k = 1; k <= 4; k++) assert.ok(!s.includes(CHU_BAI(k)), `THAM SO CHUA CHU BAI ${k}`);
      assert.ok(!s.includes('"building"'), "THAM SO CHUA CHU TRA LOI");
    }
  }

  const thu = clientPg(4);
  await l.nhapLat(thu, { lat: "hai-khu-ghep", tacTu: tacTuGia(KICH_BAN_4()).tacTu, thu: true, log: () => {} });
  assert.equal(thu.ai.length, 0, "--thu ghi ai_calls");
  assert.equal(thu.upd.length, 0, "--thu ghi draft");

  const thieu = clientPg(4, { aiCallsLoi: true });
  const warn = [];
  const kq = await l.nhapLat(thieu, { lat: "hai-khu-ghep", tacTu: tacTuGia(KICH_BAN_4()).tacTu, log: (d) => warn.push(d) });
  assert.equal(warn.filter((d) => d.startsWith("JOB WARN [label-nhap-ghep] ai_calls")).length, 1, warn.join("\n"));
  assert.match(warn[0], /42P01/);
  assert.equal(kq.goi, 4);
  assert.equal(kq.ghi, 1);
});

// ---- E5 · AC-5 ----
test("VNG-AC-5 tệp --ghi-dang: dòng đầu xuất xứ, mỗi lời gọi một dòng; chữ đầu/cuối chỉ khi không đọc được; không cờ không tệp", async () => {
  const dir = mkdtempSync(path.join(tmpdir(), "vng-dang-"));
  const tep = path.join(dir, "dang.jsonl");
  await l.nhapLat(clientPg(4), { lat: "hai-khu-ghep", tacTu: tacTuGia(KICH_BAN_4()).tacTu, ghiDang: tep, dauDang: { sha: "abc" }, log: () => {} });
  const dong = readFileSync(tep, "utf8").trim().split("\n").map((x) => JSON.parse(x));
  assert.equal(dong.length, 5);
  assert.equal(dong[0].dau, true);
  assert.equal(dong[0].sha, "abc");
  assert.equal(dong[0].max_token_ra, 8000);
  const goi = dong.slice(1);
  for (const d of goi) for (const k of ["item_id", "dang", "ghi_draft", "stop", "in", "out", "ky_tu"]) assert.ok(k in d, `thiếu khoá ${k}`);
  assert.deepEqual(goi.map((d) => d.dang), ["object", "cat-max-tokens", "mang", "loi-goi"]);
  assert.deepEqual(goi.map((d) => d.ghi_draft), [true, false, false, false]);
  assert.ok(!("dau" in goi[0]) && !("cuoi" in goi[0]), "dòng object không kèm chữ");
  assert.ok(goi[1].dau.startsWith('{"building":{"v":"PR5"') && goi[1].dau.length <= 160 && goi[1].cuoi.length <= 160);
  assert.ok("dau" in goi[2]);
  assert.ok(!("dau" in goi[3]), "lỗi gọi không có chữ");

  // --thu vẫn ghi tệp; không cờ thì không tệp nào.
  const tep2 = path.join(dir, "thu.jsonl");
  await l.nhapLat(clientPg(2), { lat: "hai-khu-ghep", tacTu: tacTuGia([tinNhan(OBJ)]).tacTu, thu: true, ghiDang: tep2, log: () => {} });
  assert.equal(readFileSync(tep2, "utf8").trim().split("\n").length, 3);
  const dir2 = mkdtempSync(path.join(tmpdir(), "vng-khong-co-"));
  const cwd = process.cwd();
  try { process.chdir(dir2); await l.nhapLat(clientPg(2), { lat: "hai-khu-ghep", tacTu: tacTuGia([tinNhan(OBJ)]).tacTu, log: () => {} }); }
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
