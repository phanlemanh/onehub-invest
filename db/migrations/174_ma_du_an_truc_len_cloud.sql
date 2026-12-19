-- 174_ma_du_an_truc_len_cloud.sql — DN4 danh bạ lên cloud (danh-ba-len-cloud), sửa sau chấm vòng 1: registry_code_hashes
-- thêm mã nguồn của nút dự án, phân khu và trục, để data-api chặn được chúng (400 SOURCE_CODE_NOT_ACCEPTED) ở ?project=,
-- /v1/projects?q= và /v1/projects/:id. View 173 chỉ có mã của toà và căn (review-findings vòng 1).
-- Thiết kế: docs/superpowers/specs/2026-12-16-danh-ba-len-cloud-design.md · hồ sơ _acceptance/danh-ba-len-cloud/.
--
-- Mã nguồn của nút lưu dạng `du_an/<mã>` (noi-du-an-nguon, noi-du-an-s06, noi-du-an-s08-luat): code_hmac băm phần sau «du_an/»
-- — đúng chuỗi khách sẽ gõ — và unit_code_hmac NULL. building_key NULL cho dòng của nút; dòng của trục mang toà của trục.
-- DISTINCT: hai nguồn cùng ghi một mã cho cùng một vật thể chỉ cho một dòng (khoá cloud là (code_hmac, object_key)).
-- Chỉ CREATE OR REPLACE VIEW, giữ nguyên bốn cột và thứ tự của 173 — áp lại được. Không lên cloud bằng migration này:
-- cloud nhận BẢNG qua sync-cloud (docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql, building_key nullable).

CREATE OR REPLACE VIEW registry_code_hashes AS
WITH k AS (SELECT nullif(current_setting('onehub.danh_ba_khoa', true), '') AS khoa),
     ma AS (
       SELECT a.object_key, a.object_key AS building_key, a.value, true AS co_can
         FROM registry_aliases a
         JOIN registry_buildings rb ON rb.building_key = a.object_key
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
       UNION ALL
       SELECT a.object_key, ru.building_key, a.value, true
         FROM registry_aliases a
         JOIN registry_units ru ON ru.unit_key = a.object_key AND ru.status = 'active'
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
       UNION ALL
       SELECT a.object_key, s.building_key, a.value, true
         FROM registry_aliases a
         JOIN stacks s ON s.stack_key = a.object_key AND s.status = 'active'
         JOIN registry_buildings rb ON rb.building_key = s.building_key
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
       UNION ALL
       SELECT a.object_key, NULL::text, regexp_replace(btrim(a.value), '^du_an/', '', 'i'), false
         FROM registry_aliases a
         JOIN asset_nodes n ON a.object_key = 'node:' || n.id
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
          AND n.node_type IN ('project', 'subzone')
          AND btrim(regexp_replace(btrim(a.value), '^du_an/', '', 'i')) <> '')
SELECT DISTINCT
       encode(hmac(upper(btrim(ma.value)), k.khoa, 'sha256'), 'hex') AS code_hmac,
       CASE WHEN ma.co_can AND btrim(split_part(ma.value, '/', 2)) <> ''
            THEN encode(hmac(upper(btrim(split_part(ma.value, '/', 2))), k.khoa, 'sha256'), 'hex') END AS unit_code_hmac,
       ma.object_key, ma.building_key
  FROM ma CROSS JOIN k
;
