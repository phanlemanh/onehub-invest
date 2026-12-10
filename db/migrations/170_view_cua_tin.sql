-- 170_view_cua_tin.sql — CG12 huong-view-noi-that: view của tin thành phát biểu và cột lọc `sale_offer_records."view"`.
-- Thiết kế: docs/superpowers/specs/2026-12-02-huong-view-noi-that-design.md · hợp đồng _acceptance/huong-view-noi-that (AC-1).
-- Số 170 do giám sát cấp 08/12, thay 161 (chưa áp, chưa vào main): TS1 (169) đã mở hướng, nội thất, pháp lý trên tin
-- (direction_faces, furnished theo trục furnished_level, documents_available) — CG12 dùng ba cột đó, chỉ thêm view (GS phán 08/12).
-- RESO (ADR-0011): View tra DD 2.1 02/12 (Property, danh sách, lookup mở) — tám mã của trục view (081).
-- Chạy lại an toàn: CHECK trường phát biểu dựng động từ định nghĩa đang có (khuôn 169, không viết tay danh sách); view sale_offers
-- dựng lại từ định nghĩa đang có, cột mới nối cuối. Cột lên cloud qua sync (CLOUD_ALLOW, tệp catch-up docs/ops/) — áp DDL cloud là
-- hồ sơ áp sau Cổng Bằng chứng; trigger, hàm, sổ từ vựng chỉ ở máy thu. Không mang PII.
-- Lùi: _acceptance/huong-view-noi-that/ap-may-thu/170-lui.sql.

DO $do$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('sale_offers')
                    AND attname = 'documents_available' AND NOT attisdropped) THEN
    RAISE EXCEPTION '170: cần áp 169 trước';
  END IF;
END $do$;

-- 1. Trục trường phát biểu = tập đang có + view. Đọc từ định nghĩa đang có (khuôn 169: hai dạng Postgres in lại).
DO $do$
DECLARE
  dn text;
  ds text[];
