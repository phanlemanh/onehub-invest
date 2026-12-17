-- lui-154.sql — GC2: đường lùi của 154 trên DB máy thu (hồ sơ áp, mục Cách lùi). Chạy một lần, trong một giao dịch.
-- 1) Rút mọi phát biểu sống của ba rule_id dtsr-* (rào chỉ-thêm 045 cấm xoá; rút = retracted_at + lý do).
-- 2) Bỏ trigger, hàm và cột value_low. Bỏ cột làm mất cận dưới của các dòng đã rút — chấp nhận: dòng đã rút không ai đọc.
BEGIN;
UPDATE field_assertions
   SET retracted_at = clock_timestamp(), retract_reason = 'lui-gc2'
 WHERE retracted_at IS NULL
   AND rule_id IN ('dtsr-truc', 'dtsr-toa', 'dtsr-phan-khu');
DROP TRIGGER IF EXISTS field_assertions_dai_154 ON field_assertions;
DROP FUNCTION IF EXISTS field_assertions_dai_154();
ALTER TABLE field_assertions DROP COLUMN IF EXISTS value_low;
DELETE FROM ref_lookup WHERE lookup_name IN ('living_area_source', 'area_source');
COMMIT;
