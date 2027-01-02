// dem-khong-neu.mjs — dựng lại tập 36 bài số WC của lượt soát 24/11 và đếm nó trong DB chép của lượt (M5). Chỉ đọc, chỉ in số đếm.
//   bash db/db-thu.sh oneinvest_suite_nb5kn --chay node _acceptance/chap-thuan-lo-bo-sung-tin/probes/dem-khong-neu.mjs
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
const pg = createRequire(path.resolve(import.meta.dirname, "../../../pipeline/package.json"))("pg");
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(process.env.DATABASE_URL ?? "")) { console.error("chỉ chạy trong DB của lượt (oneinvest_suite_*)"); process.exit(2); }
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const in_ = async (ten, sql) => { const { rows } = await c.query(sql); console.log(`== ${ten}`); for (const r of rows) console.log("  " + Object.entries(r).map((x) => x.join(" ")).join(" · ")); };
// Câu đếm gốc 24/11 08:05 VN ra: 160 nhãn, 112 có đọc gộp, 20 người có số (20 khớp), 36 máy điền số ở bài «không nêu».
const goc = (chot) => `
  WITH s AS MATERIALIZED (SELECT DISTINCT ON (post_id) post_id, probabilities -> 'o' AS o FROM silver_labels
                           WHERE source_code = 'S03' AND prompt_version = 'dg3-s03-v3' AND json_ok ${chot ? "AND labeled_at < '2026-11-24T01:05:53Z'" : ""} ORDER BY post_id, labeled_at DESC),
       l AS MATERIALIZED (SELECT i.lat, i.ref_id, l.field, l.value, l.not_stated, l.saved_by FROM eval_label_items i JOIN eval_labels l USING (item_id)
                           WHERE i.lat IN ('hai-khu-ghep-b', 'hai-khu-ghep-c', 's03-theo-nhom') AND l.field = 'bathrooms'),
       j AS (SELECT l.*, s.post_id, nullif(s.o -> 'bathrooms' ->> 'v', '') AS may FROM l LEFT JOIN s ON s.post_id = l.ref_id)`;
for (const chot of [true, false]) {
  await in_(chot ? "câu gốc, chốt giờ 24/11" : "câu gốc, không chốt giờ", `${goc(chot)}
    SELECT count(*)::int AS nhan, count(post_id)::int AS co_doc, count(*) FILTER (WHERE post_id IS NOT NULL AND NOT not_stated)::int AS nguoi_co,
           count(*) FILTER (WHERE not_stated AND may IS NOT NULL)::int AS may_dien, count(DISTINCT ref_id) FILTER (WHERE not_stated AND may IS NOT NULL)::int AS bai FROM j`);
}
await in_("tập 24/11 theo lát và người lưu", `${goc(true)}
  SELECT lat, saved_by, count(DISTINCT ref_id)::int AS bai, count(DISTINCT ref_id) FILTER (WHERE EXISTS (SELECT 1 FROM stg_zalo_posts p WHERE p.post_id = ref_id AND btrim(p.text) <> ''))::int AS con_chu
    FROM j WHERE not_stated AND may IS NOT NULL GROUP BY 1, 2 ORDER BY 1, 2`);
const { rows: ma } = await c.query(`${goc(true)} SELECT DISTINCT ref_id FROM j WHERE not_stated AND may IS NOT NULL`);
console.log(`== khoá tập: ${ma.length} mã, băm ${createHash("sha256").update(ma.map((r) => r.ref_id).sort().join("\n"), "utf8").digest("hex")}`);
await c.end();
