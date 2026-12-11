-- lui-171.sql — lùi migration 171 trên DB máy này, thứ tự theo thiết kế §7. Chạy: psql -v ON_ERROR_STOP=1 -1 -f lui-171.sql
-- 171 chạy sau 169 (TS1): documents_available là trường của 169 — lùi KHÔNG rút phát biểu tin, KHÔNG xoá dòng sổ của 169;
-- chỉ rút phát biểu documents_available ở nút, trả thân hàm field_assertions_gia_tri_169 về bản 169.
-- Chạy được lúc chưa có dòng nút nào (lược đồ, meta, ref_lookup về như trước) và lúc đã có (rút dòng; giữ CHECK và ref_lookup vì
-- bảng phát biểu chỉ thêm, không xoá được dòng đã rút). Chạy hai lần không lỗi.
DROP TRIGGER IF EXISTS asset_nodes_meta_162 ON asset_nodes;
DROP FUNCTION IF EXISTS asset_nodes_meta_162();

UPDATE asset_nodes n SET meta = n.meta || jsonb_build_object('legal_note', a.detail ->> 'legal_note')
  FROM (SELECT DISTINCT ON (detail ->> 'node_id') detail FROM ops_audit WHERE action = 'asset_nodes:go-legal-note'
         ORDER BY detail ->> 'node_id', id DESC) a
 WHERE n.id = (a.detail ->> 'node_id')::bigint AND n.slug = a.detail ->> 'slug' AND NOT n.meta ? 'legal_note';

DROP VIEW IF EXISTS v_project_attributes;
DROP VIEW IF EXISTS v_node_attributes;
DROP FUNCTION IF EXISTS assertion_compare_key(text, text);
DROP INDEX IF EXISTS field_assertions_node_source_uq;
DROP TRIGGER IF EXISTS field_assertions_node_162 ON field_assertions;
DROP FUNCTION IF EXISTS field_assertions_node_162();

UPDATE field_assertions SET retracted_at = now(), retract_reason = 'lùi migration 171'
 WHERE retracted_at IS NULL AND (resource_name IN ('Subdivision', 'Complex') OR field IN ('unparsed_address', 'number_of_units_total', 'number_of_buildings_total', 'development_status', 'building_id', 'short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn', 'parcel_number', 'zoning', 'common_interest', 'association_name', 'project_scale', 'sales_status', 'handover_date', 'construction_start_date', 'land_use_term', 'land_use_expiration_date', 'delivery_standard', 'building_coverage_ratio') OR rule_id = 'ke-thua-chu-dau-tu'
        -- 131 chỉ cho Building ghi builder_name, area_id; mọi trường Building khác (street_raw, street_number, latitude, longitude …) chỉ có
        -- từ 171 (bản đầu 162), nên lùi phải rút (S4 vòng 1, review-findings AC-9).
        OR (resource_name = 'Building' AND field NOT IN ('builder_name', 'area_id')));

-- Thân hàm 169 nguyên bản (miền documents_available chín mã ở mọi resource).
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

