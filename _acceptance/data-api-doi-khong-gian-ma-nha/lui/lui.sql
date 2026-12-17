-- lui.sql — lùi PB37 đổi không gian tên mã nhà (data-api-doi-khong-gian-ma-nha): đảo đúng migration
-- db/migrations/172_doi_khong_gian_upi.sql, đưa mã nhà từ urn:vnre:upi: về urn:onehub:upi: và dựng lại hai CHECK cũ.
-- Chỉ dùng SAU KHI đã áp 172. Trên DB chưa áp 172 tệp này không đổi dòng nào nhưng vẫn dựng lại hai CHECK cũ.
-- Lùi 088 sau PB37: chạy tệp này TRƯỚC, rồi mới tới _acceptance/nap-s16-vao-danh-ba/lui/lui-088.sql (tệp ấy dựng khuôn cũ,
-- không chạy được khi toà còn mang tiền tố mới).
-- Sau lùi, bộ đúc trên main (pipeline/lib/danh-ba-vat-the.mjs, KHONG_GIAN_UPI) vẫn đúc tiền tố mới — CHECK cũ sẽ từ chối toà
-- mới: lùi máy thu phải đi cùng revert mã PB37 trên main trước lượt dựng toà kế (xem ap-may-thu.md mục 4).
-- Đối chiếu từng câu đổi dữ liệu của 172 (độ dài tiền tố mới 'urn:vnre:upi:' = 13, nên substr(x, 14)):
--   172 buildings.upi               'urn:vnre:upi:' || substr(upi, 16)       ↔ lùi 'urn:onehub:upi:' || substr(upi, 14)
--   172 field_assertions.value      (field universal_property_id) cùng khuôn ↔ lùi cùng khuôn, cùng điều kiện field
--   172 sale_offer_records          replace(onehub → vnre) trên ::text       ↔ lùi replace(vnre → onehub)
--   field_assertions.value_key là cột GENERATED, tự sinh lại.
-- Một giao dịch tường minh; áp bằng psql -v ON_ERROR_STOP=1: câu nào lỗi thì cả lượt lùi (COMMIT thành ROLLBACK).
-- Cloud: không DDL; lượt sync-cloud kế tiếp mang giá trị cũ lên lại hai bảng FILL registry_buildings, offer_registry_link.

BEGIN;

-- 1. Gỡ hai CHECK khuôn mới của 172.
ALTER TABLE buildings DROP CONSTRAINT IF EXISTS buildings_upi_khuon;
ALTER TABLE buildings DROP CONSTRAINT IF EXISTS buildings_upi_khop_khoa;

-- 2. Tạm tắt đúng hai rào chỉ-thêm như 172.
ALTER TABLE buildings DISABLE TRIGGER buildings_chi_them_dong;
ALTER TABLE field_assertions DISABLE TRIGGER field_assertions_guard;

-- 3. Đảo ba UPDATE của 172. 14 = độ dài tiền tố mới (13) + 1; chỉ dòng mang tiền tố mới.
UPDATE buildings
   SET upi = 'urn:onehub:upi:' || substr(upi, 14)
 WHERE upi LIKE 'urn:vnre:upi:%';

UPDATE field_assertions
   SET value = 'urn:onehub:upi:' || substr(value, 14)
 WHERE field = 'universal_property_id'
   AND value LIKE 'urn:vnre:upi:%';

UPDATE sale_offer_records
   SET field_provenance = replace(field_provenance::text, 'urn:vnre:upi:', 'urn:onehub:upi:')::jsonb
 WHERE field_provenance::text LIKE '%urn:vnre:upi:%';

-- 4. Bật lại rào chỉ-thêm.
ALTER TABLE buildings ENABLE TRIGGER buildings_chi_them_dong;
ALTER TABLE field_assertions ENABLE TRIGGER field_assertions_guard;

-- 5. Hai CHECK cũ, chép nguyên chữ: buildings_upi_khuon của 088_iso_tinh.sql, buildings_upi_khop_khoa của 082_danh_ba_vat_the.sql.
ALTER TABLE buildings ADD CONSTRAINT buildings_upi_khuon
  CHECK (upi ~ '^urn:onehub:upi:1:VN:VN-[0-9A-Z]{2}:bld_[0-9A-HJKMNP-TV-Z]{26}$');
ALTER TABLE buildings ADD CONSTRAINT buildings_upi_khop_khoa CHECK (upi = 'urn:onehub:upi:1:VN:' || iso_region || ':' || building_key);

-- 6. Tự kiểm: còn tiền tố mới ở bốn cột, hay rào chỉ-thêm chưa bật → RAISE, giao dịch lùi trọn.
DO $$
DECLARE
  n bigint;
  tg text;
BEGIN
  SELECT count(*) INTO n FROM buildings WHERE upi LIKE 'urn:vnre:upi:%';
  IF n > 0 THEN RAISE EXCEPTION 'PB37 lùi còn tiền tố mới: buildings.upi (% dòng)', n; END IF;
  SELECT count(*) INTO n FROM field_assertions WHERE value LIKE 'urn:vnre:upi:%';
  IF n > 0 THEN RAISE EXCEPTION 'PB37 lùi còn tiền tố mới: field_assertions.value (% dòng)', n; END IF;
  SELECT count(*) INTO n FROM field_assertions WHERE value_key LIKE 'urn:vnre:upi:%';
  IF n > 0 THEN RAISE EXCEPTION 'PB37 lùi còn tiền tố mới: field_assertions.value_key (% dòng)', n; END IF;
  SELECT count(*) INTO n FROM sale_offer_records WHERE field_provenance::text LIKE '%urn:vnre:upi:%';
  IF n > 0 THEN RAISE EXCEPTION 'PB37 lùi còn tiền tố mới: sale_offer_records.field_provenance (% dòng)', n; END IF;
  FOR tg IN
    SELECT t.tgname FROM pg_trigger t
     WHERE (t.tgrelid, t.tgname) IN (('buildings'::regclass, 'buildings_chi_them_dong'),
                                     ('field_assertions'::regclass, 'field_assertions_guard'))
       AND t.tgenabled <> 'O'
  LOOP
    RAISE EXCEPTION 'PB37 rào chỉ-thêm tắt sau lùi: %', tg;
  END LOOP;
END $$;

COMMIT;
