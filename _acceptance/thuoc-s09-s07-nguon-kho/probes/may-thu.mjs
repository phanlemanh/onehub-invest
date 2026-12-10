#!/usr/bin/env node
// may-thu.mjs — NK5 hồ sơ áp bước 3–4: chạy thử migration 149 VÀ cách lùi trên BẢN CHÉP DB máy thu.
// Chạy (dưới khoá s4): bash db/db-thu.sh oneinvest_suite_nk5 --chay node _acceptance/thuoc-s09-s07-nguon-kho/probes/may-thu.mjs
// Chỉ ghi bản chép (tên DB phải khớp oneinvest_suite_*); DB chung chỉ đọc (default_transaction_read_only). Chỉ in mã S0x và số —
// không in source_ids, real_name hay nguồn snapshot nào (tầng A).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const require = createRequire(path.join(GOC, "app/package.json"));
const pg = require("pg");
const { DB_THU } = await import(pathToFileURL(path.join(GOC, "scripts/lib/so-nguon-122.mjs")).href);
const { readFreshness } = await import(pathToFileURL(path.join(GOC, "scripts/lib/freshness.mjs")).href);
const SQL149 = readFileSync(path.join(GOC, "db/migrations/149_source_registry_khop_ban_thu.sql"), "utf8");
const MA = ["S07", "S09", "S16"];

const dung = (ma, dong) => {
  console.log(dong);
  process.exit(ma);
};
const url = process.env.DATABASE_URL;
if (!url) dung(2, "THIEU DATABASE_URL — chạy qua db/db-thu.sh --chay");
const c = new pg.Client({ connectionString: url });
await c.connect();
const { rows: [{ db }] } = await c.query("SELECT current_database() AS db");
if (!DB_THU.test(db)) dung(2, `TU-CHOI DB «${db}» không phải bản chép DB thử`);

const BAM = "SELECT count(*)::int AS n, md5(string_agg(r::text, '|' ORDER BY r.code)) AS h FROM public.source_registry r";
const urlChung = url.replace(/\/[^/?]+(\?.*)?$/, "/oneinvest$1");
const bamChung = async () => {
  const k = new pg.Client({ connectionString: urlChung, options: "-c default_transaction_read_only=on" });
  await k.connect();
  try {
    return (await k.query(BAM)).rows[0];
  } finally {
    await k.end();
  }
};
const chungTruoc = await bamChung();
const truoc = (await c.query(BAM)).rows[0];
console.log(`SO-DONG source_registry ban-chep=${truoc.n} DB-chung=${chungTruoc.n} khop=${truoc.h === chungTruoc.h}`);

const now = new Date();
const hang = (rows) => rows.filter((r) => MA.includes(r.code)).map((r) => `${r.code}/${r.city ?? "-"} status=${r.status} ageHours=${r.ageHours} sloHours=${r.sloHours}`);
const so = async () => (await c.query("SELECT code, status, cadence_hours, source_ids, stg_tables FROM public.source_registry WHERE code = ANY($1) ORDER BY code", [MA])).rows;
const dem = (rows) => rows.map((r) => `${r.code} status=${r.status} nhip=${r.cadence_hours} source_ids=${(r.source_ids ?? []).length} bang=${(r.stg_tables ?? []).length}`);

const soTruoc = await so();
const docTruoc = await readFreshness(c, { now });
for (const d of dem(soTruoc)) console.log(`TRUOC-SO ${d}`);
for (const d of hang(docTruoc)) console.log(`TRUOC ${d}`);

// Lệnh lùi sinh từ sổ TRƯỚC áp (giống bước sao lưu của hồ sơ): UPDATE bốn cột cho ba mã. Chỉ giữ trong bộ nhớ, không in.
const lui = (await c.query(`SELECT string_agg(format('UPDATE public.source_registry SET status = %L, cadence_hours = %s, source_ids = %L, stg_tables = %L WHERE code = %L;',
                             status, coalesce(cadence_hours::text, 'NULL'), source_ids, stg_tables, code), E'\\n' ORDER BY code) AS q
                             FROM public.source_registry WHERE code = ANY($1)`, [MA])).rows[0].q;

const notices = [];
c.on("notice", (n) => notices.push(n.message));
await c.query(SQL149);
const lan1 = (await c.query(BAM)).rows[0].h;
await c.query(SQL149);
const lan2 = (await c.query(BAM)).rows[0].h;
console.log(`AP-HAI-LAN khong-doi=${lan1 === lan2}`);
for (const n of notices.filter((x) => x.startsWith("NK5:"))) console.log(`NOTICE ${n}`);

const soSau = await so();
const docSau = await readFreshness(c, { now });
for (const d of dem(soSau)) console.log(`SAU-SO ${d}`);
for (const d of hang(docSau)) console.log(`SAU ${d}`);
const khac = (rows) => JSON.stringify(rows.filter((r) => !MA.includes(r.code)));
const khacDoi = khac(docSau) !== khac(docTruoc);
console.log(`KHAC ${khacDoi ? 1 : 0}`);

await c.query(lui);
const sauLui = (await c.query(BAM)).rows[0];
const docLui = await readFreshness(c, { now });
for (const d of hang(docLui)) console.log(`LUI ${d}`);
console.log(`LUI-KHOP so=${sauLui.h === truoc.h} dong=${sauLui.n}=${truoc.n}`);

const chungSau = await bamChung();
console.log(`DB-CHUNG ${chungSau.h === chungTruoc.h ? "khong doi" : "DOI"}`);
await c.end();
process.exit(!khacDoi && lan1 === lan2 && sauLui.h === truoc.h && chungSau.h === chungTruoc.h ? 0 : 1);
