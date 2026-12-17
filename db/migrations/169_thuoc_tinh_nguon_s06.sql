-- 169_thuoc_tinh_nguon_s06.sql — TS1 `thuoc-tinh-nguon-s06`: tầng, hướng, nội thất, pháp lý của tin S06 đi qua phát biểu lên
-- sale_offer_records. Thiết kế: docs/superpowers/specs/2026-12-05-thuoc-tinh-nguon-s06-design.md · hồ sơ _acceptance/thuoc-tinh-nguon-s06/.
-- Số 169 do giám sát cấp 05/12. RESO (tra DD 2.1 05/12): Furnished, DocumentsAvailable là field Property; giá trị là hai trục local
-- furnished_level (năm chữ nguồn, Hỏi-3 «giữ năm mã») và documents_available (chín chữ nguồn, Hỏi-4) khai ở pipeline/mappings.yaml.
-- direction_faces dùng trục local GN1 sẵn có (113). floor_raw là cột sẵn có (095), bên ghi mới ở pipeline/lib/dac-trung-s06.mjs.
-- Chỉ DB local. Chạy lại an toàn: CHECK dựng động từ định nghĩa đang có; vá hàm phân xử theo mốc `floor_raw_095` (095), đánh dấu
-- `thuoc_tinh_169`; view dựng lại từ định nghĩa đang có, ba cột nối cuối.
-- Lùi: dựng lại view sale_offers bỏ ba cột cuối; vá ngược resolve_offer_fields (bỏ ba dòng mang thuoc_tinh_169 và ba cột ở SET và
--   hai bộ so); DROP TRIGGER field_assertions_gia_tri_169 ON field_assertions; DROP FUNCTION field_assertions_gia_tri_169();
--   ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS direction_faces, DROP COLUMN IF EXISTS furnished,
--   DROP COLUMN IF EXISTS documents_available; rút phát biểu hai trường rồi dựng lại CHECK bỏ furnished, documents_available.

-- 1. Trục trường phát biểu = tập đang có + furnished, documents_available. Đọc từ định nghĩa đang có (nhánh khác có thể đã mở thêm
-- trường trước khi 169 chạy), không chép lại danh sách của 131.
DO $do$
DECLARE
  dn text;
  ds text[];
