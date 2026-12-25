// GT17: tin S03 đủ điều kiện hiện trên cổng Invest, theo đúng điều kiện VISIBLE của app, trừ tin chỉ có ảnh (không lên cloud). Chỉ in số đếm.
//   app/node_modules/.bin/tsx --tsconfig app/tsconfig.json dem-cong.ts <nhãn>      DATABASE_URL trỏ DB thử oneinvest_gt6_*
import { VISIBLE, apDai } from "../../../app/src/lib/offers-public";
import { pool } from "../../../app/src/lib/db";
async function main() {
  if (!/\/oneinvest_gt6_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) throw new Error("ĐỎ: không phải DB thử");
  const dk = await apDai(VISIBLE);
  const c = await pool.connect();
  await c.query("BEGIN READ ONLY"); await c.query("SET LOCAL jit = off");
  // Mốc 30 ngày tính từ bài mới nhất của bản chép, để hai lượt cùng một mốc.
  const moc = (await c.query("SELECT max(last_seen)::text AS m FROM sale_offers WHERE source = 'S03'")).rows[0].m;
  if (!dk.includes("now()")) throw new Error("ĐỎ: VISIBLE không còn now()");
  const { rows } = await c.query(`WITH anh AS MATERIALIZED (SELECT offer_id FROM s03_image_offer_ids),
    t AS MATERIALIZED (SELECT o.offer_id, o.kind, o.area_m2 > 0 AS co_m2, anh.offer_id IS NOT NULL AS chi_anh, coalesce((${dk.replaceAll("now()", "$1::timestamptz")}), false) AS hien
      FROM sale_offers o LEFT JOIN anh USING (offer_id) WHERE o.source = 'S03')
    SELECT count(*)::int AS tong, count(*) FILTER (WHERE NOT chi_anh)::int AS co_chu, count(*) FILTER (WHERE hien AND chi_anh)::int AS chi_anh_dat,
      count(*) FILTER (WHERE hien AND NOT chi_anh)::int AS hien, count(*) FILTER (WHERE hien AND NOT chi_anh AND kind = 'sale')::int AS ban,
      count(*) FILTER (WHERE hien AND NOT chi_anh AND kind = 'rent_lt')::int AS thue, count(*) FILTER (WHERE hien AND NOT chi_anh AND co_m2)::int AS co_m2 FROM t`, [moc]);
  const g = await c.query(`SELECT count(*)::int AS n FROM sale_offers o WHERE o.source = 'S03' AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids) AND (${dk.replaceAll("now()", "$1::timestamptz")})
      AND EXISTS (SELECT 1 FROM offer_price_rank h WHERE h.offer_id = o.offer_id AND h.cap = 'du_an' AND h.nhan = 'gia-tot')`, [moc]);
  await c.query("ROLLBACK"); c.release(); await pool.end();
  console.log(`CỔNG ${process.argv[2]}: ${JSON.stringify({ ...rows[0], mang_nhan_gia_tot: g.rows[0].n, moc })}`);
}
main().catch((e) => { console.error("ĐỎ:", e.message); process.exit(1); });