CREATE OR REPLACE FUNCTION field_assertions_gia_tri_113()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.field IN ('living_area', 'building_area_total', 'lot_size_area') THEN
    IF btrim(NEW.value) !~ '^[0-9]+(\.[0-9]+)?$' OR btrim(NEW.value)::numeric <= 0 OR btrim(NEW.value)::numeric > 100000 THEN
      RAISE EXCEPTION 'phát biểu % phải là số m² dương ≤ 100000: «%»', NEW.field, NEW.value;
    END IF;
  END IF;
  IF NEW.field = 'direction_faces' AND NEW.value NOT IN
       ('east', 'west', 'south', 'north', 'northeast', 'southeast', 'northwest', 'southwest') THEN
    RAISE EXCEPTION 'phát biểu direction_faces ngoài tám hướng: «%»', NEW.value;
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION field_assertions_vat_the_082()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.resource_name = 'Property') <> (NEW.subject_key ~ '^[A-Z][A-Z0-9]{1,5}:')
     OR (NEW.resource_name = 'Building' AND NEW.subject_key !~ '^bld_')
     OR (NEW.resource_name = 'Stack' AND NEW.subject_key !~ '^stk_')
     OR (NEW.resource_name = 'Unit' AND NEW.subject_key !~ '^unt_') THEN
    RAISE EXCEPTION 'field_assertions: resource không khớp khoá (% / %)', NEW.resource_name, NEW.subject_key;
  END IF;
  -- hai trường gắn vật thể xét trước luật chung để thông báo gọi đúng tên trường
  IF NEW.field = 'universal_property_id' AND NEW.resource_name <> 'Property' THEN
    RAISE EXCEPTION 'field_assertions: universal_property_id chỉ ở resource Property, nhận %', NEW.resource_name;
  END IF;
  IF NEW.field = 'universal_property_sub_id' AND NEW.resource_name <> 'Property' THEN
    RAISE EXCEPTION 'field_assertions: universal_property_sub_id chỉ ở resource Property, nhận %', NEW.resource_name;
  END IF;
  -- chủ đầu tư là của toà; phường ở toà hoặc tin; dự án, phân khu chỉ trên tin; thuộc tính căn ở căn hoặc tin
  IF (NEW.field = 'builder_name' AND NEW.resource_name <> 'Building')
     OR (NEW.field <> 'builder_name' AND NEW.resource_name = 'Building' AND NEW.field <> 'area_id')
     OR (NEW.field = 'area_id' AND NEW.resource_name NOT IN ('Building', 'Property'))
     OR (NEW.field IN ('project_node_id', 'subzone_node_id') AND NEW.resource_name <> 'Property')
     OR (NEW.field IN ('living_area', 'building_area_total', 'direction_faces', 'lot_size_area') AND NEW.resource_name NOT IN ('Unit', 'Property')) THEN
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

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM field_assertions WHERE resource_name IN ('Subdivision', 'Complex') OR field IN ('unparsed_address', 'number_of_units_total', 'number_of_buildings_total', 'development_status', 'building_id', 'short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn', 'parcel_number', 'zoning', 'common_interest', 'association_name', 'project_scale', 'sales_status', 'handover_date', 'construction_start_date', 'land_use_term', 'land_use_expiration_date', 'delivery_standard', 'building_coverage_ratio')) THEN
    RAISE NOTICE 'lùi 171: đã có dòng nút hay trường mới — giữ ba CHECK và ref_lookup';
    RETURN;
  END IF;
  ALTER TABLE field_assertions DROP CONSTRAINT field_assertions_resource_chk;
  ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_resource_chk
    CHECK (resource_name IN ('Property', 'Building', 'Stack', 'Unit'));
  ALTER TABLE field_assertions DROP CONSTRAINT field_assertions_subject_chk;
  ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_subject_chk
    CHECK (subject_key ~ '^[A-Z][A-Z0-9]{1,5}:.+$' OR subject_key ~ '^(bld|stk|unt)_[0-9A-HJKMNP-TV-Z]{26}$');
  EXECUTE format('ALTER TABLE field_assertions DROP CONSTRAINT field_assertions_field_chk, ADD CONSTRAINT field_assertions_field_chk CHECK (field IN (%s))',
    (SELECT string_agg(quote_literal(m.t[1]), ', ' ORDER BY m.i)
       FROM pg_constraint c, regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''::text', 'g') WITH ORDINALITY AS m(t, i)
      WHERE c.conname = 'field_assertions_field_chk' AND c.conrelid = 'field_assertions'::regclass
        AND m.t[1] <> ALL (ARRAY['unparsed_address', 'number_of_units_total', 'number_of_buildings_total', 'development_status',
          'building_id', 'short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn', 'parcel_number',
          'zoning', 'common_interest', 'association_name', 'project_scale', 'sales_status', 'handover_date', 'construction_start_date',
          'land_use_term', 'land_use_expiration_date', 'delivery_standard', 'building_coverage_ratio'])));
  DELETE FROM ref_lookup WHERE (lookup_name = 'assertion_field' AND lookup_value IN ('unparsed_address', 'number_of_units_total', 'number_of_buildings_total', 'development_status', 'building_id', 'short_term_rental_allowed_yn', 'lease_restrictions_yn', 'certificate_of_occupancy_yn', 'parcel_number', 'zoning', 'common_interest', 'association_name', 'project_scale', 'sales_status', 'handover_date', 'construction_start_date', 'land_use_term', 'land_use_expiration_date', 'delivery_standard', 'building_coverage_ratio'))
     OR lookup_name IN ('project_scale', 'sales_status', 'land_use_term', 'delivery_standard', 'development_status', 'common_interest', 'project_documents');
END $$;
