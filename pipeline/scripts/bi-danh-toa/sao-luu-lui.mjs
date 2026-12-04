#!/usr/bin/env node
// sao-luu-lui.mjs — sao lưu, lùi và so tập phát biểu gắn toà của bốn rule_id PL20 (ghep-toa-cot, ghep-toa-cot-chuan,
// ghep-toa-chu-model, ghep-toa-model). Tách khỏi DA75 (hồ sơ sao-luu-lui-gan-toa) để có ở main trước khi gộp và sau khi revert DA75. field_assertions chỉ thêm, nên lùi = ghi lại đúng tập trong bản sao lưu bằng chính ghiGan:
// dòng không có trong bản sao lưu bị rút, dòng thiếu được chèn lại.
//   node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --sao-luu <tệp.json>   # chỉ đọc
//   node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --so <tệp.json>        # chỉ đọc; lệch → thoát 1 «lech tap sau lui: N»
//   node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --lui <tệp.json>       # ghi
// DATABASE_URL chọn DB (mặc định DB máy thu). Tệp sao lưu ghi DB nguồn; --lui từ chối tệp của DB khác.
// Mã thoát: 0 xong · 1 tập lệch · 2 sai đối số · 3 lượt gắn khác giữ khoá · 4 tệp không dùng được (DB khác, rỗng, sai bốn rule_id)
// · 5 lỗi khác (không đọc được tệp, không nối được DB, lỗi SQL). «Lệch» và «hỏng» là hai mã khác nhau, để thước không nhầm.
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { TAT_CA_NGUON } from "../../lib/ghep-tin-danh-muc.mjs";
import { ghiGan } from "../../lib/ghep-tin-danh-muc-ghi.mjs";

export const COT = Object.freeze(["subject_key", "field", "value", "evidence_tier", "method", "method_version", "rule_id", "evidence"]);
const chuan = (x) => (Array.isArray(x) ? x.map(chuan)
  : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, chuan(x[k])])) : x);
/** Khoá so của một dòng: đủ mọi cột được sao lưu, để «lệch 0» nghĩa là tập về đúng ở mọi cột nghiệp vụ. */
export const khoa = (d) => JSON.stringify(COT.map((k) => (k === "value" ? String(d[k]) : k === "evidence" ? chuan(d[k] ?? {}) : d[k] ?? null)));

async function docSong(c) {
  const { rows } = await c.query(`SELECT ${COT.join(", ")} FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[]) ORDER BY id`, [[...TAT_CA_NGUON]]);
  return rows;
}

/** So hai tập theo khoá dòng: trả số dòng chỉ có ở một bên. */
export function lech(a, b) {
  const ka = new Set(a.map(khoa)), kb = new Set(b.map(khoa));
  return [...ka].filter((k) => !kb.has(k)).length + [...kb].filter((k) => !ka.has(k)).length;
}

/** Bản sao lưu dùng được: đủ bốn rule_id, có dòng, mọi dòng thuộc bốn rule_id. Trả câu lỗi hoặc null. */
export function loiBanSaoLuu(sl) {
  if (!Array.isArray(sl?.dong) || !sl.dong.length) return "tệp không có dòng nào";
  const thieu = TAT_CA_NGUON.filter((r) => !sl.rule_id?.includes(r));
  if (thieu.length) return `tệp thiếu rule_id ${thieu.join(", ")}`;
  const la = [...new Set(sl.dong.map((d) => d.rule_id))].filter((r) => !TAT_CA_NGUON.includes(r));
  return la.length ? `tệp có rule_id lạ ${la.join(", ")}` : null;
}

/**
 * Chạy một lệnh trên client đã nối; trả mã thoát.
 * @param {"--sao-luu"|"--so"|"--lui"} lenh @param {string} tep
 * @param {{ c: import("pg").Client, db: string, log?: (s: string) => void, bao?: (s: string) => void }} o
 */
export async function chay(lenh, tep, { c, db, log = console.log, bao = console.error }) {
  if (lenh !== "--lui") await c.query("SET default_transaction_read_only = on");
  if (lenh === "--sao-luu") {
    const dong = await docSong(c);
    if (!dong.length) { bao("sao-luu-lui: không có dòng sống nào, không ghi tệp"); return 4; }
    const theoRule = Object.fromEntries(TAT_CA_NGUON.map((r) => [r, dong.filter((d) => d.rule_id === r).length]));
    writeFileSync(resolve(tep), JSON.stringify({ db, rule_id: [...TAT_CA_NGUON], luc: new Date().toISOString(), dong }), { flag: "wx" });
    log(`sao-luu: ${dong.length} dòng · ${JSON.stringify(theoRule)} → ${tep}`);
    return 0;
  }
  const sl = JSON.parse(readFileSync(resolve(tep), "utf8"));
  const hong = loiBanSaoLuu(sl);
  if (hong) { bao(`sao-luu-lui: ${hong} — từ chối`); return 4; }
  if (lenh === "--lui") {
    if (sl.db !== db) { bao(`sao-luu-lui: tệp của DB «${sl.db}», DB đích «${db}» — từ chối`); return 4; }
    const r = await ghiGan(c, sl.dong);
    if (r.bo_luot) { bao("sao-luu-lui: lượt gắn khác đang giữ khoá — chạy lại sau"); return 3; }
    log(`lui: chèn ${r.chen} · rút ${r.rut}`);
  }
  const n = lech(sl.dong, await docSong(c));
  log(`lech tap sau lui: ${n}`);
  return n ? 1 : 0;
}

async function main() {
  const [lenh, tep] = process.argv.slice(2);
  if (!["--sao-luu", "--so", "--lui"].includes(lenh) || !tep) { console.error("dùng: --sao-luu|--so|--lui <tệp.json>"); process.exitCode = 2; return; }
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  process.exitCode = 5;   // chưa tới kết quả thì coi là hỏng, kể cả khi tiến trình tắt giữa chừng
  const c = new pg.Client({ connectionString: url });
  // Mất kết nối làm client phát «error»; không ai nghe thì Node thoát 1, trùng mã «tập lệch». Câu đang chạy hoặc câu kế tự báo lỗi.
  c.on("error", () => {});
  try {
    await c.connect();
    process.exitCode = await chay(lenh, tep, { c, db: new URL(url).pathname.slice(1) });
  } finally {
    await c.end().catch(() => {});
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(`sao-luu-lui: lỗi — ${e.message || e.code || e}`); process.exitCode = 5; });
}
