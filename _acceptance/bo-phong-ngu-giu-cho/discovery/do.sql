-- do.sql — DA84 bước nghĩ: đo trên DB máy thu, CHỈ ĐỌC, một lượt ngắn khi giữ khoá s4. Chỉ in số đếm và tên ngắn dự án; không mã căn, không tên nguồn.
\set ON_ERROR_STOP on
\pset format unaligned
\pset fieldsep ' | '
\pset tuples_only on
\timing on
BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '90s';
SET LOCAL work_mem = '256MB';
-- can: mỗi căn danh bạ có mã S16, dòng của lần thu mới nhất có mã ấy, số phòng ngủ S16 đang sống
\set can 'chon AS MATERIALIZED (SELECT DISTINCT ON (x.du_an, upper(btrim(x.ma_can))) x.du_an, upper(btrim(x.ma_can)) AS ma, x.height_type, x.house_style, x.property_type, x.bedroom, x.area_using FROM stg_s16_can_chi_tiet x JOIN airbnb_snapshots s USING (snapshot_id) ORDER BY x.du_an, upper(btrim(x.ma_can)), s.collected_at DESC NULLS LAST, s.snapshot_id DESC, x.dong), bd AS MATERIALIZED (SELECT value, object_key FROM registry_aliases WHERE source = ''S16'' AND kind = ''ma_nguon'' AND retired_at IS NULL AND object_key LIKE ''unt\\_%''), pn AS MATERIALIZED (SELECT subject_key, value, run_id FROM field_assertions WHERE resource_name = ''Unit'' AND field = ''bedrooms'' AND method = ''source_field'' AND evidence ->> ''nguon'' = ''S16'' AND retracted_at IS NULL), can AS MATERIALIZED (SELECT DISTINCT ON (bd.object_key) bd.object_key AS u, regexp_replace(c.du_an, ''^[a-z0-9]+-'', '''') AS du_an, CASE WHEN c.height_type = ''LOW_RISE'' THEN ''thap'' WHEN coalesce(c.house_style, '''') ~ ''(BEDROOM|STUDIO)'' THEN ''cao, kieu co so phong'' ELSE ''cao, kieu khong so phong'' END AS nhom, c.bedroom, c.property_type, c.house_style, c.area_using, pn.value AS pn, pn.run_id FROM chon c JOIN bd ON bd.value = c.du_an || ''/'' || c.ma LEFT JOIN pn ON pn.subject_key = bd.object_key ORDER BY bd.object_key)'