BEGIN
  SELECT pg_get_constraintdef(c.oid) INTO dn
    FROM pg_constraint c WHERE c.conname = 'field_assertions_field_chk' AND c.conrelid = 'field_assertions'::regclass;
  IF dn ~ '''\{[a-z_,]+\}''::text\[\]' THEN
    ds := string_to_array(substring(dn FROM '''\{([a-z_,]+)\}''::text\[\]'), ',');
  ELSE
    SELECT array_agg(m.t[1] ORDER BY m.i) INTO ds FROM regexp_matches(dn, '''([a-z_]+)''::text', 'g') WITH ORDINALITY AS m(t, i);
  END IF;
  IF ds IS NULL OR NOT ds @> ARRAY['furnished', 'documents_available'] THEN
    RAISE EXCEPTION 'MOC-170: không đọc được danh sách trường của field_assertions_field_chk (cần 169)';
  END IF;
  IF ds @> ARRAY['view'] THEN
    RETURN;   -- đã mở
  END IF;
  ds := ds || ARRAY['view'];
  ALTER TABLE field_assertions DROP CONSTRAINT field_assertions_field_chk;
  EXECUTE format('ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_field_chk CHECK (field IN (%s))',
                 (SELECT string_agg(quote_literal(x), ', ' ORDER BY i) FROM unnest(ds) WITH ORDINALITY AS u(x, i)));
END $do$;

-- 2. Miền của phát biểu view: mã sắp xếp, không trùng, nối dấu phẩy, mỗi phần trong tám mã (khuôn trigger riêng như 113, 169).
CREATE OR REPLACE FUNCTION field_assertions_gia_tri_170()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  phan text[];
BEGIN
  IF NEW.field = 'view' THEN
    phan := string_to_array(NEW.value, ',');
    IF NEW.value !~ '^[a-z_]+(,[a-z_]+)*$'
       OR NOT phan <@ ARRAY['city', 'lake', 'river', 'park_greenbelt', 'garden', 'pool', 'panoramic', 'other']
       OR phan IS DISTINCT FROM ARRAY(SELECT DISTINCT p FROM unnest(phan) AS p ORDER BY p) THEN
      RAISE EXCEPTION 'phát biểu view phải là mã trong tám mã, sắp xếp, không trùng, nối dấu phẩy: «%»', NEW.value;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS field_assertions_gia_tri_170 ON field_assertions;
CREATE TRIGGER field_assertions_gia_tri_170 BEFORE INSERT ON field_assertions
  FOR EACH ROW EXECUTE FUNCTION field_assertions_gia_tri_170();

-- 3. Cột trên tin, NULL được; CHECK theo trục view (vocab --check-db đọc CHECK này).
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS "view" text[];
ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_view_chk;
ALTER TABLE sale_offer_records ADD CONSTRAINT sale_offer_records_view_chk
  CHECK ("view" <@ ARRAY['city', 'lake', 'river', 'park_greenbelt', 'garden', 'pool', 'panoramic', 'other']::text[]);
COMMENT ON COLUMN sale_offer_records."view" IS 'CG12 (170): view của tin (trục view, mảng mã sắp xếp), chiếu từ giá trị thắng của phát biểu view';

-- 4. Chiếu cột từ field_provenance (resolve_offer_fields ghi mọi trường thắng vào đó — không vá thân hàm phân xử). Chỉ giá trị
--    thắng ('v'); giá trị ngoài miền → NULL (không làm hỏng lượt phân xử cả đêm vì một phát biểu cũ).
CREATE OR REPLACE FUNCTION sale_offer_records_chieu_view_170()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v  text := COALESCE(NEW.field_provenance, '{}'::jsonb) -> 'view' ->> 'v';
  ds text[];
BEGIN
  ds := CASE WHEN v ~ '^[a-z_]+(,[a-z_]+)*$' THEN string_to_array(v, ',') END;
  NEW."view" := CASE WHEN ds <@ ARRAY['city', 'lake', 'river', 'park_greenbelt', 'garden', 'pool', 'panoramic', 'other'] THEN ds END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS sale_offer_records_chieu_view_170 ON sale_offer_records;
CREATE TRIGGER sale_offer_records_chieu_view_170 BEFORE INSERT OR UPDATE OF field_provenance ON sale_offer_records
  FOR EACH ROW EXECUTE FUNCTION sale_offer_records_chieu_view_170();

-- 5. View sale_offers: giữ mọi cột và thứ tự đang có, cột mới nối cuối (khuôn 169).
DO $do$
DECLARE
  dinh_nghia text := pg_get_viewdef('sale_offers'::regclass, true);
  moc        constant text := E'\n   FROM sale_offer_records';
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'public' AND table_name = 'sale_offers' AND column_name = 'view') THEN
    RETURN;   -- đã thêm
  END IF;
  IF (length(dinh_nghia) - length(replace(dinh_nghia, moc, ''))) / length(moc) <> 1 THEN
    RAISE EXCEPTION 'MOC-170: view sale_offers không còn đúng một «FROM sale_offer_records», phải sửa tay 170';
  END IF;
  EXECUTE 'CREATE OR REPLACE VIEW sale_offers AS ' || replace(dinh_nghia, moc, E',\n    "view"' || moc);
END $do$;

-- 6. Chiếu một lần cho tin đã có giá trị thắng trước 170 (lần áp hai: cột đã đúng nên không dòng nào khớp).
UPDATE sale_offer_records r SET field_provenance = r.field_provenance
 WHERE r.field_provenance ? 'view' AND r."view" IS NULL;

-- 7. Sổ từ vựng (khớp pipeline/mappings.yaml: trục assertion_field, cột sale_offers.view của trục view).
INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('assertion_field', 'view', 'View', 'View', false, 28)
ON CONFLICT (lookup_name, lookup_value) DO UPDATE SET standard_lookup_value = EXCLUDED.standard_lookup_value,
  label_vi = EXCLUDED.label_vi, is_local = EXCLUDED.is_local, sort_order = EXCLUDED.sort_order;

INSERT INTO ref_field_lookup (table_name, column_name, lookup_name) VALUES
  ('sale_offers', 'view', 'view')
ON CONFLICT (table_name, column_name) DO UPDATE SET lookup_name = EXCLUDED.lookup_name;
