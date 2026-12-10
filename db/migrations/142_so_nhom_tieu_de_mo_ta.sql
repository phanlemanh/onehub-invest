-- 142_so_nhom_tieu_de_mo_ta.sql — ON19 `so-nhom-tieu-de-mo-ta`: tiêu đề chuẩn hoá, mô tả đặc trưng và lịch sử sửa của
-- từng đơn vị trong sổ collection_units (PL12, 048); khoá tên gốc original_name sau khi đã có giá trị.
-- Nguồn: design doc docs/superpowers/specs/2026-11-30-so-nhom-tieu-de-mo-ta-design.md · kế hoạch
-- docs/superpowers/plans/2026-11-30-so-nhom-tieu-de-mo-ta.md · hồ sơ _acceptance/so-nhom-tieu-de-mo-ta (Mạnh duyệt 30/11).
-- Số 142 do GS giữ chỗ (sổ SO-MIGRATION). Tiêu đề, mô tả là cấu hình vận hành của đơn vị thu, không phải field tin/căn —
-- ngoài RESO (như 048).
--
-- CHỈ máy thu, KHÔNG Supabase, KHÔNG sync cloud: sổ không có trong CLOUD_ALLOW của pipeline/sync-cloud.mjs; đưa tiêu đề,
-- mô tả lên cloud là lời riêng (ON20/TV11). Không đổi view source_groups, cột name, cột note.
-- Áp lại được: ADD COLUMN IF NOT EXISTS, CREATE TABLE IF NOT EXISTS, CREATE OR REPLACE FUNCTION, DROP … IF EXISTS rồi tạo
-- lại ràng buộc và trigger. Thiếu bảng collection_units thì bỏ qua (như 048).
-- Tên không mang tiền tố lược đồ: phép đo chạy tệp này trên lược đồ tạm (search_path) mà không chạm bảng thật.
--
-- Khối lùi (hồ sơ ap-may-thu.md mục «Cách lùi»; itest đọc khối này bằng lui142 và chạy nó): bỏ tiền tố «-- » của từng dòng
-- giữa hai dấu. Lùi khi đã có tiêu đề thì MẤT tiêu đề, mô tả và lịch sử — bản sao lưu trước khi áp là bản giữ.
-- <<<LUI-142
-- BEGIN;
-- DROP TRIGGER IF EXISTS collection_unit_meta_history_chi_them ON collection_unit_meta_history;
-- DROP TRIGGER IF EXISTS collection_unit_meta_history_khong_truncate ON collection_unit_meta_history;
-- DROP TABLE IF EXISTS collection_unit_meta_history;
-- DROP FUNCTION IF EXISTS collection_unit_meta_history_chi_them();
-- DROP TRIGGER IF EXISTS collection_units_khoa_ten_goc ON collection_units;
-- DROP FUNCTION IF EXISTS collection_units_khoa_ten_goc();
-- ALTER TABLE IF EXISTS collection_units DROP CONSTRAINT IF EXISTS collection_units_title_chk;
-- ALTER TABLE IF EXISTS collection_units DROP CONSTRAINT IF EXISTS collection_units_description_chk;
-- ALTER TABLE IF EXISTS collection_units DROP COLUMN IF EXISTS title;
-- ALTER TABLE IF EXISTS collection_units DROP COLUMN IF EXISTS description;
-- ALTER TABLE IF EXISTS collection_units DROP COLUMN IF EXISTS meta_version;
-- COMMIT;
-- LUI-142>>>

BEGIN;

