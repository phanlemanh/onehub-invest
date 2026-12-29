-- 181_ban_chieu_bo_so_bu.sql — DA77 chuan-hoa-thuoc-tinh-can: bản chiếu danh bạ lên cloud không nhận số bù từ S08, S10.
-- Hồ sơ _acceptance/chuan-hoa-thuoc-tinh-can/ (AC-7) · quy ước docs/architecture/quy-uoc-thuoc-tinh-can.md.
--
-- Lệnh thuoc-tinh-can-nguon-kho.mjs ghi phát biểu Unit luật ttc-s08, ttc-s10 vào ô S16 trống. View tính của bản chiếu đọc mọi phát biểu
-- Unit còn sống, nên số bù sẽ tự lên cloud và ra data-api ở lượt làm tươi kế. Hợp đồng của hàng nói số bù chỉ ở máy thu; tệp này giữ đúng lời ấy.
--   v_chieu_units (thân 173, tên 175) — thêm điều kiện bỏ mọi rule_id bắt đầu bằng ttc-; phần còn lại nguyên văn.
--   v_toa_l4      (173)               — cùng điều kiện: số bù loại nhà không được làm một toà rời bản chiếu.
-- Lọc theo tiền tố chứ không theo hai mã: nguồn bù thêm sau này (S17) mặc định cũng ở lại máy thu. So bằng coalesce(rule_id, '') vì phát biểu
-- S16 để rule_id NULL. Cho số bù lên cloud là một hàng khác, cần lời riêng của Mạnh.
-- CHỈ ÁP Ở DB MÁY THU: cloud không có hai view này (cloud giữ bảng registry_units). Không đổi bảng, không đổi cột.
-- Phải áp TRƯỚC lượt --ghi đầu (lệnh tự từ chối ghi khi chưa áp). Áp lại được.
-- Lùi: --rut S08, --rut S10 trước, rồi CREATE OR REPLACE hai view theo thân 173 (đổi registry_units thành v_chieu_units).

CREATE OR REPLACE VIEW v_toa_l4 AS
SELECT DISTINCT u.building_key
  FROM units u
  JOIN field_assertions fa
    ON fa.subject_key = u.unit_key AND fa.resource_name = 'Unit' AND fa.field = 'property_type'
   AND fa.value = 'house' AND fa.retracted_at IS NULL
   AND coalesce(fa.rule_id, '') NOT LIKE 'ttc-%'
 WHERE u.status = 'active'
;

CREATE OR REPLACE VIEW v_chieu_units AS
SELECT u.unit_key, u.building_key, u.floor, u.status, u.merged_into,
       tt.living_area, tt.bedrooms, tt.bathrooms, tt.property_type
  FROM units u
  JOIN registry_buildings rb ON rb.building_key = u.building_key
  LEFT JOIN LATERAL (
    SELECT max(w.value) FILTER (WHERE w.field = 'living_area')   AS living_area,
           max(w.value) FILTER (WHERE w.field = 'bedrooms')      AS bedrooms,
           max(w.value) FILTER (WHERE w.field = 'bathrooms')     AS bathrooms,
           max(w.value) FILTER (WHERE w.field = 'property_type') AS property_type
      FROM (
        SELECT DISTINCT ON (fa.field) fa.field, fa.value
          FROM field_assertions fa
         WHERE fa.subject_key = u.unit_key AND fa.resource_name = 'Unit' AND fa.retracted_at IS NULL
           AND fa.method <> 'registry_inherit'
           AND coalesce(fa.rule_id, '') NOT LIKE 'ttc-%'
           AND fa.field IN ('living_area', 'bedrooms', 'bathrooms', 'property_type')
         ORDER BY fa.field,
                  CASE fa.evidence_tier WHEN 'fact' THEN 3 WHEN 'observed' THEN 2 ELSE 1 END DESC,
                  fa.observed_at DESC, fa.id DESC) w) tt ON true
 WHERE u.status IN ('active', 'merged')
;
