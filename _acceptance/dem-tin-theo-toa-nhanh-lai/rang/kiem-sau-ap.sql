-- kiem-sau-ap.sql — HT108: chạy ngay sau khi áp 190 (ap.md mục 4). Chỉ đọc. So view mới với nguyên văn câu cũ (thân 173) trên cùng một ảnh chụp.
-- `lech` phải bằng 0. `khac_bang_chieu` chỉ để biết: bảng chiếu là số của lượt làm tươi trước, tin mới trong 20 giờ làm nó khác.
-- Tắt nối lặp để câu cũ chạy vài giây thay vì mười bốn phút; cách nối không đổi kết quả.
BEGIN READ ONLY;
SET LOCAL enable_nestloop = off;
SET LOCAL statement_timeout = '120s';
WITH moi AS MATERIALIZED (
  SELECT building_key, active_listing_count FROM v_chieu_listing_counts
), cu AS MATERIALIZED (
  SELECT ob.building_key, count(DISTINCT ob.offer_id)::int AS active_listing_count
    FROM offer_building ob
    JOIN sale_offers o ON o.offer_id = ob.offer_id
    JOIN registry_buildings rb ON rb.building_key = ob.building_key
   WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active'
   GROUP BY ob.building_key
)
SELECT (SELECT count(*)::int FROM cu) AS toa_cu, (SELECT count(*)::int FROM moi) AS toa_moi,
       (SELECT count(*)::int FROM moi FULL JOIN cu USING (building_key)
         WHERE moi.active_listing_count IS DISTINCT FROM cu.active_listing_count) AS lech,
       (SELECT count(*)::int FROM moi FULL JOIN registry_building_listing_counts c USING (building_key)
         WHERE moi.active_listing_count IS DISTINCT FROM c.active_listing_count) AS khac_bang_chieu;
COMMIT;
