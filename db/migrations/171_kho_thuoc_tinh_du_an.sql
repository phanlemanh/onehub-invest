-- 171_kho_thuoc_tinh_du_an.sql — DA15 kho-thuoc-tinh-du-an: dự án và phân khu có chỗ ghi thuộc tính kèm nguồn.
-- Thiết kế: docs/superpowers/specs/2026-12-04-kho-thuoc-tinh-du-an-design.md §3–§6 · ADR-0011 · ADR-0016 §3, §11.
-- RESO: 19 field có trong DD 2.1 (resource Building), 8 extension; Subdivision, Complex là resource local (DD 2.1 không có).
-- KHÔNG sync cloud: field_assertions và hai view chỉ ở DB local; dòng Ecopark của asset_nodes đi cloud ở lượt sync thường kế tiếp.
-- Số 171 do giám sát cấp 08/12 (bản đầu mang số 162, chưa áp ở đâu; làm lại trên nền 169 vì cùng trường documents_available với
-- TS1). Chạy sau 169: documents_available là MỘT trường (nhãn «Pháp lý» của 169); ở tin giá trị theo trục documents_available của
-- 169, ở dự án, phân khu, toà theo trục project_documents. Chạy lại an toàn. Lùi: _acceptance/kho-thuoc-tinh-du-an/ap-may-thu/lui-171.sql.
-- Tên đối tượng trong DB giữ hậu tố 162 của bản đầu (field_assertions_node_162, asset_nodes_meta_162).

-- 1. Chốt tiền đề: thân ba hàm sắp thay phải là bản của 131, 113, 169 (hay của chính 171).
DO $$
DECLARE
  than text;
BEGIN
  IF to_regclass('public.offer_unit') IS NULL OR to_regclass('public.v_toa_nut_vung') IS NULL THEN
    RAISE EXCEPTION '171: cần áp 111 và 131 trước';
  END IF;
  SELECT prosrc INTO than FROM pg_proc WHERE proname = 'field_assertions_vat_the_082';
  IF than IS NULL OR position('universal_property_sub_id' IN than) = 0 THEN
    RAISE EXCEPTION '171: thân field_assertions_vat_the_082 không phải bản 131';
  END IF;
  SELECT prosrc INTO than FROM pg_proc WHERE proname = 'field_assertions_gia_tri_113';
  IF than IS NULL OR position('direction_faces' IN than) = 0 THEN
    RAISE EXCEPTION '171: thân field_assertions_gia_tri_113 không phải bản 113';
  END IF;
  SELECT prosrc INTO than FROM pg_proc WHERE proname = 'field_assertions_gia_tri_169';
  IF than IS NULL OR position('giay_to_viet_tay' IN than) = 0 THEN
    RAISE EXCEPTION '171: cần áp 169 trước (thân field_assertions_gia_tri_169 không phải bản 169 hay 171)';
  END IF;
END $$;

-- 2. Ba CHECK: thêm hai resource, khoá node:<id>, 20 trường mới (sổ: pipeline/mappings.yaml trục assertion_field).
ALTER TABLE field_assertions DROP CONSTRAINT IF EXISTS field_assertions_resource_chk;
ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_resource_chk
  CHECK (resource_name IN ('Property', 'Building', 'Stack', 'Unit', 'Subdivision', 'Complex'));
ALTER TABLE field_assertions DROP CONSTRAINT IF EXISTS field_assertions_subject_chk;
ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_subject_chk
  CHECK (subject_key ~ '^[A-Z][A-Z0-9]{1,5}:.+$' OR subject_key ~ '^(bld|stk|unt)_[0-9A-HJKMNP-TV-Z]{26}$'
         OR subject_key ~ '^node:[1-9][0-9]{0,17}$');
-- Trường: tập đang có (sau 169) + 20 trường mới; đọc từ định nghĩa đang có như 169, không chép danh sách.
DO $do$
DECLARE
  dn text;
  ds text[];
  moi constant text[] := ARRAY['unparsed_address', 'number_of_units_total', 'number_of_buildings_total', 'development_status',
    'documents_available', 'building_id', 'short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn',
    'parcel_number', 'zoning', 'common_interest', 'association_name', 'project_scale', 'sales_status', 'handover_date',
    'construction_start_date', 'land_use_term', 'land_use_expiration_date', 'delivery_standard', 'building_coverage_ratio'];
