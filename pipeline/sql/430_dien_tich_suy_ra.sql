-- 430_dien_tich_suy_ra.sql — GC2 dien-tich-suy-ra-toa-truc: tập dải diện tích suy ra MONG MUỐN (chỉ đọc; ghi do
-- pipeline/lib/dien-tich-suy-ra.mjs). Tham số: $1 = số mẫu tối thiểu (5, Cổng Phạm vi 02/12 Hỏi-1); $2 = ô «kind:muc» bị chặn.
-- Tin đích: S03 sống, căn hộ, thiếu m², có số phòng ngủ, gắn trục / toà / phân khu (view offer_unit, offer_building, trạng thái
-- «gan»). Mẫu của mức X: MỌI tin S03 sống, căn hộ, có m², thuộc X — kể cả tin gắn sâu hơn (tin gắn trục thuộc toà của trục) —,
-- cùng số phòng ngủ, cùng số WC khi tin đích có WC. Gộp bán và thuê (Hỏi-3). Mức: sâu nhất đủ $1 mẫu (trục → toà → phân khu,
-- Hỏi-2 nhận phân khu). Dải: phân vị 10–90 (percentile_cont), làm tròn 0,1 m². Danh mục (S08, S16) KHÔNG vào mẫu.
-- Một dòng mỗi tin đích có dải: offer_id, kind, post_ids, muc, nhom, pn, wc, n, p10, p90.
WITH tin AS (
  SELECT o.offer_id, o.kind, o.post_ids, o.bedrooms AS pn, o.bathrooms AS wc,
         CASE WHEN o.area_m2 > 0 THEN o.area_m2 END AS a
    FROM sale_offers o
   WHERE o.source = 'S03' AND o.property_type = 'apartment' AND o.bedrooms IS NOT NULL
), gan AS (
  SELECT t.*,
         CASE WHEN u.muc IN ('truc', 'can') THEN u.stack_key END AS truc,
         coalesce(u.building_key, b.building_key) AS toa,
         coalesce(b.subzone_node_id, pk.region_node_id)::text AS phan_khu
    FROM tin t
    LEFT JOIN LATERAL (SELECT x.muc, x.stack_key, x.building_key FROM offer_unit x
                        WHERE x.offer_id = t.offer_id AND x.status = 'gan'
                        ORDER BY x.muc = 'toa', x.stack_key NULLS LAST LIMIT 1) u ON true
    LEFT JOIN LATERAL (SELECT y.building_key, y.subzone_node_id FROM offer_building y
                        WHERE y.offer_id = t.offer_id AND y.status = 'gan'
                        ORDER BY y.building_key NULLS LAST LIMIT 1) b ON true
    -- tin gắn toà (hay trục) thuộc phân khu chứa toà: nút vùng của toà khi nút ấy là phân khu (subzone, hay nút building
    -- làm phân khu của Grand Park — ADR-0016 §3); toà nằm thẳng dưới dự án thì không có phân khu.
    LEFT JOIN LATERAL (SELECT v.region_node_id FROM v_toa_nut_vung v JOIN asset_nodes n ON n.id = v.region_node_id
                        WHERE v.building_key = coalesce(u.building_key, b.building_key) AND n.node_type IN ('subzone', 'building')
                        LIMIT 1) pk ON true
), muc AS (
  SELECT offer_id, 'truc' AS muc, truc AS k, 1 AS tt FROM gan WHERE truc IS NOT NULL
  UNION ALL SELECT offer_id, 'toa', toa, 2 FROM gan WHERE toa IS NOT NULL
  UNION ALL SELECT offer_id, 'phan_khu', phan_khu, 3 FROM gan WHERE phan_khu IS NOT NULL
), mau AS (
  SELECT m.muc, m.k, g.pn, g.wc, g.a::float8 AS a FROM muc m JOIN gan g USING (offer_id) WHERE g.a IS NOT NULL
), dich AS (
  SELECT g.offer_id, g.kind, g.post_ids, g.pn, g.wc, m.muc, m.k, m.tt
    FROM gan g JOIN muc m USING (offer_id) WHERE g.a IS NULL
), thu AS (
  SELECT d.offer_id, d.kind, d.muc, d.k, d.tt, count(*) AS n,
         percentile_cont(0.1) WITHIN GROUP (ORDER BY x.a) AS p10,
         percentile_cont(0.9) WITHIN GROUP (ORDER BY x.a) AS p90
    FROM dich d
    JOIN mau x ON x.muc = d.muc AND x.k = d.k AND x.pn = d.pn AND (d.wc IS NULL OR x.wc = d.wc)
   GROUP BY d.offer_id, d.kind, d.muc, d.k, d.tt
  HAVING count(*) >= $1
), chon AS (
  -- Ô loại × mức bị chặn ($2, mảng «kind:muc» — thử ngược của chính lượt dưới ngưỡng, GS phán (A) 02/12): bỏ mức đó, lấy mức kế
  -- còn đủ mẫu (trục → toà → phân khu); hết mức thì tin không có dải.
  SELECT DISTINCT ON (offer_id) * FROM thu
   WHERE NOT ((kind || ':' || muc) = ANY (coalesce($2::text[], '{}'::text[])))
   ORDER BY offer_id, tt
)
SELECT d.offer_id, d.kind, d.post_ids, c.muc, c.k AS nhom, d.pn, d.wc, c.n::int AS n,
       round(c.p10::numeric, 1)::text AS p10, round(c.p90::numeric, 1)::text AS p90
  FROM chon c
  JOIN (SELECT DISTINCT offer_id, kind, post_ids, pn, wc FROM dich) d USING (offer_id)
 ORDER BY d.offer_id;
