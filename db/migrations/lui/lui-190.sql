-- lui-190.sql — lùi 190_dem_tin_theo_toa_nhanh.sql: view v_chieu_listing_counts trở lại nguyên văn thân 173 và chú thích 175.
-- Không đụng bảng hay dòng nào. Chạy tay, một giao dịch; lượt làm tươi đang chạy thì dừng sau 5 giây, chạy lại sau.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE OR REPLACE VIEW v_chieu_listing_counts AS
SELECT ob.building_key, count(DISTINCT ob.offer_id)::int AS active_listing_count
  FROM offer_building ob
  JOIN sale_offers o ON o.offer_id = ob.offer_id
  JOIN registry_buildings rb ON rb.building_key = ob.building_key
 WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active'
 GROUP BY ob.building_key;

COMMENT ON VIEW v_chieu_listing_counts IS 'DN8: thân tính của bảng chiếu registry_building_listing_counts (173); chỉ máy thu';

COMMIT;
