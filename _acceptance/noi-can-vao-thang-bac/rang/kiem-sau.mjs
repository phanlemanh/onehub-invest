#!/usr/bin/env node
// kiem-sau.mjs — DO5, kiểm sau khi áp 194 (mục 4 của ap.md): số căn theo hàm bậc và theo phép đếm riêng, đọc trong MỘT giao dịch chụp cố định, chỉ đọc.
// Thoát 0 khi hai số khớp từng căn và lớn hơn 0 · 1 khi lệch hoặc chưa nối · 2 khi không đo được.
import { createRequire } from "node:module";
import { demHam, demRieng, lechCan, theoBac } from "./dem-rieng.mjs";

const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
try {
  await c.connect();
  await c.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  await c.query("SET LOCAL statement_timeout = '60s'");
  const { rows: [r] } = await c.query(`SELECT current_database() AS db, now()::text AS luc,
    (SELECT bool_and(position('194 (DO5)' IN pg_get_functiondef(f::regprocedure)) > 0) FROM unnest(ARRAY['unit_data_level()', 'data_level_units()']) f) AS noi`);
  if (!r.noi) { console.log(`kiem-sau: ${r.db} chưa nối (hai hàm bậc chưa có dấu 194)`); process.exitCode = 1; }
  else {
    const ham = await demHam(c), rieng = await demRieng(c), lech = lechCan(ham, rieng);
    console.log(`kiem-sau: ${r.db} lúc ${r.luc} · hàm bậc ${ham.size} căn ${JSON.stringify(theoBac(ham))} · đếm riêng ${rieng.size} căn ${JSON.stringify(theoBac(rieng))}`);
    for (const l of lech.slice(0, 20)) console.log(l);
    if (!ham.size && !rieng.size) { console.log("kiem-sau: cả hai bên 0 căn, không kết luận được"); process.exitCode = 2; }
    else { console.log(lech.length ? `kiem-sau: LỆCH ${lech.length} căn` : "kiem-sau: khớp"); process.exitCode = lech.length ? 1 : 0; }
  }
  await c.query("ROLLBACK");
} catch (e) { console.log(`kiem-sau: không đo được: ${e.message}`); process.exitCode = 2; } finally { await c.end().catch(() => {}); }
