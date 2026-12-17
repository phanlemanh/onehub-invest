-- dem-tin-du-an.sql — DA13 E17 (AC-6, AC-12): số tin hiện công khai của từng dự án theo loại, đếm ĐỘC LẬP từ đặc tả. Không đọc
-- view offer_registry_link (148), view của hàng hay mã app. Chạy chỉ đọc trên DB máy thu (bản chép M5).
-- Đường gắn tin (đặc tả 148): một tin thuộc dự án khi bảng gắn gốc offer_project có dòng `mot_du_an` trỏ nút đó — mọi mức gắn
-- (dự án, phân khu, toà, căn) đều mang dòng dự án; tin có nhiều dòng gắn đếm một lần.
-- Bộ lọc công khai (hồ sơ tin-rao-tren-invest, trang Bán): tin còn sống (sale_offers), bán hoặc thuê dài hạn; có loại hình khác
-- `unknown`; giá, diện tích dương; có khu và khu có trong cây; giá bán từ 500 triệu; giá thuê từ 500 nghìn tới dưới 500 triệu;
-- nguồn khác S02, S08; thấy lần cuối trong 30 ngày.
SELECT op.project_node_id,
       count(DISTINCT s.offer_id) FILTER (WHERE s.kind = 'sale') AS sale,
       count(DISTINCT s.offer_id) FILTER (WHERE s.kind = 'rent_lt') AS rent
  FROM offer_project op
  JOIN sale_offers s ON s.offer_id = op.offer_id
  JOIN areas a ON a.id = s.area_id
 WHERE op.status = 'mot_du_an'
   AND op.project_node_id IS NOT NULL
   AND s.kind IN ('sale', 'rent_lt')
   AND s.property_type IS NOT NULL AND s.property_type <> 'unknown'
   AND s.price_vnd > 0 AND s.area_m2 > 0
   AND (s.kind <> 'sale' OR s.price_vnd >= 500000000)
   AND (s.kind <> 'rent_lt' OR (s.price_vnd >= 500000 AND s.price_vnd < 500000000))
   AND s.source NOT IN ('S02', 'S08')
   AND s.last_seen >= now() - interval '30 days'
 GROUP BY op.project_node_id
 ORDER BY op.project_node_id;
