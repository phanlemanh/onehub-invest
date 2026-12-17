-- 173_danh_ba_len_cloud.sql — DN4 danh bạ lên cloud (lát đầu): năm view chiếu cho /v1/properties và /v1/projects.
-- Thiết kế: docs/superpowers/specs/2026-12-16-danh-ba-len-cloud-design.md · hợp đồng _acceptance/danh-ba-len-cloud/contract.md
-- Khuôn VT1 (148): máy thu là VIEW, cloud là BẢNG cùng tên (docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql), sync-cloud
-- chép trọn mỗi lượt. Route data-api đọc bản chiếu ở mọi nơi, không đọc buildings, units, registry_aliases, field_assertions,
-- offer_building (năm bảng gốc này không lên cloud — leakGate của sync-cloud giữ nguyên).
--
--   v_toa_l4                          — luật L4 (docs/architecture/mo-hinh-danh-ba-du-an.md §3.2): toà có căn active mà nguồn khai
--                                       thấp tầng (Unit.property_type = 'house', chưa rút). Chỉ máy thu, không vào FILL.
--   registry_buildings                — THAY bản 148: cùng sáu cột, thêm lọc L4.
--   registry_building_names           — mọi tên còn sống của toà trong bản chiếu (31 toà có từ hai tên; /lookup khớp mọi tên).
--   registry_units                    — căn active + căn gộp của toà trong bản chiếu; bốn thuộc tính theo đúng luật thắng của route PB6
--                                       (thuocTinhCan: bậc bằng chứng fact > observed > khác, rồi observed_at, rồi id; bỏ registry_inherit).
--   registry_code_hashes              — mã nguồn sống (S0x) của toà và căn trong bản chiếu, CHỈ ở dạng HMAC-SHA256 có khoá; không cột
--                                       nào mang mã chữ rõ. Khoá: GUC onehub.danh_ba_khoa của DB máy thu (đặt theo ap.md, không ở kho);
--                                       vắng khoá thì code_hmac NULL và sync dừng ở bước soát bản chiếu.
--   registry_building_listing_counts  — số tin đang rao theo toà, đúng luật PB6 (offer_building muc = toa, status = gan, tin active);
--                                       không cột offer_id.
-- Chuẩn hoá mã trước khi băm: upper(btrim(x)). Bên data-api: createHmac('sha256', DANH_BA_HMAC_KEY).update(x).digest('hex').
-- Cần pgcrypto (đã có). Áp lại được (CREATE OR REPLACE VIEW; registry_buildings giữ đúng sáu cột của 148).
-- Lùi: DROP VIEW IF EXISTS registry_building_listing_counts, registry_code_hashes, registry_units, registry_building_names;
--      rồi áp lại khối registry_buildings của 148; rồi DROP VIEW IF EXISTS v_toa_l4.

CREATE OR REPLACE VIEW v_toa_l4 AS
SELECT DISTINCT u.building_key
  FROM units u
  JOIN field_assertions fa
    ON fa.subject_key = u.unit_key AND fa.resource_name = 'Unit' AND fa.field = 'property_type'
   AND fa.value = 'house' AND fa.retracted_at IS NULL
 WHERE u.status = 'active'
;

CREATE OR REPLACE VIEW registry_buildings AS
SELECT b.building_key, b.upi AS universal_property_id, v.region_node_id, t.value AS building_name, b.iso_region, b.catalog_tier
  FROM buildings b
  LEFT JOIN v_toa_nut_vung v ON v.building_key = b.building_key
  LEFT JOIN LATERAL (
    SELECT a.value FROM registry_aliases a
     WHERE a.object_key = b.building_key AND a.kind = 'ten' AND a.retired_at IS NULL
       AND a.source = ANY (ARRAY['S09', 'S08', 'S16', 'S03'])
     ORDER BY array_position(ARRAY['S09', 'S08', 'S16', 'S03'], a.source), a.first_seen, a.id
     LIMIT 1) t ON true
 WHERE b.status = 'active'
   AND NOT EXISTS (SELECT 1 FROM v_toa_l4 l WHERE l.building_key = b.building_key)
;

CREATE OR REPLACE VIEW registry_building_names AS
SELECT DISTINCT a.object_key AS building_key, a.value AS name
  FROM registry_aliases a
  JOIN registry_buildings rb ON rb.building_key = a.object_key
 WHERE a.kind = 'ten' AND a.retired_at IS NULL
;

CREATE OR REPLACE VIEW registry_units AS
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
           AND fa.field IN ('living_area', 'bedrooms', 'bathrooms', 'property_type')
         ORDER BY fa.field,
                  CASE fa.evidence_tier WHEN 'fact' THEN 3 WHEN 'observed' THEN 2 ELSE 1 END DESC,
                  fa.observed_at DESC, fa.id DESC) w) tt ON true
 WHERE u.status IN ('active', 'merged')
;

CREATE OR REPLACE VIEW registry_code_hashes AS
WITH k AS (SELECT nullif(current_setting('onehub.danh_ba_khoa', true), '') AS khoa),
     ma AS (
       SELECT a.object_key, a.object_key AS building_key, a.value
         FROM registry_aliases a
         JOIN registry_buildings rb ON rb.building_key = a.object_key
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
       UNION ALL
       SELECT a.object_key, ru.building_key, a.value
         FROM registry_aliases a
         JOIN registry_units ru ON ru.unit_key = a.object_key AND ru.status = 'active'
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$')
SELECT encode(hmac(upper(btrim(ma.value)), k.khoa, 'sha256'), 'hex') AS code_hmac,
       CASE WHEN btrim(split_part(ma.value, '/', 2)) <> ''
            THEN encode(hmac(upper(btrim(split_part(ma.value, '/', 2))), k.khoa, 'sha256'), 'hex') END AS unit_code_hmac,
       ma.object_key, ma.building_key
  FROM ma CROSS JOIN k
;

CREATE OR REPLACE VIEW registry_building_listing_counts AS
SELECT ob.building_key, count(DISTINCT ob.offer_id)::int AS active_listing_count
  FROM offer_building ob
  JOIN sale_offers o ON o.offer_id = ob.offer_id
  JOIN registry_buildings rb ON rb.building_key = ob.building_key
 WHERE ob.muc = 'toa' AND ob.status = 'gan' AND o.offer_status = 'active'
 GROUP BY ob.building_key
;

COMMENT ON VIEW v_toa_l4 IS
  'DN4: toà vi phạm luật L4 (có căn active nguồn khai thấp tầng); chỉ máy thu, không lên cloud';
COMMENT ON VIEW registry_buildings IS
  'VT1 + DN4: toà active ngoài L4 (khoá, UPI, nút vùng hiệu lực, tên toà theo S09 → S08 → S16 → S03); sync-cloud chép thành bảng';
COMMENT ON VIEW registry_building_names IS
  'DN4: mọi tên còn sống của toà trong bản chiếu; sync-cloud chép thành bảng';
COMMENT ON VIEW registry_units IS
  'DN4: căn active + gộp của toà trong bản chiếu, bốn thuộc tính theo luật thắng của route PB6; sync-cloud chép thành bảng';
COMMENT ON VIEW registry_code_hashes IS
  'DN4: mã nguồn sống chỉ ở dạng HMAC-SHA256 (khoá GUC onehub.danh_ba_khoa); không mã chữ rõ; sync-cloud chép thành bảng';
COMMENT ON VIEW registry_building_listing_counts IS
  'DN4: số tin đang rao theo toà (luật PB6), không offer_id; sync-cloud chép thành bảng';
