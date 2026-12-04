// So vật thể migration (main 73d009f85) với DB oneinvest và oneinvest_may_thu trên M5. Chỉ đọc.
import { execFileSync } from "node:child_process";
const REV = process.env.REV || "73d009f85";
const files = execFileSync("git", ["ls-tree", "--name-only", REV, "db/migrations/"]).toString().trim().split("\n").filter(f => /\/\d{3}_.*\.sql$/.test(f));
const q = (db, sql) => execFileSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", "one-invest-db", "psql", "-U", "oneinvest", "-h", "localhost", "-d", db, "-Atc", sql]).toString().trim();
const id = s => s.replace(/"/g, "").toLowerCase();
const res = [];
for (const f of files) {
  let t = execFileSync("git", ["show", `${REV}:${f}`]).toString().replace(/--[^\n]*/g, "");
  t = t.replace(/\$([a-z_]*)\$[\s\S]*?\$\1\$/gi, " ");   // bỏ thân hàm
  const obj = [];
  for (const m of t.matchAll(/create\s+(?:or\s+replace\s+)?(materialized\s+view|view|table|unique\s+index|index|type|function)\s+(?:if\s+not\s+exists\s+)?(?:concurrently\s+)?(?:if\s+not\s+exists\s+)?([\w."]+)/gi)) obj.push([m[1].toLowerCase().replace(/\s+/g, " "), id(m[2])]);
  for (const m of t.matchAll(/alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?([\w."]+)([\s\S]*?);/gi))
    for (const c of m[2].matchAll(/add\s+column\s+(?:if\s+not\s+exists\s+)?([\w"]+)/gi)) obj.push(["column", id(m[1]) + "." + id(c[1])]);
  res.push({ f, obj });
}
const check = (db, [k, n]) => {
  const [a, b] = n.includes(".") ? n.split(".") : ["public", n];
  if (k === "column") { const p = n.split("."); const [s, tb, c] = p.length === 3 ? p : ["public", p[0], p[1]]; return q(db, `select count(*) from information_schema.columns where table_schema='${s}' and table_name='${tb}' and column_name='${c}'`) !== "0"; }
  if (k === "function") return q(db, `select count(*) from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='${a}' and p.proname='${b}'`) !== "0";
  if (k === "type") return q(db, `select count(*) from pg_type t join pg_namespace s on s.oid=t.typnamespace where s.nspname='${a}' and t.typname='${b}'`) !== "0";
  return q(db, `select count(*) from pg_class c join pg_namespace s on s.oid=c.relnamespace where s.nspname='${a}' and c.relname='${b}'`) !== "0";
};
for (const { f, obj } of res) {
  if (!obj.length) { console.log(`${f}\tkhông có vật thể nhận được`); continue; }
  const thieu = obj.filter(o => !check(process.env.DB || "oneinvest", o)), thieuMT = obj.filter(o => !check("oneinvest_may_thu", o));
  if (thieu.length || thieuMT.length) console.log(`${f}\t${process.env.DB || "oneinvest"} thiếu ${thieu.length}/${obj.length}: ${thieu.map(o => o[1]).join(",")}\tmay_thu thiếu ${thieuMT.length}`);
}
console.log("tổng tệp", files.length);
