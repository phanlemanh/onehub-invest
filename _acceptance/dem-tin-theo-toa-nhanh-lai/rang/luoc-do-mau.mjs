#!/usr/bin/env node
// luoc-do-mau.mjs — HT108 E6: phép so đã ký của data-api-schema-mau-du-bang-property chạy nguyên văn; schema.sql + seed.sql lên DB trống;
// chiều đỏ là bản sao cây bỏ dòng value_low.
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import { GOC, dbLuot } from "../../../pipeline/tests/dem-tin-theo-toa.than.mjs";

const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const url = dbLuot(), HINH = "_acceptance/data-api-schema-mau-du-bang-property/probes/hinh.mjs", MAU = "data-api/db/schema.sql";
const DONG = /^  value_low +text,\n/m;
const schema = readFileSync(path.join(GOC, MAU), "utf8");
const chayHinh = (goc) => {
  const r = spawnSync(process.execPath, [path.join(goc, HINH)], { cwd: goc, encoding: "utf8", env: process.env });
  return { ma: r.status, ra: `${r.stdout}${r.stderr}`, lech: r.stdout.split("\n").filter((x) => x.startsWith("PB8 lệch hình cột")) };
};
const loi = [];

const that = chayHinh(GOC);
console.log(that.ra.trim());
if (that.ma !== 0 || that.lech.length || !that.ra.includes("units.floor đổi kiểu → đúng một lệch")) loi.push(`HT108-AC-6 phép so đã ký: mã ${that.ma}, ${that.lech.length} lệch`);

const ten = `oneinvest_suite_ht108mau_${process.pid}`, u = new URL(url), quan = new pg.Client({ connectionString: url });
u.pathname = `/${ten}`;
await quan.connect();
try {
  await quan.query(`CREATE DATABASE ${ten}`);
  const k = new pg.Client({ connectionString: u.toString() });
  await k.connect();
  try {
    await k.query(schema);
    await k.query(readFileSync(path.join(GOC, "data-api/seed.sql"), "utf8"));
    console.log(`schema + seed: ${(await k.query("SELECT count(*)::int AS n FROM listings")).rows[0].n} tin mẫu`);
  } catch (e) { loi.push(`HT108-AC-6 schema hay seed lỗi: ${e.message}`); } finally { await k.end(); }
} finally { await quan.query(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`); await quan.end(); }

if (!DONG.test(schema)) loi.push("HT108-AC-6 lược đồ mẫu chưa có field_assertions.value_low");
else {
  const tam = mkdtempSync(path.join(os.tmpdir(), "ht108-mau-"));
  try {
    for (const t of [HINH, MAU, "app/package.json"]) { mkdirSync(path.dirname(path.join(tam, t)), { recursive: true }); cpSync(path.join(GOC, t), path.join(tam, t)); }
    symlinkSync(path.join(GOC, "app/node_modules"), path.join(tam, "app/node_modules"));
    writeFileSync(path.join(tam, MAU), schema.replace(DONG, ""));
    const pha = chayHinh(tam);
    const dung = pha.ma === 1 && pha.lech.length === 1 && pha.lech[0].includes("field_assertions.value_low");
    console.log(`chiều đỏ: bỏ value_low → ${dung ? pha.lech[0] : `SAI, mã ${pha.ma}: ${pha.ra.trim().slice(0, 300)}`}`);
    if (!dung) loi.push("HT108-AC-6 thước không đỏ đúng cột");
  } finally { rmSync(tam, { recursive: true, force: true }); }
}
for (const l of loi) console.log(l);
console.log(loi.length ? `luoc-do-mau: ${loi.length} lỗi` : "luoc-do-mau: ĐẠT");
process.exitCode = loi.length ? 1 : 0;
