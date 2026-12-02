-- 154_dien_tich_suy_ra_dai.sql — GC2 dien-tich-suy-ra-toa-truc: phát biểu diện tích suy ra dạng DẢI.
-- Thêm cột `value_low` (RESO `AssertedValueLow`, ADR-0013 §6) cho `field_assertions`: cận dưới của dải; `value` giữ cận trên
-- (`AssertedValue`, khuôn `ListPriceLow` + `ListPrice` của ADR-0013 §8). Chỉ dùng cho `living_area` máy suy bằng luật
-- (`inferred` + `e1_rule`), ví dụ tin S03 thiếu m² nhận dải p10–p90 của tin có số cùng trục/toà/phân khu × số phòng ngủ.
-- Trigger 113 (value là số m² dương ≤ 100.000) giữ nguyên cho `value`. Trigger mới so `value_low ≤ value` theo SỐ.
-- Thiết kế: docs/superpowers/specs/2026-12-02-dien-tich-suy-ra-toa-truc-design.md §1. Số 154 do giám sát cấp (02/12).
-- Lùi: _acceptance/dien-tich-suy-ra-toa-truc/lui/lui-154.sql. Idempotent.

ALTER TABLE field_assertions ADD COLUMN IF NOT EXISTS value_low text;   -- AssertedValueLow

COMMENT ON COLUMN field_assertions.value_low IS
  'GC2 (154): AssertedValueLow — cận dưới của dải; value là cận trên. Chỉ living_area lớp inferred, method e1_rule.';

CREATE OR REPLACE FUNCTION field_assertions_dai_154()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.value_low IS NULL THEN
    RETURN NEW;
  END IF;
  IF NEW.field <> 'living_area' OR NEW.evidence_tier <> 'inferred' OR NEW.method <> 'e1_rule' THEN
    RAISE EXCEPTION 'field_assertions: value_low chỉ cho living_area lớp inferred, method e1_rule (nhận %, %, %)',
      NEW.field, NEW.evidence_tier, NEW.method;
  END IF;
  IF btrim(NEW.value_low) !~ '^[0-9]+(\.[0-9]+)?$' OR btrim(NEW.value_low)::numeric <= 0 THEN
    RAISE EXCEPTION 'field_assertions: value_low phải là số m² dương: «%»', NEW.value_low;
  END IF;
  IF btrim(NEW.value) !~ '^[0-9]+(\.[0-9]+)?$' OR btrim(NEW.value_low)::numeric > btrim(NEW.value)::numeric THEN
    RAISE EXCEPTION 'field_assertions: value_low phải ≤ value (so theo số): «%» > «%»', NEW.value_low, NEW.value;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS field_assertions_dai_154 ON field_assertions;
CREATE TRIGGER field_assertions_dai_154 BEFORE INSERT ON field_assertions
  FOR EACH ROW EXECUTE FUNCTION field_assertions_dai_154();

-- Sổ từ vựng (khớp trục living_area_source của pipeline/mappings.yaml, field DD LivingAreaSource): RESO AreaSource, giá trị dùng
-- ở đây là Estimated.
INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('living_area_source', 'estimated', 'Estimated', 'Ước tính (máy suy)', false, 1)
ON CONFLICT DO NOTHING;
