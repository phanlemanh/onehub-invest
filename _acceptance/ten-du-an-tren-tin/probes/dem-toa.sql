-- dem-toa.sql — tập tin hiện công khai (điều kiện VISIBLE của app/src/lib/offers-public.ts, viết lại độc lập), kèm thị trường
-- tổ tiên và cột chữ toà đã trim. Dùng cho cả phép đếm dòng toà và phép đếm thẻ có thị trường.
WITH RECURSIVE len AS (
  SELECT a.id AS goc, a.parent_id AS id, 1 AS sau FROM areas a
  UNION ALL
  SELECT len.goc, x.parent_id, len.sau + 1 FROM len JOIN areas x ON x.id = len.id
  WHERE x.region_type <> 'market' AND len.sau < 8
), tt AS (
  SELECT DISTINCT ON (len.goc) len.goc, m.id AS market FROM len JOIN areas m ON m.id = len.id AND m.region_type = 'market'
  ORDER BY len.goc, len.sau
)
SELECT o.offer_id, o.kind, o.area_id, a.region_type, coalesce(tt.market, CASE WHEN a.region_type = 'market' THEN a.id END) AS market,
       nullif(btrim(o.block_raw), '') AS toa
FROM sale_offers o JOIN areas a ON a.id = o.area_id LEFT JOIN tt ON tt.goc = a.id
WHERE o.kind IN ('sale', 'rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
  AND o.price_vnd > 0 AND o.area_m2 > 0 AND o.area_id IS NOT NULL
  AND (o.kind <> 'sale' OR o.price_vnd >= 500000000)
  AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
  AND o.source <> ALL (ARRAY['S02', 'S08'])
  AND o.last_seen >= now() - interval '30 days'
