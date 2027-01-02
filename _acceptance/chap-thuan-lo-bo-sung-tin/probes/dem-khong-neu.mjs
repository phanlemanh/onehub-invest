// dem-khong-neu.mjs — vì sao số bài «không nêu» của số đo lô số WC ra bao nhiêu: đếm theo từng điều kiện trong DB chép của lượt (M5). Chỉ in số đếm.
//   bash db/db-thu.sh oneinvest_suite_nb5kn --chay node _acceptance/chap-thuan-lo-bo-sung-tin/probes/dem-khong-neu.mjs
import { createRequire } from "node:module";
import path from "node:path";
const pg = createRequire(path.resolve(import.meta.dirname, "../../../pipeline/package.json"))("pg");
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("chỉ chạy trong DB của lượt (oneinvest_suite_*)"); process.exit(2); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const in_ = async (ten, sql) => { const { rows } = await c.query(sql); console.log(`== ${ten}`); for (const r of rows) console.log("  " + Object.entries(r).map((x) => x.join(" ")).join(" · ")); };
for (const f of ["bathrooms", "bedrooms"]) {
  await in_(`${f}: nhãn theo người lưu`, `SELECT i.source_code AS nguon, l.saved_by, l.not_stated, count(*)::int AS nhan, count(DISTINCT i.ref_id)::int AS bai FROM eval_labels l JOIN eval_label_items i USING (item_id) WHERE l.field = '${f}' GROUP BY 1, 2, 3 ORDER BY 1, 2, 3`);
  await in_(`${f}: bài «không nêu» có giá trị máy ở đâu`, `
    WITH b AS MATERIALIZED (SELECT i.ref_id, bool_or(l.saved_by = 'machine') AS may, bool_or(l.saved_by <> 'machine') AS khong_may FROM eval_labels l JOIN eval_label_items i USING (item_id) WHERE l.field = '${f}' AND l.not_stated AND i.source_code = 'S03' GROUP BY 1),
    o AS MATERIALIZED (SELECT b.*, r.offer_id, r.${f} AS v FROM b JOIN sale_offer_records r ON r.source = 'S03' AND r.post_ids && ARRAY[b.ref_id])
    SELECT b.khong_may, count(DISTINCT b.ref_id)::int AS bai, count(DISTINCT o.ref_id)::int AS co_tin, count(DISTINCT o.ref_id) FILTER (WHERE o.v IS NOT NULL)::int AS tin_mang_so,
      count(DISTINCT o.ref_id) FILTER (WHERE EXISTS (SELECT 1 FROM enrichment_proposals p WHERE p.offer_id = o.offer_id AND p.field = '${f}'))::int AS co_de_xuat,
      count(DISTINCT o.ref_id) FILTER (WHERE EXISTS (SELECT 1 FROM field_assertions a WHERE a.subject_key = 'S03:' || o.ref_id AND a.field = '${f}' AND a.retracted_at IS NULL))::int AS co_phat_bieu
      FROM b LEFT JOIN o USING (ref_id) GROUP BY 1 ORDER BY 1`);
  await in_(`${f}: phát biểu trên bài «không nêu», theo cách đọc`, `
    SELECT a.method, a.retracted_at IS NULL AS song, count(DISTINCT i.ref_id)::int AS bai FROM eval_labels l JOIN eval_label_items i USING (item_id) JOIN field_assertions a ON a.subject_key = 'S03:' || i.ref_id AND a.field = '${f}'
     WHERE l.field = '${f}' AND l.not_stated AND i.source_code = 'S03' GROUP BY 1, 2 ORDER BY 1, 2`);
}
await in_("đề xuất theo ô và trạng thái", "SELECT field, status, source, count(*)::int AS n FROM enrichment_proposals WHERE field IN ('bathrooms', 'bedrooms') GROUP BY 1, 2, 3 ORDER BY 1, 2, 3");
await c.end();