\echo == 1. dòng phòng ngủ S16 đang sống, theo nhóm và giá trị
WITH :can SELECT nhom, coalesce(pn, 'trống'), count(*) FROM can GROUP BY 1, 2 ORDER BY 1, 3 DESC;
\echo == 2. cùng số ấy theo dự án, chỉ hai nhóm sẽ để trống
WITH :can SELECT nhom, du_an, coalesce(pn, 'trống'), count(*) FROM can WHERE nhom <> 'cao, kieu co so phong' GROUP BY 1, 2, 3 ORDER BY 1, 2, 4 DESC;
\echo == 3. dòng S16 phòng ngủ đang sống mà không nối được về một dòng thu (sót nếu chỉ rút theo lần thu)
WITH :can SELECT count(*) FROM pn WHERE NOT EXISTS (SELECT 1 FROM can WHERE can.u = pn.subject_key);
\echo == 4. bên chiếu lên cloud: căn hai nhóm có phòng ngủ ở registry_units
WITH :can SELECT can.nhom, count(*), count(r.bedrooms), min(r.bedrooms::text), max(r.bedrooms::text) FROM can JOIN registry_units r ON r.unit_key = can.u WHERE can.nhom <> 'cao, kieu co so phong' GROUP BY 1;
\echo == 5. phòng ngủ của nguồn khác, đang sống, ở căn hai nhóm: luật, nguồn, giá trị
WITH :can SELECT can.nhom, can.du_an, coalesce(f.rule_id, f.method), f.evidence ->> 'nguon', f.value, count(*) FROM can JOIN field_assertions f ON f.subject_key = can.u AND f.resource_name = 'Unit' AND f.field = 'bedrooms' AND f.retracted_at IS NULL AND NOT (f.method = 'source_field' AND f.evidence ->> 'nguon' = 'S16') WHERE can.nhom <> 'cao, kieu co so phong' GROUP BY 1, 2, 3, 4, 5 ORDER BY 6 DESC LIMIT 30;
\echo == 6. S08 khai phòng ngủ của nhà thấp tầng, mọi dự án (lần thu mới nhất từng mã)
WITH m AS (SELECT DISTINCT ON (project_id, product_code) project_id, product_code, project_type, number_of_room, number_of_wc FROM stg_s08_inventory ORDER BY project_id, product_code, coalesce(fetched_at, captured_at) DESC) SELECT project_type, number_of_room, count(*), count(DISTINCT project_id) FROM m GROUP BY 1, 2 ORDER BY 1, 3 DESC LIMIT 30;
\echo == 7. tin rao gắn đúng căn thấp tầng: phòng ngủ tin nói, cạnh số S16
WITH :can SELECT can.nhom, o.source, CASE WHEN o.bedrooms IS NULL THEN 'tin không nói' WHEN o.bedrooms >= 6 THEN '6 trở lên' ELSE o.bedrooms::text END, count(*), count(DISTINCT can.u) FROM offer_unit ou JOIN can ON can.u = ou.unit_key JOIN sale_offers o USING (offer_id) WHERE can.nhom <> 'cao, kieu co so phong' GROUP BY 1, 2, 3 ORDER BY 1, 2, 4 DESC;
\echo == 8. tin rao nhà (property_type house) ở các dự án có nhà thấp tầng S16: phòng ngủ tin nói
WITH :can, da AS (SELECT DISTINCT a.id FROM asset_nodes a WHERE a.node_type = 'project' AND EXISTS (SELECT 1 FROM can WHERE can.nhom = 'thap' AND a.slug LIKE '%' || can.du_an)) SELECT CASE WHEN o.bedrooms IS NULL THEN 'tin không nói' WHEN o.bedrooms >= 6 THEN '6 trở lên' ELSE o.bedrooms::text END AS pn, count(*), round(percentile_cont(0.5) WITHIN GROUP (ORDER BY o.area_m2)::numeric) FROM offer_project p JOIN da ON da.id = p.project_node_id JOIN sale_offers o USING (offer_id) WHERE o.property_type = 'house' GROUP BY 1 ORDER BY 2 DESC;
\echo == 8b. dòng sẽ rút theo mã kiểu nhà, và đang có trên bản chiếu lên cloud
WITH :can SELECT can.nhom, coalesce(nullif(can.house_style, ''), 'trống'), count(*), count(r.bedrooms) FROM can LEFT JOIN registry_units r ON r.unit_key = can.u WHERE can.nhom <> 'cao, kieu co so phong' AND can.pn IS NOT NULL GROUP BY 1, 2 ORDER BY 1, 3 DESC;
\echo == 9. thẻ soát diện tích danh mục nhóm 1 phòng ngủ đang mở
SELECT status, split_part(item_id, ':', 3), count(*) FROM review_queue WHERE item_type = 'data_quality' AND item_id LIKE 'dtsr-danh-muc:%' GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 12;
\echo == 10. lần thu mới nhất S08, S16
SELECT 'S08', max(coalesce(fetched_at, captured_at)) FROM stg_s08_inventory UNION ALL SELECT 'S16', max(s.collected_at) FROM airbnb_snapshots s WHERE EXISTS (SELECT 1 FROM stg_s16_can_chi_tiet x WHERE x.snapshot_id = s.snapshot_id);
ROLLBACK;
