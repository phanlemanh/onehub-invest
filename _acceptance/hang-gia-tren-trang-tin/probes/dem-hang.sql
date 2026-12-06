-- dem-hang.sql — HG1 E8: mỗi tin hiện công khai (VISIBLE của offers-public.ts, viết lại độc lập) kèm thị trường tổ tiên và câu
-- HG1 kỳ vọng theo luật AC-1…AC-4: một dòng hạng mỗi tin (ưu tiên cấp dự án), X làm tròn một chữ số, |X| > 50 không câu, dòng
-- dự án nút không tên không câu, tin giá tốt (nhãn gia-tot cấp dự án, tới 50%, nút có tên — điều kiện DEAL_JOIN của CG7) giữ khối CG7 nên không tính.
WITH RECURSIVE len AS (
  SELECT a.id AS goc, a.parent_id AS id, 1 AS sau FROM areas a
  UNION ALL
  SELECT len.goc, x.parent_id, len.sau + 1 FROM len JOIN areas x ON x.id = len.id WHERE x.region_type <> 'market' AND len.sau < 8
), tt AS (
  SELECT DISTINCT ON (len.goc) len.goc, m.id AS market FROM len JOIN areas m ON m.id = len.id AND m.region_type = 'market'
  ORDER BY len.goc, len.sau
), v AS (
  SELECT o.offer_id, o.kind, coalesce(tt.market, CASE WHEN a.region_type = 'market' THEN a.id END) AS market
  FROM sale_offers o JOIN areas a ON a.id = o.area_id LEFT JOIN tt ON tt.goc = a.id
  WHERE o.kind IN ('sale', 'rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
    AND o.price_vnd > 0 AND o.area_m2 > 0 AND o.area_id IS NOT NULL
    AND (o.kind <> 'sale' OR o.price_vnd >= 500000000)
    AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
    AND o.source <> ALL (ARRAY['S02', 'S08'])
    AND o.last_seen >= now() - interval '30 days'
), h AS (
  SELECT DISTINCT ON (x.offer_id) x.offer_id, x.cap, x.nhan, x.duoi_trung_vi_pct, nullif(btrim(n.name), '') AS ten
  FROM offer_price_rank x LEFT JOIN asset_nodes n ON x.cap = 'du_an' AND n.id::text = x.nut
  ORDER BY x.offer_id, (x.cap = 'du_an') DESC
)
SELECT v.offer_id, v.kind, v.market, h.cap,
       CASE
         WHEN h.cap = 'du_an' AND h.nhan = 'gia-tot' AND h.duoi_trung_vi_pct <= 50 AND h.ten IS NOT NULL THEN 'gia-tot'
         WHEN h.duoi_trung_vi_pct IS NULL OR h.cap IS NULL THEN NULL
         WHEN abs(round(h.duoi_trung_vi_pct, 1)) > 50 THEN NULL
         WHEN h.cap = 'du_an' AND h.ten IS NULL THEN NULL
         WHEN round(h.duoi_trung_vi_pct, 1) > 0 THEN 'thap'
         WHEN round(h.duoi_trung_vi_pct, 1) < 0 THEN 'cao'
         ELSE 'ngang' END AS chieu,
       CASE WHEN abs(h.duoi_trung_vi_pct) > 50 THEN 'cao' END AS chieu_khong_tran
FROM v LEFT JOIN h ON h.offer_id = v.offer_id
