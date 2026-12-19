-- gia-tot-theo-vi-tri-invest AC-9, AC-10 — câu đếm ĐỘC LẬP danh sách «Dự án» của chế độ «Chỉ căn giá tốt», viết lại từ đặc tả
-- (design doc §2.1), không gọi mã app. Cùng định nghĩa tập tin giá tốt với CG7 (can-gia-tot-tren-invest/probes/dem-gia-tot.sql).
-- Chạy chỉ đọc: BEGIN TRANSACTION READ ONLY; \i dem-du-an.sql; ROLLBACK;
-- Một dòng mỗi thị trường × loại tin × nút dự án có tên: tin_gia_tot (trước gom = «N căn giá tốt»), dong (sau gom = số dòng khi
-- lọc đúng dự án đó). Dòng `-- @ten` là điều kiện tên nút; probe thay bảng asset_nodes để dựng đối chứng đỏ.
WITH hien AS (                       -- điều kiện hiện công khai của trang Bán, Cho thuê (TR1)
  SELECT o.*, coalesce(m.id, a.id) AS market
  FROM sale_offers o JOIN areas a ON a.id = o.area_id LEFT JOIN areas m ON m.id = a.parent_id AND a.region_type <> 'market'
  WHERE o.kind IN ('sale', 'rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
    AND o.price_vnd > 0 AND o.area_m2 > 0
    AND (o.kind <> 'sale' OR o.price_vnd >= 500000000)
    AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
    AND o.source NOT IN ('S02', 'S08')
    AND o.last_seen >= now() - interval '30 days'
), gia_tot AS (                      -- nhãn «Giá tốt» cấp dự án, rẻ hơn trung vị tới 50%
  SELECT hien.*, r.nut FROM hien JOIN offer_price_rank r ON r.offer_id = hien.offer_id
  WHERE r.cap = 'du_an' AND r.nhan = 'gia-tot' AND r.duoi_trung_vi_pct <= 50
)
SELECT g.market, g.kind, g.nut, max(btrim(n.name)) AS ten, count(*) AS tin_gia_tot,
       count(DISTINCT (coalesce(g.seller_phone_hash, nullif(g.seller_ref, ''), g.offer_id), g.kind, coalesce(g.bedrooms, -1), round(g.area_m2))) AS dong
FROM gia_tot g JOIN asset_nodes n ON n.id::text = g.nut
WHERE nullif(btrim(n.name), '') IS NOT NULL -- @ten
GROUP BY g.market, g.kind, g.nut ORDER BY g.market, g.kind, g.nut;
