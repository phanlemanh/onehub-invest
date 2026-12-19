-- kiem-sau.sql — DA14b bước 5/5 sau khi áp 146, chạy bac-du-lieu --write rồi do-hang-ngay --write trên DB máy thu
-- (truy vấn 5 cần lượt do-hang-ngay). Chỉ đọc.
-- 1. độ biến động: cả hai hàm 's' (chưa áp hay đã lùi: 'i')
SELECT proname, provolatile FROM pg_proc WHERE proname IN ('offer_core_complete', 'offer_data_level') ORDER BY 1;
-- 2. vế phường của luật mới: mã thị trường không đủ lõi (kỳ vọng f), mã phường đủ lõi (kỳ vọng t)
SELECT offer_core_complete('sale', 'apartment', 1, 1, (SELECT id FROM areas WHERE region_type = 'market' ORDER BY id LIMIT 1)) AS thi_truong,
       offer_core_complete('sale', 'apartment', 1, 1, (SELECT id FROM areas WHERE region_type = 'submarket' ORDER BY id LIMIT 1)) AS phuong;
-- 3. tin đủ lõi theo nguồn (mốc chạy thử 04/12: S03 3.646 → 3.575, S05 5, S06 165.590; S03 tăng theo tin mới)
SELECT source, count(*) FILTER (WHERE offer_core_complete(kind, property_type, price_vnd, area_m2, area_id)) AS du_loi FROM sale_offers
 GROUP BY 1 ORDER BY 1;
-- 4. bậc hôm nay (sau bac-du-lieu --write): không đơn vị B1/B2 nào mang khu không phải phường
SELECT data_level, count(*) FILTER (WHERE a.region_type IS DISTINCT FROM 'submarket') AS khong_phuong, count(*) AS tong
  FROM data_level_units() d LEFT JOIN areas a ON a.id = d.area_id GROUP BY 1 ORDER BY 1;
-- 5. dòng chuyển bậc của ngày áp (lối A của Hỏi-1: khoảng 71 dòng tụt về B0, đo 04/12: 66 B1, 5 B2; có thể cao hơn theo tin S03 chỉ tới tỉnh)
SELECT huong, to_level, count(*) FROM data_level_change WHERE snap_date = current_date GROUP BY 1, 2 ORDER BY 1, 2;
