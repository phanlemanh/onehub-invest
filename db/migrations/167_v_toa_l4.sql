-- 167_v_toa_l4.sql — DN4 danh-ba-len-cloud: một định nghĩa duy nhất cho toà vi phạm luật L4 (toà chứa nhà riêng).
-- Nguồn: _acceptance/danh-ba-len-cloud/design.md §2, §4.1; luật L4 ở docs/architecture/mo-hinh-danh-ba-du-an.md §3.2;
-- đếm B9 ở docs/research/audit-cap-du-an-phan-khu-0212.md (25 toà, 15.187 căn ngày 02/12).
-- Toà L4 = toà active có ít nhất một căn active mà v_unit_thuoc_tinh.property_sub_type = 'house' (định nghĩa rộng, Hỏi-6 của
-- DN4: toà có cả căn hộ lẫn nhà riêng cũng là L4). Bộ lọc của pipeline/sync-cloud.mjs và lệnh đếm của DN4 đọc view này; khi DA12
-- tách khu thấp tầng thành mỗi nhà một toà thì view rỗng và bộ lọc thành rỗng tự nhiên.
-- KHÔNG sync cloud: view chỉ ở máy thu (đọc field_assertions qua v_unit_thuoc_tinh). Số 167 do giám sát cấp 05/12. Chạy lại an toàn.
--
-- Lùi 167: DROP VIEW IF EXISTS v_toa_l4; (gỡ trước các bộ lọc đọc nó trong pipeline/sync-cloud.mjs).

DO $$
BEGIN
  IF to_regclass('public.v_unit_thuoc_tinh') IS NULL THEN
    RAISE EXCEPTION '167: cần áp 113 trước (v_unit_thuoc_tinh)';
  END IF;
  IF to_regclass('public.buildings') IS NULL OR to_regclass('public.units') IS NULL THEN
    RAISE EXCEPTION '167: cần áp 082 trước (buildings, units)';
  END IF;
END $$;

CREATE OR REPLACE VIEW v_toa_l4 AS
SELECT b.building_key
  FROM buildings b
 WHERE b.status = 'active'
   AND EXISTS (
         SELECT 1
           FROM units u
           JOIN v_unit_thuoc_tinh t ON t.unit_key = u.unit_key
          WHERE u.building_key = b.building_key
            AND u.status = 'active'
            AND t.property_sub_type = 'house');

COMMENT ON VIEW v_toa_l4 IS
  'DN4: toà active có ít nhất một căn active loại house (luật L4, định nghĩa rộng). Chỉ máy thu; bộ lọc sync-cloud đọc view này.';
