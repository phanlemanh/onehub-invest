#!/usr/bin/env node
// lui-thu.mjs — HT48 hồ sơ áp bước 4: chạy thử CÁCH LÙI của migration 140 trên BẢN CHÉP DB máy thu (sau may-thu.mjs, cùng bản chép).
// Chạy: bash db/db-thu.sh oneinvest_suite_ht48 --chay sh -c 'node …/probes/may-thu.mjs; node …/probes/lui-thu.mjs'
// GS phán 01/12. Chỉ ghi bản chép; DB chung chỉ đọc (default_transaction_read_only). Chỉ in mã S0x và số.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const require = createRequire(path.join(GOC, "app/package.json"));
const pg = require("pg");
const { DB_THU } = await import(pathToFileURL(path.join(GOC, "scripts/lib/so-nguon-122.mjs")).href);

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

const COT = "SELECT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('public.source_registry') AND attname = 'slo_hours' AND NOT attisdropped) AS co";
if (!(await c.query(COT)).rows[0].co) dung(2, "CHUA-AP-140 — chạy may-thu.mjs trước trên cùng bản chép");

// Băm sổ không gồm slo_hours, để so với DB chung (chưa áp 140).
const BAM = `SELECT count(*)::int AS n, md5(string_agg(row_to_json(r)::text, '|' ORDER BY code)) AS h
             FROM (SELECT code, status, source_ids, cadence_hours, stg_tables, measured_markets FROM public.source_registry) r`;
const urlChung = url.replace(/\/[^/?]+(\?.*)?$/, "/oneinvest$1");
const k = new pg.Client({ connectionString: urlChung, options: "-c default_transaction_read_only=on" });
await k.connect();
const chung = (await k.query(BAM)).rows[0];
await k.end();
console.log(`SO-DONG source_registry DB chung=${chung.n}`);

const git = (...a) => execFileSync("git", a, { cwd: GOC, encoding: "utf8" }).trim();
const base = git("merge-base", "HEAD", "origin/main");
const tam = mkdtempSync(path.join(tmpdir(), "ht48-lui-thu-"));
const tepCu = path.join(tam, "freshness-cu.mjs");
writeFileSync(tepCu, git("show", `${base}:scripts/lib/freshness.mjs`));
const cu = await import(pathToFileURL(tepCu).href);
const moi = await import(pathToFileURL(path.join(GOC, "scripts/lib/freshness.mjs")).href);
const s02 = (rows) => {
  const r = rows.find((x) => x.code === "S02" && x.city === "vn");
  return r ? `status=${r.status} ageHours=${r.ageHours} sloHours=${r.sloHours}` : "không có hàng S02/vn";
};
const now = new Date();

// Bước lùi 1: trả S02 về 840 / NULL (mã mới vẫn chạy được).
await c.query("UPDATE source_registry SET cadence_hours = 840, slo_hours = NULL WHERE code = 'S02'");
const moi1 = await moi.readFreshness(c, { now });
console.log(`LUI-1 ma-moi S02/vn ${s02(moi1)}`);
// Bước lùi 2: bỏ cột (chỉ khi đã lùi cả mã) → mã cũ đọc như trước 140.
await c.query("ALTER TABLE source_registry DROP COLUMN slo_hours");
const cu2 = await cu.readFreshness(c, { now });
console.log(`LUI-2 ma-cu S02/vn ${s02(cu2)}`);
const banChep = (await c.query(BAM)).rows[0];
console.log(`SO-DONG source_registry ban-chep-sau-lui=${banChep.n}`);
const khop = banChep.n === chung.n && banChep.h === chung.h;
console.log(khop ? "LUI-KHOP sổ sau lùi bằng DB chung (chưa áp 140) từng ô" : "LUI-LECH sổ sau lùi khác DB chung");
await c.end();
const s02ok = /status=fresh .*sloHours=840/.test(s02(moi1)) && /status=fresh .*sloHours=840/.test(s02(cu2));
process.exit(khop && s02ok ? 0 : 1);