BEGIN
  SELECT pg_get_constraintdef(c.oid) INTO dn
    FROM pg_constraint c WHERE c.conname = 'field_assertions_field_chk' AND c.conrelid = 'field_assertions'::regclass;
  -- Hai dạng Postgres in lại: ARRAY['a'::text, …] (CHECK viết tay của 095–131) hay '{a,b,…}'::text[] (CHECK dựng ở đây).
  IF dn ~ '''\{[a-z_,]+\}''::text\[\]' THEN
    ds := string_to_array(substring(dn FROM '''\{([a-z_,]+)\}''::text\[\]'), ',');
  ELSE
    SELECT array_agg(m.t[1] ORDER BY m.i) INTO ds FROM regexp_matches(dn, '''([a-z_]+)''::text', 'g') WITH ORDINALITY AS m(t, i);
  END IF;
  IF ds IS NULL OR NOT ds @> ARRAY['floor_raw', 'direction_faces'] THEN
    RAISE EXCEPTION 'MOC-169: không đọc được danh sách trường của field_assertions_field_chk';
  END IF;
  IF ds @> ARRAY['furnished', 'documents_available'] THEN
    RETURN;   -- đã mở
  END IF;
  ds := ds || ARRAY(SELECT x FROM unnest(ARRAY['furnished', 'documents_available']) AS x WHERE x <> ALL (ds));
  ALTER TABLE field_assertions DROP CONSTRAINT field_assertions_field_chk;
  -- Viết dạng IN (…) để Postgres in lại ARRAY['a'::text, …] như CHECK cũ (bộ soát `vocab --check-db` đọc dạng đó).
  EXECUTE format('ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_field_chk CHECK (field IN (%s))',
                 (SELECT string_agg(quote_literal(x), ', ' ORDER BY i) FROM unnest(ds) WITH ORDINALITY AS u(x, i)));
END $do$;

-- 2. Miền hai trường mới, ở MỌI phương pháp: đúng năm mã nội thất, chín mã pháp lý của bảng «Giá trị viết trước».
CREATE OR REPLACE FUNCTION field_assertions_gia_tri_169()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.field = 'furnished' AND NEW.value NOT IN
       ('noi_that_cao_cap', 'noi_that_day_du', 'hoan_thien_co_ban', 'ban_giao_tho', 'nha_trong') THEN
    RAISE EXCEPTION 'phát biểu furnished ngoài năm mã nội thất: «%»', NEW.value;
  END IF;
  IF NEW.field = 'documents_available' AND NEW.value NOT IN
       ('da_co_so', 'dang_cho_so', 'so_hong_rieng', 'hop_dong_dat_coc', 'hop_dong_mua_ban', 'khong_co_so', 'so_chung_vi_bang',
        'giay_to_viet_tay', 'giay_to_khac') THEN
    RAISE EXCEPTION 'phát biểu documents_available ngoài chín mã pháp lý: «%»', NEW.value;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS field_assertions_gia_tri_169 ON field_assertions;
CREATE TRIGGER field_assertions_gia_tri_169 BEFORE INSERT ON field_assertions
  FOR EACH ROW EXECUTE FUNCTION field_assertions_gia_tri_169();

-- 3. Ba cột trên bảng gốc của tin.
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS direction_faces text;
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS furnished text;
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS documents_available text;
COMMENT ON COLUMN sale_offer_records.direction_faces IS 'TS1 (169): hướng của tin theo tin đăng (trục direction_faces; căn hộ = hướng ban công), từ phát biểu đã phân xử';
COMMENT ON COLUMN sale_offer_records.furnished IS 'TS1 (169): nội thất theo tin đăng (trục furnished_level, năm mã), từ phát biểu đã phân xử';
COMMENT ON COLUMN sale_offer_records.documents_available IS 'TS1 (169): pháp lý theo tin đăng (trục documents_available, chín mã), từ phát biểu đã phân xử';

-- 4. Bộ phân xử dựng thêm ba cột. Vá thân hàm đang có theo khuôn 095 (không chép cả hàm), mốc là bốn chỗ floor_raw của 095.
DO $do$
DECLARE
  ham       regprocedure := to_regprocedure('resolve_offer_fields(text[])');
  moc_kq    constant text := $m$max(w.v) FILTER (WHERE w.field = 'floor_raw') AS floor_raw, /* floor_raw_095 */$m$;
  moi_kq    constant text := moc_kq || $m$
           max(w.v) FILTER (WHERE w.field = 'direction_faces') AS direction_faces, /* thuoc_tinh_169 */
           max(w.v) FILTER (WHERE w.field = 'furnished') AS furnished,
           max(w.v) FILTER (WHERE w.field = 'documents_available') AS documents_available,$m$;
  moc_set   constant text := $m$longitude = k.longitude, floor_raw = k.floor_raw$m$;
  moi_set   constant text := moc_set || $m$, direction_faces = k.direction_faces, furnished = k.furnished, documents_available = k.documents_available$m$;
  moc_r     constant text := $m$r.latitude, r.longitude, r.floor_raw)$m$;
  moi_r     constant text := $m$r.latitude, r.longitude, r.floor_raw, r.direction_faces, r.furnished, r.documents_available)$m$;
  moc_k     constant text := $m$k.latitude, k.longitude, k.floor_raw)$m$;
  moi_k     constant text := $m$k.latitude, k.longitude, k.floor_raw, k.direction_faces, k.furnished, k.documents_available)$m$;
  dinh_nghia text;
BEGIN
  IF ham IS NULL THEN
    RAISE EXCEPTION 'MOC-169: không có hàm resolve_offer_fields(text[])';
  END IF;
  dinh_nghia := pg_get_functiondef(ham);
  IF position('thuoc_tinh_169' IN dinh_nghia) > 0 THEN
    RETURN;   -- đã vá
  END IF;
  IF position(moc_kq IN dinh_nghia) = 0 OR position(moc_set IN dinh_nghia) = 0
     OR position(moc_r IN dinh_nghia) = 0 OR position(moc_k IN dinh_nghia) = 0 THEN
    RAISE EXCEPTION 'MOC-169: định nghĩa resolve_offer_fields không còn đủ bốn mốc floor_raw của 095, phải sửa tay 169';
  END IF;
  dinh_nghia := replace(replace(replace(replace(dinh_nghia, moc_kq, moi_kq), moc_set, moi_set), moc_r, moi_r), moc_k, moi_k);
  EXECUTE dinh_nghia;
END $do$;

-- 5. View sale_offers: giữ mọi cột và thứ tự đang có, ba cột mới nối cuối (CREATE OR REPLACE VIEW chỉ cho thêm cột ở cuối).
DO $do$
DECLARE
  dinh_nghia text := pg_get_viewdef('sale_offers'::regclass, true);
  moc        constant text := E'\n   FROM sale_offer_records';
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'public' AND table_name = 'sale_offers' AND column_name = 'documents_available') THEN
    RETURN;   -- đã thêm
  END IF;
  IF (length(dinh_nghia) - length(replace(dinh_nghia, moc, ''))) / length(moc) <> 1 THEN
    RAISE EXCEPTION 'MOC-169: view sale_offers không còn đúng một «FROM sale_offer_records», phải sửa tay 169';
  END IF;
  EXECUTE 'CREATE OR REPLACE VIEW sale_offers AS ' ||
          replace(dinh_nghia, moc, E',\n    direction_faces,\n    furnished,\n    documents_available' || moc);
END $do$;

-- 6. Sổ từ vựng (node pipeline/vocab.mjs --emit-seed, các dòng của hai trường và hai trục mới).
INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('assertion_field', 'furnished', 'Furnished', 'Nội thất', false, 26),
  ('assertion_field', 'documents_available', 'DocumentsAvailable', 'Pháp lý', false, 27),
  ('furnished_level', 'noi_that_cao_cap', NULL, 'Nội thất cao cấp', true, 1),
  ('furnished_level', 'noi_that_day_du', NULL, 'Nội thất đầy đủ', true, 2),
  ('furnished_level', 'hoan_thien_co_ban', NULL, 'Hoàn thiện cơ bản', true, 3),
  ('furnished_level', 'ban_giao_tho', NULL, 'Bàn giao thô', true, 4),
  ('furnished_level', 'nha_trong', NULL, 'Nhà trống', true, 5),
  ('documents_available', 'da_co_so', NULL, 'Đã có sổ', true, 1),
  ('documents_available', 'dang_cho_so', NULL, 'Đang chờ sổ', true, 2),
  ('documents_available', 'so_hong_rieng', NULL, 'Sổ hồng riêng', true, 3),
  ('documents_available', 'hop_dong_dat_coc', NULL, 'Hợp đồng đặt cọc', true, 4),
  ('documents_available', 'hop_dong_mua_ban', NULL, 'Hợp đồng mua bán', true, 5),
  ('documents_available', 'khong_co_so', NULL, 'Không có sổ', true, 6),
  ('documents_available', 'so_chung_vi_bang', NULL, 'Sổ chung / công chứng vi bằng', true, 7),
  ('documents_available', 'giay_to_viet_tay', NULL, 'Giấy tờ viết tay', true, 8),
  ('documents_available', 'giay_to_khac', NULL, 'Giấy tờ khác', true, 9)
ON CONFLICT (lookup_name, lookup_value) DO UPDATE SET standard_lookup_value = EXCLUDED.standard_lookup_value,
  label_vi = EXCLUDED.label_vi, is_local = EXCLUDED.is_local, sort_order = EXCLUDED.sort_order;
