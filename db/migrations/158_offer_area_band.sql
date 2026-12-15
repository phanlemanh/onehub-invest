-- 158_offer_area_band.sql — GC3 dien-tich-suy-ra-len-cong: dải diện tích suy ra theo TIN, để cổng Invest (và cloud qua
-- sync-cloud) đọc mà không phải hiểu phát biểu. Nguồn: phát biểu living_area sống rule dtsr-* của GC2 (154, cột value_low).
-- Một dòng mỗi tin S03 sống thiếu m² có phát biểu dải; tin nhiều post lấy dòng của phát biểu id nhỏ nhất (GC2 bảo đảm các post
-- một tin cùng dải). Loại tin có BẤT KỲ bài nào gắn nhãn ý định khác 'offer' (inquiry, not_listing, unknown) trong silver_labels —
-- lời hàng «0 tin đi tìm mua hay không phải tin rao lọt lên»; tin không nhãn đi qua (Known limits). Cổng Phạm vi 02/12, số 158 do
-- giám sát cấp. Chỉ máy thu (cloud là bảng cùng tên, docs/ops/cloud-schema-catchup-2026-12-02-offer-area-band.sql).
-- Lùi: _acceptance/dien-tich-suy-ra-len-cong/lui/lui-158.sql. Idempotent.
CREATE OR REPLACE VIEW offer_area_band AS
SELECT DISTINCT ON (o.offer_id)
       o.offer_id,
       f.value_low::numeric AS area_low,
       f.value::numeric     AS area_high,
       f.evidence ->> 'muc' AS muc,
       (f.evidence ->> 'n')::int AS n,
       f.rule_id AS rule_id
  FROM sale_offers o
 CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
  JOIN field_assertions f
    ON f.subject_key = 'S03:' || p.post_id
   AND f.field = 'living_area'
   AND f.retracted_at IS NULL
   AND f.rule_id IN ('dtsr-truc', 'dtsr-toa', 'dtsr-phan-khu')
   AND f.value_low IS NOT NULL
 WHERE o.source = 'S03'
   AND coalesce(o.area_m2, 0) = 0
   AND NOT EXISTS (
         SELECT 1 FROM silver_labels s, unnest(o.post_ids) q(post_id)
          WHERE s.post_id = q.post_id AND s.listing_intent IS DISTINCT FROM 'offer' AND s.listing_intent IS NOT NULL)
 ORDER BY o.offer_id, f.id;

COMMENT ON VIEW offer_area_band IS
  'GC3 (158): dải diện tích suy ra theo tin (GC2 dtsr-*), bỏ tin có nhãn ý định khác offer; sync-cloud chép lên bảng cùng tên.';
