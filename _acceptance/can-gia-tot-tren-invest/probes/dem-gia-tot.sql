-- can-gia-tot-tren-invest AC-10 — câu đếm ĐỘC LẬP số trên công tắc «Chỉ căn giá tốt», viết lại từ đặc tả (design doc §2),
-- không gọi mã app. Chạy chỉ đọc: BEGIN TRANSACTION READ ONLY; \i dem-gia-tot.sql; ROLLBACK;
-- Một dòng mỗi thị trường × loại tin: tin_gia_tot (trước gom), dong (sau gom = số trên công tắc).
WITH hien AS (                       -- điều kiện hiện công khai của trang Bán, Cho thuê (TR1)
  SELECT o.*, coalesce(m.id, a.id) AS market
  FROM sale_offers o JOIN areas a ON a.id = o.area_id LEFT JOIN areas m ON m.id = a.parent_id AND a.region_type <> 'market'
  WHERE o.kind IN ('sale', 'rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
    AND o.price_vnd > 0 AND o.area_m2 > 0
    AND (o.kind <> 'sale' OR o.price_vnd >= 500000000)
    AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
    AND o.source NOT IN ('S02', 'S08')
    AND o.last_seen >= now() - interval '30 days'
), gia_tot AS (                      -- nhãn «Giá tốt» cấp dự án, rẻ hơn trung vị từ 5% tới 50%
  SELECT hien.*, r.nut FROM hien JOIN offer_price_rank r ON r.offer_id = hien.offer_id
  WHERE r.cap = 'du_an' AND r.nhan = 'gia-tot' AND r.duoi_trung_vi_pct <= 50
)
SELECT market, kind, count(*) AS tin_gia_tot,
       count(DISTINCT (coalesce(seller_phone_hash, nullif(seller_ref, ''), offer_id), nut, kind, coalesce(bedrooms, -1), round(area_m2))) AS dong
FROM gia_tot GROUP BY market, kind ORDER BY market, kind;