DO $khoi$
BEGIN
  IF to_regclass('collection_units') IS NULL THEN
    RAISE NOTICE '142: không có bảng collection_units — bỏ qua';
    RETURN;
  END IF;

  -- ---- 1. Ba cột mới trên đúng sổ (không dựng sổ thứ hai) ----
  -- Dòng cũ: title/description NULL, meta_version 0. Bên ghi (app/src/lib/so-nhom-tieu-de.ts) cắt khoảng trắng bằng JS trước
  -- khi ghi — btrim của Postgres chỉ cắt dấu cách ASCII, không cắt NBSP hay U+3000.
  ALTER TABLE collection_units ADD COLUMN IF NOT EXISTS title text;
  ALTER TABLE collection_units ADD COLUMN IF NOT EXISTS description text;
  ALTER TABLE collection_units ADD COLUMN IF NOT EXISTS meta_version integer NOT NULL DEFAULT 0;

  ALTER TABLE collection_units DROP CONSTRAINT IF EXISTS collection_units_title_chk;
  ALTER TABLE collection_units ADD CONSTRAINT collection_units_title_chk
    CHECK (title IS NULL OR (title = btrim(title) AND char_length(title) BETWEEN 1 AND 120));
  ALTER TABLE collection_units DROP CONSTRAINT IF EXISTS collection_units_description_chk;
  ALTER TABLE collection_units ADD CONSTRAINT collection_units_description_chk
    CHECK (description IS NULL OR (description = btrim(description) AND char_length(description) BETWEEN 1 AND 2000));

  -- ---- 2. Lịch sử sửa tiêu đề, mô tả: mỗi lần sửa một dòng, before/after mang {title, description} ----
  -- Không khoá ngoại sang collection_units: đơn vị bị xoá (SN-AC-3 xoá qua view) vẫn giữ được lịch sử, và xoá đơn vị không
  -- bị lịch sử chặn.
  CREATE TABLE IF NOT EXISTS collection_unit_meta_history (
    id        bigserial PRIMARY KEY,
    unit_code text        NOT NULL,
    version   int         NOT NULL,
    actor     text        NOT NULL,
    at        timestamptz NOT NULL DEFAULT now(),
    before    jsonb       NOT NULL,
    after     jsonb       NOT NULL,
    UNIQUE (unit_code, version)
  );

  -- Chỉ thêm (khuôn 079 party_contacts): UPDATE, DELETE từng dòng và TRUNCATE cả bảng đều bị từ chối, thông điệp nêu tên
  -- trigger (TG_NAME) để bên đọc lỗi biết rào nào chặn. Mã lỗi mặc định P0001, không phải 23514: bên ghi đọc 23514 là
  -- CHECK của tiêu đề, mô tả (400).
  CREATE OR REPLACE FUNCTION collection_unit_meta_history_chi_them() RETURNS trigger LANGUAGE plpgsql AS $fn$
  BEGIN
    RAISE EXCEPTION '%: collection_unit_meta_history chỉ thêm — % bị từ chối', TG_NAME, TG_OP;
  END
  $fn$;

  DROP TRIGGER IF EXISTS collection_unit_meta_history_chi_them ON collection_unit_meta_history;
  CREATE TRIGGER collection_unit_meta_history_chi_them
    BEFORE UPDATE OR DELETE ON collection_unit_meta_history
    FOR EACH ROW EXECUTE FUNCTION collection_unit_meta_history_chi_them();
  DROP TRIGGER IF EXISTS collection_unit_meta_history_khong_truncate ON collection_unit_meta_history;
  CREATE TRIGGER collection_unit_meta_history_khong_truncate
    BEFORE TRUNCATE ON collection_unit_meta_history
    FOR EACH STATEMENT EXECUTE FUNCTION collection_unit_meta_history_chi_them();

  -- ---- 3. Khoá tên gốc: original_name đã có giá trị thì không đổi được (kể cả thành NULL) ----
  -- Dòng còn NULL vẫn được đặt giá trị: phần lấp của 048 (`SET original_name = name WHERE original_name IS NULL`) chạy lại được.
  CREATE OR REPLACE FUNCTION collection_units_khoa_ten_goc() RETURNS trigger LANGUAGE plpgsql AS $fn$
  BEGIN
    IF OLD.original_name IS NOT NULL AND NEW.original_name IS DISTINCT FROM OLD.original_name THEN
      RAISE EXCEPTION 'collection_units_khoa_ten_goc: không sửa original_name của %', OLD.unit_code;
    END IF;
    RETURN NEW;
  END
  $fn$;

  DROP TRIGGER IF EXISTS collection_units_khoa_ten_goc ON collection_units;
  CREATE TRIGGER collection_units_khoa_ten_goc
    BEFORE UPDATE OF original_name ON collection_units
    FOR EACH ROW EXECUTE FUNCTION collection_units_khoa_ten_goc();
END
$khoi$;

COMMIT;