BEGIN
  SELECT pg_get_constraintdef(c.oid) INTO dn
    FROM pg_constraint c WHERE c.conname = 'field_assertions_field_chk' AND c.conrelid = 'field_assertions'::regclass;
  -- Hai dạng Postgres in lại: ARRAY['a'::text, …] (CHECK viết tay của 095–131) hay '{a,b,…}'::text[] (CHECK dựng ở đây).
  IF dn ~ '''\{[a-z_,]+\}''::text\[\]' THEN
    ds := string_to_array(substring(dn FROM '''\{([a-z_,]+)\}''::text\[\]'), ',');
  ELSE
    SELECT array_agg(m.t[1] ORDER BY m.i) INTO ds FROM regexp_matches(dn, '''([a-z_]+)''::text', 'g') WITH ORDINALITY AS m(t, i);
  END IF;
  IF ds IS NULL OR NOT ds @> ARRAY['floor_raw', 'furnished', 'documents_available'] THEN
    RAISE EXCEPTION '171: không đọc được danh sách trường của field_assertions_field_chk (cần áp 169 trước)';
  END IF;
  IF ds @> moi THEN
    RETURN;   -- đã mở
  END IF;
  ds := ds || ARRAY(SELECT x FROM unnest(moi) AS x WHERE x <> ALL (ds));
  ALTER TABLE field_assertions DROP CONSTRAINT field_assertions_field_chk;
  -- Viết dạng IN (…) để Postgres in lại ARRAY['a'::text, …] như CHECK cũ (bộ soát `vocab --check-db` đọc dạng đó).
  EXECUTE format('ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_field_chk CHECK (field IN (%s))',
                 (SELECT string_agg(quote_literal(x), ', ' ORDER BY i) FROM unnest(ds) WITH ORDINALITY AS u(x, i)));
END $do$;

-- 3. Thay thân hàm trigger 082 tại chỗ: giữ luật 131, thêm luật nút và nơi ghi của bảng §3.
CREATE OR REPLACE FUNCTION field_assertions_vat_the_082()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  loai text;
  nghi boolean;
BEGIN
  IF (NEW.resource_name = 'Property') <> (NEW.subject_key ~ '^[A-Z][A-Z0-9]{1,5}:')
     OR (NEW.resource_name = 'Building' AND NEW.subject_key !~ '^bld_')
     OR (NEW.resource_name = 'Stack' AND NEW.subject_key !~ '^stk_')
     OR (NEW.resource_name = 'Unit' AND NEW.subject_key !~ '^unt_')
     OR (NEW.resource_name IN ('Subdivision', 'Complex')) <> (NEW.subject_key ~ '^node:') THEN
    RAISE EXCEPTION 'field_assertions: resource không khớp khoá (% / %)', NEW.resource_name, NEW.subject_key;
  END IF;
  -- dự án, phân khu (171): khoá node:<id> của nút có thật, đúng loại, chưa nghỉ
  IF NEW.resource_name IN ('Subdivision', 'Complex') THEN
    IF NEW.subject_key !~ '^node:[1-9][0-9]{0,17}$' THEN
      RAISE EXCEPTION 'field_assertions: khoá nút phải là node:<id>, nhận «%»', NEW.subject_key;
    END IF;
    SELECT n.node_type, (n.meta ->> 'nghi')::boolean INTO loai, nghi FROM asset_nodes n WHERE n.id = substr(NEW.subject_key, 6)::bigint;
    IF loai IS NULL THEN
      RAISE EXCEPTION 'field_assertions: không có nút %', NEW.subject_key;
    END IF;
    IF COALESCE(nghi, false) THEN
      RAISE EXCEPTION 'field_assertions: nút % đã nghỉ', NEW.subject_key;
    END IF;
    IF (NEW.resource_name = 'Subdivision' AND loai <> 'project')
       OR (NEW.resource_name = 'Complex' AND loai NOT IN ('subzone', 'building')) THEN
      RAISE EXCEPTION 'field_assertions: nút % loại % không thuộc resource %', NEW.subject_key, loai, NEW.resource_name;
    END IF;
  END IF;
  -- hai trường gắn vật thể xét trước luật chung để thông báo gọi đúng tên trường
  IF NEW.field = 'universal_property_id' AND NEW.resource_name <> 'Property' THEN
    RAISE EXCEPTION 'field_assertions: universal_property_id chỉ ở resource Property, nhận %', NEW.resource_name;
  END IF;
  IF NEW.field = 'universal_property_sub_id' AND NEW.resource_name <> 'Property' THEN
    RAISE EXCEPTION 'field_assertions: universal_property_sub_id chỉ ở resource Property, nhận %', NEW.resource_name;
  END IF;
  -- nơi ghi của 27 trường ở dự án, phân khu, toà (171); documents_available ở tin theo 169; trường còn lại giữ luật 131
  IF (NEW.resource_name = 'Subdivision' AND NEW.field NOT IN (
        'builder_name', 'unparsed_address', 'street_raw', 'street_number', 'latitude', 'longitude', 'lot_size_area',
        'number_of_units_total', 'number_of_buildings_total', 'development_status', 'documents_available',
        'short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn', 'parcel_number',
        'zoning', 'common_interest', 'association_name', 'project_scale', 'sales_status', 'handover_date',
        'construction_start_date', 'land_use_term', 'land_use_expiration_date', 'delivery_standard',
        'building_coverage_ratio'))
     OR (NEW.resource_name = 'Complex' AND NEW.field NOT IN (
        'builder_name', 'unparsed_address', 'street_raw', 'street_number', 'latitude', 'longitude', 'lot_size_area',
        'number_of_units_total', 'number_of_buildings_total', 'development_status', 'documents_available',
        'short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn', 'parcel_number',
        'zoning', 'common_interest', 'association_name', 'sales_status', 'handover_date', 'construction_start_date',
        'land_use_term', 'land_use_expiration_date', 'delivery_standard'))
     OR (NEW.resource_name = 'Building' AND NEW.field <> 'area_id' AND NEW.field NOT IN (
        'builder_name', 'unparsed_address', 'street_raw', 'street_number', 'latitude', 'longitude',
        'number_of_units_total', 'development_status', 'documents_available', 'building_id',
        'short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn', 'parcel_number',
        'zoning', 'common_interest', 'association_name', 'handover_date', 'land_use_term', 'land_use_expiration_date'))
     OR (NEW.resource_name IN ('Property', 'Stack', 'Unit') AND NEW.field IN ('builder_name',
        'unparsed_address', 'number_of_units_total', 'number_of_buildings_total', 'development_status',
        'building_id', 'short_term_rental_allowed_yn', 'lease_restrictions_yn',
        'certificate_of_occupancy_yn', 'parcel_number', 'zoning', 'common_interest', 'association_name',
        'project_scale', 'sales_status', 'handover_date', 'construction_start_date', 'land_use_term',
        'land_use_expiration_date', 'delivery_standard', 'building_coverage_ratio'))
     OR (NEW.field = 'documents_available' AND NEW.resource_name IN ('Stack', 'Unit'))   -- ở tin: TS1 (169)
     OR (NEW.field = 'area_id' AND NEW.resource_name NOT IN ('Building', 'Property'))
     OR (NEW.field IN ('project_node_id', 'subzone_node_id') AND NEW.resource_name <> 'Property')
     OR (NEW.field IN ('living_area', 'building_area_total', 'direction_faces') AND NEW.resource_name NOT IN ('Unit', 'Property'))
     OR (NEW.field = 'lot_size_area' AND NEW.resource_name NOT IN ('Unit', 'Property', 'Subdivision', 'Complex')) THEN
    RAISE EXCEPTION 'field_assertions: trường % không thuộc resource %', NEW.field, NEW.resource_name;
  END IF;
  IF NEW.method = 'registry_inherit' AND NEW.evidence_tier <> 'inferred' THEN
    RAISE EXCEPTION 'field_assertions: registry_inherit chỉ đi với lớp inferred (nhận %)', NEW.evidence_tier;
  END IF;
  IF NEW.field = 'area_id' AND NOT EXISTS (SELECT 1 FROM areas a WHERE a.id = NEW.value AND a.region_type = 'submarket') THEN
    RAISE EXCEPTION 'field_assertions: area_id phải là phường/xã (submarket), nhận «%»', NEW.value;
  END IF;
  -- id nút: số dương không đệm, vừa bigint (≤ 18 chữ số), trỏ đúng loại nút
  IF NEW.field = 'project_node_id' AND (NEW.value !~ '^[1-9][0-9]{0,17}$' OR NOT EXISTS (
       SELECT 1 FROM asset_nodes n WHERE n.id = NEW.value::bigint AND n.node_type = 'project')) THEN
    RAISE EXCEPTION 'field_assertions: project_node_id phải là id nút dự án, nhận «%»', NEW.value;
  END IF;
  -- ba nút building của Grand Park là phân khu (ADR-0016 §3) tới khi DA1 đổi loại
  IF NEW.field = 'subzone_node_id' AND (NEW.value !~ '^[1-9][0-9]{0,17}$' OR NOT EXISTS (
       SELECT 1 FROM asset_nodes n WHERE n.id = NEW.value::bigint AND n.node_type IN ('subzone', 'building'))) THEN
    RAISE EXCEPTION 'field_assertions: subzone_node_id phải là id nút phân khu, nhận «%»', NEW.value;
  END IF;
  IF NEW.field = 'universal_property_id' AND NOT EXISTS (
       SELECT 1 FROM buildings b WHERE b.upi = NEW.value AND b.status = 'active') THEN
    RAISE EXCEPTION 'field_assertions: universal_property_id phải là UPI của toà đang hoạt động, nhận «%»', NEW.value;
  END IF;
  IF NEW.field = 'universal_property_sub_id' AND (NEW.value !~ '^stk_[0-9A-Z]{26}:(\*|[1-9][0-9]{0,2}[A-Z]?)$' OR NOT EXISTS (
       SELECT 1 FROM stacks s WHERE s.stack_key = split_part(NEW.value, ':', 1) AND s.status = 'active')) THEN
    RAISE EXCEPTION 'field_assertions: universal_property_sub_id phải là «khoá trục:tầng» hay «khoá trục:*» của trục đang hoạt động, nhận «%»', NEW.value;
  END IF;
  RETURN NEW;
END $$;

-- 4. Trần 100.000 m² của 113 chỉ còn cho tin và căn; nút được rộng hơn. Luật khác của 113 giữ nguyên.
CREATE OR REPLACE FUNCTION field_assertions_gia_tri_113()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.field IN ('living_area', 'building_area_total', 'lot_size_area') THEN
    IF btrim(NEW.value) !~ '^[0-9]+(\.[0-9]+)?$' OR btrim(NEW.value)::numeric <= 0 THEN
      RAISE EXCEPTION 'phát biểu % phải là số m² dương: «%»', NEW.field, NEW.value;
    END IF;
    IF NEW.resource_name IN ('Property', 'Unit') AND btrim(NEW.value)::numeric > 100000 THEN
      RAISE EXCEPTION 'phát biểu % phải là số m² dương ≤ 100000: «%»', NEW.field, NEW.value;
    END IF;
  END IF;
  IF NEW.field = 'direction_faces' AND NEW.value NOT IN
       ('east', 'west', 'south', 'north', 'northeast', 'southeast', 'northwest', 'southwest') THEN
    RAISE EXCEPTION 'phát biểu direction_faces ngoài tám hướng: «%»', NEW.value;
  END IF;
  RETURN NEW;
END $$;

-- 5. Miền giá trị và mã nguồn của phát biểu nút; miền của trường mới ở toà. builder_name ở toà giữ như 082 (không xét ở đây).
CREATE OR REPLACE FUNCTION field_assertions_node_162()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v text := btrim(NEW.value);
  sai boolean := false;
BEGIN
  IF NEW.resource_name NOT IN ('Subdivision', 'Complex', 'Building')
     OR (NEW.resource_name = 'Building' AND NEW.field IN ('builder_name', 'area_id')) THEN
    RETURN NEW;
  END IF;
  IF NEW.resource_name <> 'Building' AND NEW.method <> 'hitl'
     AND (COALESCE(NEW.rule_id, '') !~ '^S[0-9]{2}:.+$'
          OR NEW.evidence ->> 'nguon' IS DISTINCT FROM split_part(NEW.rule_id, ':', 1)) THEN
    RAISE EXCEPTION 'phát biểu % của % thiếu mã nguồn (rule_id «S0x:…» và evidence.nguon cùng mã)', NEW.field, NEW.subject_key;
  END IF;
  IF v = '' THEN
    RAISE EXCEPTION 'phát biểu % ngoài miền: «%»', NEW.field, NEW.value;
  END IF;
  IF NEW.field = 'builder_name' THEN
    sai := char_length(v) < 2;
  ELSIF NEW.field = 'street_number' THEN
    sai := v = '0';
  ELSIF NEW.field IN ('latitude', 'longitude', 'building_coverage_ratio') THEN
    sai := v !~ '^[0-9]{1,3}(\.[0-9]+)?$';
    IF NOT sai THEN
      sai := (NEW.field = 'latitude' AND v::numeric NOT BETWEEN 8 AND 24)
        OR (NEW.field = 'longitude' AND v::numeric NOT BETWEEN 102 AND 118)
        OR (NEW.field = 'building_coverage_ratio' AND (v::numeric <= 0 OR v::numeric > 100));
    END IF;
  ELSIF NEW.field IN ('number_of_units_total', 'number_of_buildings_total') THEN
    sai := v !~ '^[1-9][0-9]{0,8}$';
  ELSIF NEW.field IN ('short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn') THEN
    sai := NEW.value NOT IN ('true', 'false');
  ELSIF NEW.field IN ('handover_date', 'construction_start_date', 'land_use_expiration_date') THEN
    sai := NEW.value !~ '^(19|20|21)[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$';
    IF NOT sai THEN
      sai := to_char(make_date(left(NEW.value, 4)::int, substr(NEW.value, 6, 2)::int, 1)
                     + (right(NEW.value, 2)::int - 1), 'YYYY-MM-DD') <> NEW.value;
    END IF;
  ELSIF NEW.field = 'project_scale' THEN
    sai := NEW.value NOT IN ('dai_do_thi', 'khu_do_thi', 'cum_toa', 'toa_don');
  ELSIF NEW.field = 'sales_status' THEN
    sai := NEW.value NOT IN ('sap_mo_ban', 'dang_mo_ban', 'da_ban_het');
  ELSIF NEW.field = 'land_use_term' THEN
    sai := NEW.value NOT IN ('lau_dai', 'co_thoi_han');
  ELSIF NEW.field = 'delivery_standard' THEN
    sai := NEW.value NOT IN ('tho', 'co_ban', 'hoan_thien', 'day_du_noi_that');
  ELSIF NEW.field = 'development_status' THEN
    sai := NEW.value NOT IN ('proposed', 'site_plan_filed', 'site_plan_approved', 'under_construction', 'completed');
  ELSIF NEW.field = 'common_interest' THEN
    sai := NEW.value NOT IN ('condominium', 'planned_development', 'community_apartment');
  ELSIF NEW.field = 'documents_available' THEN
    sai := NEW.value NOT IN ('so_hong', 'so_do', 'hop_dong_mua_ban', 'cho_so', 'quyet_dinh_chu_truong', 'giay_phep_xay_dung', 'du_dieu_kien_ban');
  END IF;
  IF sai THEN
    RAISE EXCEPTION 'phát biểu % ngoài miền: «%»', NEW.field, NEW.value;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS field_assertions_node_162 ON field_assertions;
CREATE TRIGGER field_assertions_node_162 BEFORE INSERT ON field_assertions
  FOR EACH ROW EXECUTE FUNCTION field_assertions_node_162();

-- 5b. Miền documents_available theo resource: thân hàm của 169 viết lại tại chỗ (tệp 169 không đổi, trigger giữ nguyên). Tin
-- (Property) giữ chín mã pháp lý của 169; dự án, phân khu, toà dùng bảy mã trục project_documents; nội thất giữ luật 169.
CREATE OR REPLACE FUNCTION field_assertions_gia_tri_169()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.field = 'furnished' AND NEW.value NOT IN
       ('noi_that_cao_cap', 'noi_that_day_du', 'hoan_thien_co_ban', 'ban_giao_tho', 'nha_trong') THEN
    RAISE EXCEPTION 'phát biểu furnished ngoài năm mã nội thất: «%»', NEW.value;
  END IF;
  IF NEW.field = 'documents_available' AND NEW.resource_name IN ('Subdivision', 'Complex', 'Building') THEN
    IF NEW.value NOT IN ('so_hong', 'so_do', 'hop_dong_mua_ban', 'cho_so', 'quyet_dinh_chu_truong', 'giay_phep_xay_dung',
                         'du_dieu_kien_ban') THEN
      RAISE EXCEPTION 'phát biểu documents_available ngoài bảy mã giấy tờ dự án: «%»', NEW.value;
    END IF;
  ELSIF NEW.field = 'documents_available' AND NEW.value NOT IN
       ('da_co_so', 'dang_cho_so', 'so_hong_rieng', 'hop_dong_dat_coc', 'hop_dong_mua_ban', 'khong_co_so', 'so_chung_vi_bang',
        'giay_to_viet_tay', 'giay_to_khac') THEN
    RAISE EXCEPTION 'phát biểu documents_available ngoài chín mã pháp lý: «%»', NEW.value;
  END IF;
  RETURN NEW;
END $$;

-- 6. Mỗi nút × trường × nguồn tối đa một giá trị sống (trừ giấy tờ: nhiều giá trị; trừ lời người). Nguồn đổi giá trị thì rút trước.
CREATE UNIQUE INDEX IF NOT EXISTS field_assertions_node_source_uq
  ON field_assertions (subject_key, field, split_part(rule_id, ':', 1))
  WHERE retracted_at IS NULL AND resource_name IN ('Subdivision', 'Complex') AND method <> 'hitl' AND field <> 'documents_available';

-- 7. Khoá so «cùng giá trị» (thiết kế §4): diện tích 1 m² · số theo trị · toạ độ 4 số lẻ · ngày theo tháng · chữ bỏ hoa thường, dấu cách.
CREATE OR REPLACE FUNCTION assertion_compare_key(p_field text, p_value text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN p_field IN ('handover_date', 'construction_start_date', 'land_use_expiration_date') THEN left(btrim(p_value), 7)
    WHEN p_field IN ('lot_size_area', 'latitude', 'longitude', 'number_of_units_total', 'number_of_buildings_total', 'building_coverage_ratio')
         AND btrim(p_value) ~ '^-?[0-9]+(\.[0-9]+)?$' THEN
      CASE WHEN p_field = 'lot_size_area' THEN round(btrim(p_value)::numeric)::text
           WHEN p_field IN ('latitude', 'longitude') THEN round(btrim(p_value)::numeric, 4)::text
           ELSE trim_scale(btrim(p_value)::numeric)::text END
    ELSE lower(regexp_replace(btrim(p_value), '\s+', ' ', 'g'))
  END
$$;

-- 8. Một dòng mỗi nút đang dùng × trường. Người quyết thắng; không thì lớp cao nhất; lệch thì trống kèm cờ; lớp suy luận không vào.
CREATE OR REPLACE VIEW v_node_attributes AS
WITH loi AS (
  SELECT n.id AS node_id, n.node_type, f.id, f.field, f.value, f.evidence_tier,
         assertion_compare_key(f.field, f.value) AS khoa,
         CASE WHEN f.method = 'hitl' THEN 'hitl' ELSE split_part(f.rule_id, ':', 1) END AS nguon,
         CASE WHEN f.method = 'hitl' THEN 0 WHEN f.evidence_tier = 'fact' THEN 1 ELSE 2 END AS bac
    FROM field_assertions f
    JOIN asset_nodes n ON f.subject_key = 'node:' || n.id
   WHERE f.resource_name IN ('Subdivision', 'Complex') AND f.retracted_at IS NULL
     AND f.evidence_tier <> 'inferred' AND NOT COALESCE((n.meta ->> 'nghi')::boolean, false)
), xep AS (
  SELECT l.*, min(bac) OVER (PARTITION BY node_id, field) AS bac_dau FROM loi l
), thang AS (
  -- giấy tờ: không có lời người thì gom hợp mọi lớp
  SELECT * FROM xep WHERE bac = bac_dau OR (field = 'documents_available' AND bac_dau <> 0)
), gom AS (
  SELECT node_id, node_type, field, min(bac) AS bac,
         count(DISTINCT khoa) > 1 AND field <> 'documents_available' AS lech,
         CASE WHEN field = 'documents_available' THEN string_agg(DISTINCT value, ',' ORDER BY value)
              ELSE min(btrim(value) COLLATE "C") END AS value,
         count(DISTINCT nguon)::integer AS n_sources, array_agg(DISTINCT nguon) AS nguon,
         CASE WHEN bool_or(evidence_tier = 'fact') THEN 'fact' ELSE 'observed' END AS evidence_tier,
         array_agg(id ORDER BY id) AS assertion_ids
    FROM thang GROUP BY node_id, node_type, field
), cap AS (
  -- toạ độ là một cặp: một bên lệch thì cả cặp lệch; thiếu bên kia, khác lớp hay không chung nguồn nào thì cả cặp trống
  SELECT g.*,
         COALESCE(k.lech, false) AS kia_lech,
         COALESCE(k.bac = g.bac AND k.nguon && g.nguon, false) AS du_cap
    FROM gom g
    LEFT JOIN gom k ON g.field IN ('latitude', 'longitude') AND k.node_id = g.node_id AND k.field <> g.field
                   AND k.field IN ('latitude', 'longitude')
), chot AS (
  SELECT c.*, lech OR kia_lech AS conflict FROM cap c
)
SELECT node_id, node_type, field,
       CASE WHEN conflict OR (field IN ('latitude', 'longitude') AND NOT du_cap) THEN NULL ELSE value END AS value,
       conflict, n_sources, evidence_tier, assertion_ids
  FROM chot;

-- 9. Cột cấp dự án: mỗi nút đang dùng một dòng, mỗi trường của nút một cột.
CREATE OR REPLACE VIEW v_project_attributes AS
SELECT n.id AS node_id, n.node_type,
       max(a.value) FILTER (WHERE a.field = 'builder_name') AS builder_name,
       max(a.value) FILTER (WHERE a.field = 'unparsed_address') AS unparsed_address,
       max(a.value) FILTER (WHERE a.field = 'street_raw') AS street_raw,
       max(a.value) FILTER (WHERE a.field = 'street_number') AS street_number,
       max(a.value) FILTER (WHERE a.field = 'latitude') AS latitude,
       max(a.value) FILTER (WHERE a.field = 'longitude') AS longitude,
       max(a.value) FILTER (WHERE a.field = 'lot_size_area') AS lot_size_area,
       max(a.value) FILTER (WHERE a.field = 'number_of_units_total') AS number_of_units_total,
       max(a.value) FILTER (WHERE a.field = 'number_of_buildings_total') AS number_of_buildings_total,
       max(a.value) FILTER (WHERE a.field = 'development_status') AS development_status,
       max(a.value) FILTER (WHERE a.field = 'documents_available') AS documents_available,
       max(a.value) FILTER (WHERE a.field = 'short_term_rental_allowed_yn') AS short_term_rental_allowed_yn,
       max(a.value) FILTER (WHERE a.field = 'lease_restrictions_yn') AS lease_restrictions_yn,
       max(a.value) FILTER (WHERE a.field = 'certificate_of_occupancy_yn') AS certificate_of_occupancy_yn,
       max(a.value) FILTER (WHERE a.field = 'parcel_number') AS parcel_number,
       max(a.value) FILTER (WHERE a.field = 'zoning') AS zoning,
       max(a.value) FILTER (WHERE a.field = 'common_interest') AS common_interest,
       max(a.value) FILTER (WHERE a.field = 'association_name') AS association_name,
       max(a.value) FILTER (WHERE a.field = 'project_scale') AS project_scale,
       max(a.value) FILTER (WHERE a.field = 'sales_status') AS sales_status,
       max(a.value) FILTER (WHERE a.field = 'handover_date') AS handover_date,
       max(a.value) FILTER (WHERE a.field = 'construction_start_date') AS construction_start_date,
       max(a.value) FILTER (WHERE a.field = 'land_use_term') AS land_use_term,
       max(a.value) FILTER (WHERE a.field = 'land_use_expiration_date') AS land_use_expiration_date,
       max(a.value) FILTER (WHERE a.field = 'delivery_standard') AS delivery_standard,
       max(a.value) FILTER (WHERE a.field = 'building_coverage_ratio') AS building_coverage_ratio
  FROM asset_nodes n
  LEFT JOIN v_node_attributes a ON a.node_id = n.id
 WHERE NOT COALESCE((n.meta ->> 'nghi')::boolean, false)
 GROUP BY n.id, n.node_type;

-- 10. Gỡ legal_note của Ecopark (từ 026): không phải pháp lý dự án. Chỉ gỡ khi đúng nguyên giá trị; giá trị khác thì dừng.
DO $$
DECLARE
  cu constant text := 'Hưng Yên (cũ) — sáp nhập Hà Nội 2025';
  la record;
BEGIN
  SELECT id, slug, meta ->> 'legal_note' AS v INTO la FROM asset_nodes
   WHERE meta ? 'legal_note' AND (slug <> 'ecopark' OR meta ->> 'legal_note' IS DISTINCT FROM cu) LIMIT 1;
  IF FOUND THEN
    RAISE EXCEPTION '171: legal_note của nút % (%) khác giá trị đã biết: «%»', la.id, la.slug, la.v;
  END IF;
  INSERT INTO ops_audit (actor, action, detail)
  SELECT 'migration:171', 'asset_nodes:go-legal-note', jsonb_build_object('node_id', id, 'slug', slug, 'legal_note', meta ->> 'legal_note')
    FROM asset_nodes WHERE meta ? 'legal_note';
  UPDATE asset_nodes SET meta = meta - 'legal_note' WHERE meta ? 'legal_note';
END $$;

-- 11. Rào: không ghi thẳng thuộc tính vào meta. Chỉ xét khoá mới hay đổi giá trị; INSERT trùng slug đã có thì bỏ qua (026 chạy lại).
CREATE OR REPLACE FUNCTION asset_nodes_meta_162()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  cam constant text[] := ARRAY[
    'builder_name', 'unparsed_address', 'street_raw', 'street_number', 'latitude', 'longitude', 'lot_size_area',
    'number_of_units_total', 'number_of_buildings_total', 'development_status', 'documents_available', 'building_id',
    'short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn', 'parcel_number',
    'zoning', 'common_interest', 'association_name', 'project_scale', 'sales_status', 'handover_date',
    'construction_start_date', 'land_use_term', 'land_use_expiration_date', 'delivery_standard',
    'building_coverage_ratio', 'legal_note'];
  cu jsonb := '{}'::jsonb;
  k text;
BEGIN
  IF NEW.meta IS NULL OR jsonb_typeof(NEW.meta) <> 'object' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF EXISTS (SELECT 1 FROM asset_nodes WHERE slug = NEW.slug) THEN
      RETURN NEW;
    END IF;
  ELSIF OLD.meta IS NOT NULL AND jsonb_typeof(OLD.meta) = 'object' THEN
    cu := OLD.meta;
  END IF;
  FOR k IN SELECT jsonb_object_keys(NEW.meta) LOOP
    IF k = ANY (cam) AND NEW.meta -> k IS DISTINCT FROM cu -> k THEN
      RAISE EXCEPTION 'asset_nodes: thuộc tính «%» phải ghi thành phát biểu (field_assertions), không ghi vào meta của nút %', k, NEW.slug;
    END IF;
  END LOOP;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS asset_nodes_meta_162 ON asset_nodes;
CREATE TRIGGER asset_nodes_meta_162 BEFORE INSERT OR UPDATE ON asset_nodes
  FOR EACH ROW EXECUTE FUNCTION asset_nodes_meta_162();

-- 12. Sổ từ vựng (node pipeline/vocab.mjs --emit-seed). Dòng assertion_field documents_available là của 169, không ghi đè ở đây.
INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('assertion_field', 'unparsed_address', 'UnparsedAddress', 'Địa chỉ đầy đủ', false, 28),
  ('assertion_field', 'number_of_units_total', 'NumberOfUnitsTotal', 'Tổng số căn', false, 29),
  ('assertion_field', 'number_of_buildings_total', 'NumberOfBuildingsTotal', 'Tổng số toà', false, 30),
  ('assertion_field', 'development_status', 'DevelopmentStatus', 'Tiến độ', false, 31),
  ('assertion_field', 'building_id', 'BuildingId', 'Mã công trình', false, 32),
  ('assertion_field', 'short_term_rental_allowed_yn', 'ShortTermRentalAllowedYN', 'Được cho thuê ngắn hạn', false, 33),
  ('assertion_field', 'lease_restrictions_yn', 'LeaseRestrictionsYN', 'Hạn chế cho thuê', false, 34),
  ('assertion_field', 'certificate_of_occupancy_yn', 'CertificateOfOccupancyYN', 'Đủ điều kiện ở', false, 35),
  ('assertion_field', 'parcel_number', 'ParcelNumber', 'Số thửa đất', false, 36),
  ('assertion_field', 'zoning', 'Zoning', 'Quy hoạch', false, 37),
  ('assertion_field', 'common_interest', 'CommonInterest', 'Hình thức sở hữu', false, 38),
  ('assertion_field', 'association_name', 'AssociationName', 'Ban quản trị', false, 39),
  ('assertion_field', 'project_scale', NULL, 'Quy mô dự án', true, 40),
  ('assertion_field', 'sales_status', NULL, 'Tình trạng bán', true, 41),
  ('assertion_field', 'handover_date', NULL, 'Ngày bàn giao', true, 42),
  ('assertion_field', 'construction_start_date', NULL, 'Ngày khởi công', true, 43),
  ('assertion_field', 'land_use_term', NULL, 'Thời hạn sử dụng đất', true, 44),
  ('assertion_field', 'land_use_expiration_date', NULL, 'Ngày hết hạn sử dụng đất', true, 45),
  ('assertion_field', 'delivery_standard', NULL, 'Chuẩn bàn giao', true, 46),
  ('assertion_field', 'building_coverage_ratio', NULL, 'Mật độ xây dựng', true, 47),
  ('project_scale', 'dai_do_thi', NULL, 'Đại đô thị', true, 1),
  ('project_scale', 'khu_do_thi', NULL, 'Khu đô thị', true, 2),
  ('project_scale', 'cum_toa', NULL, 'Cụm toà', true, 3),
  ('project_scale', 'toa_don', NULL, 'Toà đơn', true, 4),
  ('sales_status', 'sap_mo_ban', NULL, 'Sắp mở bán', true, 1),
  ('sales_status', 'dang_mo_ban', NULL, 'Đang mở bán', true, 2),
  ('sales_status', 'da_ban_het', NULL, 'Đã bán hết', true, 3),
  ('land_use_term', 'lau_dai', NULL, 'Lâu dài', true, 1),
  ('land_use_term', 'co_thoi_han', NULL, 'Có thời hạn', true, 2),
  ('delivery_standard', 'tho', NULL, 'Thô', true, 1),
  ('delivery_standard', 'co_ban', NULL, 'Cơ bản', true, 2),
  ('delivery_standard', 'hoan_thien', NULL, 'Hoàn thiện', true, 3),
  ('delivery_standard', 'day_du_noi_that', NULL, 'Đầy đủ nội thất', true, 4),
  ('development_status', 'proposed', 'Proposed', 'Đề xuất', false, 1),
  ('development_status', 'site_plan_filed', 'SitePlanFiled', 'Đã nộp quy hoạch', false, 2),
  ('development_status', 'site_plan_approved', 'SitePlanApproved', 'Đã duyệt quy hoạch', false, 3),
  ('development_status', 'under_construction', 'UnderConstruction', 'Đang xây', false, 4),
  ('development_status', 'completed', 'Completed', 'Đã hoàn thành', false, 5),
  ('common_interest', 'condominium', 'Condominium', 'Sở hữu căn hộ', false, 1),
  ('common_interest', 'planned_development', 'PlannedDevelopment', 'Khu quy hoạch chung', false, 2),
  ('common_interest', 'community_apartment', 'CommunityApartment', 'Căn hộ sở hữu cộng đồng', false, 3),
  ('project_documents', 'so_hong', NULL, 'Sổ hồng', true, 1),
  ('project_documents', 'so_do', NULL, 'Sổ đỏ', true, 2),
  ('project_documents', 'hop_dong_mua_ban', NULL, 'Hợp đồng mua bán', true, 3),
  ('project_documents', 'cho_so', NULL, 'Chờ sổ', true, 4),
  ('project_documents', 'quyet_dinh_chu_truong', NULL, 'Quyết định chủ trương', true, 5),
  ('project_documents', 'giay_phep_xay_dung', NULL, 'Giấy phép xây dựng', true, 6),
  ('project_documents', 'du_dieu_kien_ban', NULL, 'Đủ điều kiện bán', true, 7)
ON CONFLICT (lookup_name, lookup_value) DO UPDATE SET standard_lookup_value = EXCLUDED.standard_lookup_value,
  label_vi = EXCLUDED.label_vi, is_local = EXCLUDED.is_local, sort_order = EXCLUDED.sort_order;
