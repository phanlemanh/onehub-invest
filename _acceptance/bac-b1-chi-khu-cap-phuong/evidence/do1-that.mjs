import { readFileSync } from "node:fs"; import { loadavg } from "node:os";
import pg from "../../../pipeline/node_modules/pg/lib/index.js";
import { donViHienTai } from "../../../pipeline/do-hang-ngay.mjs";
const MIG = readFileSync("db/migrations/146_bac_b1_chi_khu_cap_phuong.sql","utf8"), LUI = readFileSync("_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/146-lui.sql","utf8");
const c = new pg.Client({ connectionString: "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", application_name: "b1-do1-that" });
await c.connect(); const t = { cu: [], moi: [] };
try { await c.query("BEGIN"); await c.query("SET LOCAL lock_timeout='5s'"); await c.query("SET LOCAL statement_timeout='5min'");
  for (let i = 0; i < 3; i++) for (const b of ["cu","moi"]) { await c.query(b === "moi" ? MIG : LUI); const s = performance.now(); const m = await donViHienTai(c, b === "cu" ? { dotBien: "core-luat-cu" } : {}); t[b].push(Math.round(performance.now() - s)); console.log(b, t[b].at(-1), m.size, "tai", loadavg()[0].toFixed(1)); }
} finally { await c.query("ROLLBACK").catch(()=>{}); const { rows:[v] } = await c.query("SELECT provolatile FROM pg_proc WHERE proname='offer_core_complete'"); console.log("sau ROLLBACK", v.provolatile); await c.end(); }
const md = x => [...x].sort((a,b)=>a-b)[1]; console.log("trung vi", md(t.cu), md(t.moi), ((md(t.moi)-md(t.cu))/md(t.cu)*100).toFixed(1)+"%");
