#!/usr/bin/env node
// cay-moc.mjs — cấy 1.200 tin có hạng giá (offer_price_rank.nhan khác null, duoi_trung_vi_pct 0–50, kind sale) với last_seen
// trải 100 ms một tin kể từ mốc 45 ngày (120 giây), để tin rơi khỏi cửa sổ lọc giữa hai lượt quét của PB20-AC-2. Chỉ chạy trên DB
// thử (tên chứa _suite_). In «cay-moc: <n> tin»; thiếu tin để cấy → thoát 2.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const pg = createRequire(path.join(ROOT, "app", "package.json"))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!(url.split("?")[0].split("/").pop() ?? "").includes("_suite_")) { console.log("cay-moc: từ chối — DATABASE_URL không phải DB thử"); process.exit(2); }
const c = new pg.Client({ connectionString: url });
await c.connect();
const r = await c.query(`WITH chon AS (
  SELECT o.offer_id, row_number() OVER (ORDER BY o.offer_id) AS n FROM sale_offers o JOIN offer_price_rank h ON h.offer_id = o.offer_id
   WHERE h.kind = 'sale' AND h.nhan IS NOT NULL AND h.duoi_trung_vi_pct BETWEEN 0 AND 50 AND o.last_seen >= now() - interval '45 days'
   LIMIT 1200)
  UPDATE sale_offers o SET last_seen = now() - interval '45 days' + chon.n * interval '100 milliseconds' FROM chon WHERE chon.offer_id = o.offer_id`);
await c.end();
console.log(`cay-moc: ${r.rowCount} tin`);
if (r.rowCount !== 1200) process.exit(2);
