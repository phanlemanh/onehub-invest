-- 172_doi_khong_gian_upi.sql — PB37 đổi không gian tên mã nhà (data-api-doi-khong-gian-ma-nha).
-- Mã nhà (buildings.upi, universalPropertyId của data-api) đổi tiền tố urn:onehub:upi: → urn:vnre:upi: (Hỏi-1, Mạnh duyệt Cổng
-- Phạm vi 14/12). Phần sau tiền tố giữ nguyên: phiên bản 1, quốc gia, tỉnh, khoá toà — building_key, SubId, mọi mối nối theo
-- building_key không đổi. Thiết kế: docs/superpowers/specs/2026-12-14-data-api-doi-khong-gian-ma-nha-design.md mục «Cách đổi».
-- Số 172 do giám sát cấp 14/12. Một giao dịch tường minh: psql áp từng câu, câu nào lỗi thì cả giao dịch lùi (COMMIT thành ROLLBACK).
-- TIỀN LỆ tắt trigger chỉ-thêm: giới hạn đúng hai tên (buildings_chi_them_dong của 082, field_assertions_guard của 045), cùng giao
-- dịch, bật lại trước COMMIT, khối tự kiểm cuối từ chối nếu trigger chưa bật. Không đụng sale_offer_records_chieu_view_170 (chỉ chiếu
-- khoá view) và ba trigger history_* (không nghe cột field_provenance).
-- Trên DB trống (CI): chỉ đổi ràng buộc, 0 dòng dữ liệu. Chạy lại an toàn: lần hai không còn dòng tiền tố cũ, CHECK dựng lại như cũ.
-- Cloud: không DDL. registry_buildings, offer_registry_link là bảng thay trọn của sync-cloud — lượt sync kế tiếp mang giá trị mới lên.
-- Lùi: _acceptance/data-api-doi-khong-gian-ma-nha/lui/lui.sql (đảo ba UPDATE, dựng lại hai CHECK cũ của 082/088).

BEGIN;

-- 1. Gỡ hai CHECK khuôn cũ (088 buildings_upi_khuon, 082 buildings_upi_khop_khoa).
ALTER TABLE buildings DROP CONSTRAINT IF EXISTS buildings_upi_khuon;
ALTER TABLE buildings DROP CONSTRAINT IF EXISTS buildings_upi_khop_khoa;

-- 2. Tạm tắt đúng hai rào chỉ-thêm (UPDATE cột upi và UPDATE value, kể cả dòng đã rút, đều bị chúng từ chối).
ALTER TABLE buildings DISABLE TRIGGER buildings_chi_them_dong;
ALTER TABLE field_assertions DISABLE TRIGGER field_assertions_guard;

-- 3. Đổi tiền tố tại chỗ. 16 = độ dài tiền tố cũ (15) + 1; chỉ dòng mang tiền tố cũ.
UPDATE buildings
   SET upi = 'urn:vnre:upi:' || substr(upi, 16)
 WHERE upi LIKE 'urn:onehub:upi:%';

UPDATE field_assertions
   SET value = 'urn:vnre:upi:' || substr(value, 16)
 WHERE field = 'universal_property_id'
   AND value LIKE 'urn:onehub:upi:%';

UPDATE sale_offer_records
   SET field_provenance = replace(field_provenance::text, 'urn:onehub:upi:', 'urn:vnre:upi:')::jsonb
 WHERE field_provenance::text LIKE '%urn:onehub:upi:%';

-- 4. Bật lại rào chỉ-thêm.
ALTER TABLE buildings ENABLE TRIGGER buildings_chi_them_dong;
ALTER TABLE field_assertions ENABLE TRIGGER field_assertions_guard;

-- 5. Hai CHECK khuôn mới.
ALTER TABLE buildings ADD CONSTRAINT buildings_upi_khuon
  CHECK (upi ~ '^urn:vnre:upi:1:VN:VN-[0-9A-Z]{2}:bld_[0-9A-HJKMNP-TV-Z]{26}$');
ALTER TABLE buildings ADD CONSTRAINT buildings_upi_khop_khoa
  CHECK (upi = 'urn:vnre:upi:1:VN:' || iso_region || ':' || building_key);

-- 6. Tự kiểm: còn tiền tố cũ ở bốn cột, hay rào chỉ-thêm chưa bật → RAISE, giao dịch lùi trọn.
DO $$
DECLARE
  n bigint;
  tg text;
BEGIN
  SELECT count(*) INTO n FROM buildings WHERE upi LIKE 'urn:onehub:upi:%';
  IF n > 0 THEN RAISE EXCEPTION 'PB37 còn tiền tố cũ: buildings.upi (% dòng)', n; END IF;
  SELECT count(*) INTO n FROM field_assertions WHERE value LIKE 'urn:onehub:upi:%';
  IF n > 0 THEN RAISE EXCEPTION 'PB37 còn tiền tố cũ: field_assertions.value (% dòng)', n; END IF;
  SELECT count(*) INTO n FROM field_assertions WHERE value_key LIKE 'urn:onehub:upi:%';
  IF n > 0 THEN RAISE EXCEPTION 'PB37 còn tiền tố cũ: field_assertions.value_key (% dòng)', n; END IF;
  SELECT count(*) INTO n FROM sale_offer_records WHERE field_provenance::text LIKE '%urn:onehub:upi:%';
  IF n > 0 THEN RAISE EXCEPTION 'PB37 còn tiền tố cũ: sale_offer_records.field_provenance (% dòng)', n; END IF;
  FOR tg IN
    SELECT t.tgname FROM pg_trigger t
     WHERE (t.tgrelid, t.tgname) IN (('buildings'::regclass, 'buildings_chi_them_dong'),
                                     ('field_assertions'::regclass, 'field_assertions_guard'))
       AND t.tgenabled <> 'O'
  LOOP
    RAISE EXCEPTION 'PB37 rào chỉ-thêm tắt sau migration: %', tg;
  END LOOP;
END $$;

COMMIT;
