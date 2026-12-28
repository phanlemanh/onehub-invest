-- 190_dem_tin_theo_toa_nhanh.sql — HT108 đếm tin theo toà chạy nhanh lại (dem-tin-theo-toa-nhanh-lai).
--
-- View tính v_chieu_listing_counts (173, đổi tên ở 175) nối thẳng offer_building với registry_buildings; bộ tối ưu ước phần gắn tin chỉ có
-- 1 dòng nên tính lại registry_buildings cho từng tin: 822 giây một lần đọc (M5, 27/12). Bản này tính danh sách toà một lần, đếm một lần,
-- rồi mới nối: 1,5 giây, 0 toà lệch trên 152 toà.
--
-- Luật đếm giữ nguyên: tin đang rao, gắn tới mức toà, trạng thái gắn, mỗi tin một lần, chỉ toà có trong registry_buildings.
-- Tên view, tên cột, kiểu cột không đổi. Chỉ máy thu: cloud giữ bảng registry_building_listing_counts, không có view này.
-- Áp lại được. Lùi: db/migrations/lui/lui-190.sql. Áp với lock_timeout 5 s, lượt làm tươi đang chạy thì dừng và áp lại sau.

CREATE OR REPLACE VIEW v_chieu_listing_counts AS
WITH toa AS MATERIALIZED (
  SELECT building_key FROM registry_buildings
), dem AS MATERIALIZED (
  SELECT ob.building_key, count(DISTINCT ob.offer_id)::int AS active_listing_count
    FROM offer_building ob
    JOIN sale_offers o ON o.offer_id = ob.offer_id
   WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active'
   GROUP BY ob.building_key
)
SELECT building_key, active_listing_count FROM dem WHERE building_key IN (SELECT building_key FROM toa);

COMMENT ON VIEW v_chieu_listing_counts IS
  'DN8 + HT108 (190): thân tính của bảng chiếu registry_building_listing_counts, tính danh sách toà một lần rồi mới nối; chỉ máy thu';
