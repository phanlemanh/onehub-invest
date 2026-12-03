-- can-gia-tot-tren-invest AC-11 — câu đếm ĐỘC LẬP số tin hiện công khai mang tên dự án trên Invest, viết lại từ đặc tả,
-- không gọi mã app. Chạy chỉ đọc: BEGIN TRANSACTION READ ONLY; \i dem-ten-du-an.sql; ROLLBACK;
-- Tên dự án = tên nút của dòng hạng cấp dự án (mọi nhãn); tin không có dòng đó không mang tên dự án.
WITH hien AS (                       -- điều kiện hiện công khai của trang Bán, Cho thuê (TR1), như dem-gia-tot.sql
  SELECT o.*, coalesce(m.id, a.id) AS market
  FROM sale_offers o JOIN areas a ON a.id = o.area_id LEFT JOIN areas m ON m.id = a.parent_id AND a.region_type <> 'market'
  WHERE o.kind IN ('sale', 'rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
    AND o.price_vnd > 0 AND o.area_m2 > 0
    AND (o.kind <> 'sale' OR o.price_vnd >= 500000000)
    AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
    AND o.source NOT IN ('S02', 'S08')
    AND o.last_seen >= now() - interval '30 days'
)
SELECT hien.market, hien.kind, count(*) AS tin_hien,
       count(n.name) FILTER (WHERE nullif(btrim(n.name), '') IS NOT NULL) AS tin_co_ten_du_an
FROM hien
LEFT JOIN offer_price_rank r ON r.offer_id = hien.offer_id AND r.cap = 'du_an'
LEFT JOIN asset_nodes n ON n.id::text = r.nut
GROUP BY hien.market, hien.kind ORDER BY hien.market, hien.kind;
