#!/usr/bin/env node
// ap-lui.mjs — HT108 E7: áp 190 hai lần rồi lùi, trên DB dựng từ thư mục migration đã bỏ 190. Mốc là trạng thái lúc ấy, không phải tệp lùi.
import { createRequire } from "node:module";
import path from "node:path";

import { GOC, VIEW, dbLuot, sql190, sqlLui } from "../../../pipeline/tests/dem-tin-theo-toa.than.mjs";

const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const c = new pg.Client({ connectionString: dbLuot() });
await c.connect();
const mot = async (sql) => Object.values((await c.query(sql)).rows[0])[0];
const chup = async () => {
  const { rows: bang } = await c.query("SELECT format('%I.%I', n.nspname, r.relname) AS t FROM pg_class r JOIN pg_namespace n ON n.oid = r.relnamespace WHERE r.relkind = 'r' AND n.nspname = 'public' ORDER BY 1");
  const dong = await mot(`SELECT json_agg(x ORDER BY x.t)::text FROM (${bang.map(({ t }) => `SELECT ${c.escapeLiteral(t)} AS t, count(*) AS n FROM ${t}`).join(" UNION ALL ")}) x`);
  return {
    than: await mot(`SELECT pg_get_viewdef('${VIEW}'::regclass)`), chuThich: await mot(`SELECT obj_description('${VIEW}'::regclass, 'pg_class')`), soBang: bang.length, dong,
    cot: await mot(`SELECT string_agg(attname || ' ' || format_type(atttypid, atttypmod), ', ' ORDER BY attnum) FROM pg_attribute WHERE attrelid = '${VIEW}'::regclass AND attnum > 0`),
  };
};
const loi = [];
const bang = (a, b, khoa, chu) => { for (const k of khoa) if (a[k] !== b[k]) loi.push(`${chu}: ${k}`); };
try {
  const cau = sql190().replace(/--[^\n]*/g, "").replace(/'(?:[^']|'')*'/g, "''").split(";").map((x) => x.trim()).filter(Boolean);
  if (cau.length !== 2 || !cau[0].startsWith(`CREATE OR REPLACE VIEW ${VIEW} AS`) || !cau[1].startsWith(`COMMENT ON VIEW ${VIEW} IS`)) loi.push(`HT108-AC-7 190 có ${cau.length} câu, cần đúng một câu tạo view và một câu chú thích`);
  const moc = await chup();
  if (/MATERIALIZED/.test(moc.than)) { console.log("ap-lui: DB mốc đã có 190, không đo được"); process.exit(2); }
  await c.query(sql190());
  const mot1 = await chup();
  await c.query(sql190());
  bang(mot1, await chup(), Object.keys(moc), "HT108-AC-7 áp lần hai đổi");
  bang(moc, mot1, ["cot", "soBang", "dong"], "HT108-AC-7 áp làm đổi");
  if (mot1.than === moc.than) loi.push("HT108-AC-7 áp mà thân câu không đổi");
  // Chiều đỏ trước: tệp lùi sai một điều kiện phải lệch mốc.
  const sai = sqlLui().replace("o.offer_status = 'active'", "o.offer_status = 'closed'");
  if (sai === sqlLui()) { console.log("ap-lui: thước không cấy được tệp lùi sai"); process.exit(2); }
  await c.query(sai);
  const doDung = (await chup()).than !== moc.than;
  console.log(`chiều đỏ: ${doDung ? "HT108-AC-7 thân lùi lệch mốc" : "KHÔNG đỏ"}`);
  if (!doDung) { process.exitCode = 2; }
  await c.query(sqlLui());
  bang(moc, await chup(), Object.keys(moc), "HT108-AC-7 lùi không về mốc");
  for (const l of loi) console.log(l);
  console.log(loi.length ? `ap-lui: ${loi.length} lỗi` : `ap-lui: áp hai lần, lùi bằng mốc; ${moc.soBang} bảng, cột ${moc.cot}`);
  if (loi.length) process.exitCode = 1;
} finally { await c.end(); }
