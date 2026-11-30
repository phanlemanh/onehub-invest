#!/usr/bin/env node
// sao-luu-lui.mjs — DA75 AC-8: sao lưu, lùi và so tập phát biểu gắn toà của bốn rule_id PL20 (ghep-toa-cot, ghep-toa-cot-chuan,
// ghep-toa-chu-model, ghep-toa-model). field_assertions chỉ thêm, nên lùi = ghi lại đúng tập trong bản sao lưu bằng chính ghiGan:
// dòng không có trong bản sao lưu bị rút, dòng thiếu được chèn lại.
//   node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --sao-luu <tệp.json>   # chỉ đọc
//   node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --so <tệp.json>        # chỉ đọc; lệch → thoát 1 «lech tap sau lui: N»
//   node pipeline/scripts/bi-danh-toa/sao-luu-lui.mjs --lui <tệp.json>       # ghi
// DATABASE_URL chọn DB (mặc định DB máy thu). Tệp sao lưu ghi DB nguồn; --lui từ chối tệp của DB khác (thoát 4).
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { TAT_CA_NGUON } from "../../lib/ghep-tin-danh-muc.mjs";
import { ghiGan } from "../../lib/ghep-tin-danh-muc-ghi.mjs";

export const COT = Object.freeze(["subject_key", "field", "value", "evidence_tier", "method", "method_version", "rule_id", "evidence"]);
const chuan = (x) => (Array.isArray(x) ? x.map(chuan)
  : x && typeof x === "object" ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, chuan(x[k])])) : x);
export const khoa = (d) => JSON.stringify([d.subject_key, d.field, String(d.value), d.rule_id, chuan(d.evidence ?? {})]);

async function docSong(c) {
  const { rows } = await c.query(`SELECT ${COT.join(", ")} FROM field_assertions WHERE retracted_at IS NULL AND rule_id = ANY ($1::text[]) ORDER BY id`, [[...TAT_CA_NGUON]]);
  return rows;
}

/** So hai tập theo khoá dòng: trả số dòng chỉ có ở một bên. */
export function lech(a, b) {
  const ka = new Set(a.map(khoa)), kb = new Set(b.map(khoa));
  return [...ka].filter((k) => !kb.has(k)).length + [...kb].filter((k) => !ka.has(k)).length;
}

async function main() {
  const [lenh, tep] = process.argv.slice(2);
  if (!["--sao-luu", "--so", "--lui"].includes(lenh) || !tep) { console.error("dùng: --sao-luu|--so|--lui <tệp.json>"); process.exit(2); }
  const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  const db = new URL(url).pathname.slice(1);
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    if (lenh === "--sao-luu") {
      await c.query("SET default_transaction_read_only = on");
      const dong = await docSong(c);
      const theoRule = Object.fromEntries(TAT_CA_NGUON.map((r) => [r, dong.filter((d) => d.rule_id === r).length]));
      writeFileSync(resolve(tep), JSON.stringify({ db, rule_id: [...TAT_CA_NGUON], luc: new Date().toISOString(), dong }));
      console.log(`sao-luu: ${dong.length} dòng · ${JSON.stringify(theoRule)} → ${tep}`);
      return;
    }
    const sl = JSON.parse(readFileSync(resolve(tep), "utf8"));
    if (lenh === "--lui" && sl.db !== db) { console.error(`sao-luu-lui: tệp của DB «${sl.db}», DB đích «${db}» — từ chối`); process.exit(4); }
    if (lenh === "--lui") {
      const r = await ghiGan(c, sl.dong);
      if (r.bo_luot) { console.error("sao-luu-lui: lượt gắn khác đang giữ khoá — chạy lại sau"); process.exit(3); }
      console.log(`lui: chèn ${r.chen} · rút ${r.rut}`);
    }
    const n = lech(sl.dong, await docSong(c));
    console.log(`lech tap sau lui: ${n}`);
    if (n) process.exitCode = 1;
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
