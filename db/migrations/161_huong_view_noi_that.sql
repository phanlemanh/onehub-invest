-- 161_huong_view_noi_that.sql — CG12 huong-view-noi-that: hướng, view, nội thất, pháp lý của tin thành phát biểu và cột lọc.
-- Thiết kế: docs/superpowers/specs/2026-12-02-huong-view-noi-that-design.md §3 · hợp đồng _acceptance/huong-view-noi-that (AC-1).
-- RESO (ADR-0011): Furnished, View tra DD 2.1 02/12 (trục furnished, view của 081); direction_faces trục local (081, 113);
-- legal_status trục local mới — sáu điều kiện khai ở pipeline/mappings.yaml (canonical.fields + enums.legal_status).
-- Số 161 do giám sát cấp 04/12, thay 156 (chưa áp, chưa vào main): 159 (PL37) dựng lại view sale_offers trước, nên tệp này phải đứng sau
-- 159. Dựa 131 (CHECK trường phát biểu) và 159 (thân view sale_offers). Chạy lại an toàn.
-- Bốn cột lên cloud qua sync (CLOUD_ALLOW, tệp catch-up docs/ops/) — áp DDL cloud là hồ sơ áp sau Cổng Bằng chứng; trigger,
-- hàm, sổ từ vựng chỉ ở máy thu. Không cột nào mang PII.
-- Lùi: _acceptance/huong-view-noi-that/ap-may-thu/161-lui.sql.

DO $$
BEGIN
  IF to_regclass('public.offer_unit') IS NULL THEN
    RAISE EXCEPTION '161: cần áp 131 trước';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('sale_offers')
                    AND attname = 'building_name_post' AND NOT attisdropped) THEN
    RAISE EXCEPTION '161: cần áp 159 trước';
  END IF;
END $$;

-- 1. Trục trường phát biểu = tập của 131 + furnished, view, legal_status (sổ: pipeline/mappings.yaml trục assertion_field).
ALTER TABLE field_assertions DROP CONSTRAINT IF EXISTS field_assertions_field_chk;
ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_field_chk
  CHECK (field IN ('property_type', 'bedrooms', 'bathrooms', 'street_raw', 'block_raw', 'offer_status', 'street_number', 'unit_number', 'frontage_length', 'lot_size_dimensions', 'stories', 'latitude', 'longitude', 'builder_name', 'area_id', 'floor_raw', 'floor_band', 'project_node_id', 'subzone_node_id', 'living_area', 'building_area_total', 'direction_faces', 'lot_size_area', 'universal_property_id', 'universal_property_sub_id', 'furnished', 'view', 'legal_status'));

-- 2. Miền giá trị của ba trường mới (khuôn trigger riêng như 061, 113 — không chạm thân 082):
--    furnished một trong bốn mã; view là mã sắp xếp, không trùng, nối dấu phẩy, mỗi phần trong tám mã; legal_status một trong năm mã.
CREATE OR REPLACE FUNCTION field_assertions_gia_tri_161()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  phan text[];
BEGIN
  IF NEW.field = 'furnished' AND NEW.value NOT IN ('furnished', 'partially', 'unfurnished', 'negotiable') THEN
    RAISE EXCEPTION 'phát biểu furnished ngoài bốn mã: «%»', NEW.value;
  END IF;
  IF NEW.field = 'view' THEN
    phan := string_to_array(NEW.value, ',');
    IF NEW.value !~ '^[a-z_]+(,[a-z_]+)*$'
       OR NOT phan <@ ARRAY['city', 'lake', 'river', 'park_greenbelt', 'garden', 'pool', 'panoramic', 'other']
       OR phan IS DISTINCT FROM ARRAY(SELECT DISTINCT p FROM unnest(phan) AS p ORDER BY p) THEN
      RAISE EXCEPTION 'phát biểu view phải là mã trong tám mã, sắp xếp, không trùng, nối dấu phẩy: «%»', NEW.value;
    END IF;
  END IF;
  IF NEW.field = 'legal_status' AND NEW.value NOT IN ('so_rieng', 'cho_so', 'hdmb', 'so_chung_vi_bang', 'khong_so') THEN
    RAISE EXCEPTION 'phát biểu legal_status ngoài năm mã: «%»', NEW.value;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS field_assertions_gia_tri_161 ON field_assertions;
CREATE TRIGGER field_assertions_gia_tri_161 BEFORE INSERT ON field_assertions
  FOR EACH ROW EXECUTE FUNCTION field_assertions_gia_tri_161();

-- 3. Bốn cột trên tin, NULL được; CHECK theo trục của sổ (vocab --check-db đọc các CHECK này).
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS direction_faces text;
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS furnished text;
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS legal_status text;
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS "view" text[];

ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_direction_faces_chk;
ALTER TABLE sale_offer_records ADD CONSTRAINT sale_offer_records_direction_faces_chk
  CHECK (direction_faces IN ('east', 'west', 'south', 'north', 'northeast', 'southeast', 'northwest', 'southwest'));
ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_furnished_chk;
ALTER TABLE sale_offer_records ADD CONSTRAINT sale_offer_records_furnished_chk
  CHECK (furnished IN ('furnished', 'partially', 'unfurnished', 'negotiable'));
ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_legal_status_chk;
ALTER TABLE sale_offer_records ADD CONSTRAINT sale_offer_records_legal_status_chk
  CHECK (legal_status IN ('so_rieng', 'cho_so', 'hdmb', 'so_chung_vi_bang', 'khong_so'));
ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_view_chk;
ALTER TABLE sale_offer_records ADD CONSTRAINT sale_offer_records_view_chk
  CHECK ("view" <@ ARRAY['city', 'lake', 'river', 'park_greenbelt', 'garden', 'pool', 'panoramic', 'other']::text[]);

-- 4. View sale_offers: thân 159 nguyên văn + bốn cột ở CUỐI (CREATE OR REPLACE chỉ được thêm cột ở cuối).
CREATE OR REPLACE VIEW sale_offers AS
SELECT offer_id, area_id, kind, price_vnd, area_m2, price_perm2, bedrooms, phuong_raw, confidence, first_seen, last_seen,
       n_reposts, post_ids, source, price_tier, district_raw, seller_name, seller_phone, seller_phone_hash, seller_ref,
       bait_gap_pct, listing_url, property_type, street_raw, block_raw, floor_raw, bathrooms, retired_at, retired_reason,
       superseded_by, originating_system_key, field_provenance, offer_status, street_number, unit_number, frontage_length,
       lot_size_dimensions, stories, latitude, longitude,
       (seller_phone IS NOT NULL
        AND ((source = 'S06' AND field_provenance -> 'seller_phone' ->> 'rule_id' IS DISTINCT FROM 's06-so-tren-tin')
             OR field_provenance -> 'seller_phone' ->> 'rule_id' IS NOT DISTINCT FROM 's03-qua-nguoi-dang')) AS seller_phone_inferred,
       building_name_post, subdivision_name_post,
       direction_faces, furnished, legal_status, "view"
  FROM sale_offer_records
 WHERE retired_at IS NULL;

-- 5. Chiếu cột từ field_provenance (resolve_offer_fields đã ghi mọi trường thắng vào đó — không sửa thân hàm phân xử).
--    Chỉ giá trị thắng ('v'); mục chỉ có gợi ý suy luận ('goi_y') không vào cột. Giá trị ngoài miền → NULL (không làm hỏng
--    lượt phân xử cả đêm vì một phát biểu cũ ngoài miền: direction_faces trên tin trước 161 không qua trigger miền này).
CREATE OR REPLACE FUNCTION sale_offer_records_chieu_dac_diem_161()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  fp jsonb := COALESCE(NEW.field_provenance, '{}'::jsonb);
  v  text;
  ds text[];
BEGIN
  v := fp -> 'direction_faces' ->> 'v';
  NEW.direction_faces := CASE WHEN v IN ('east', 'west', 'south', 'north', 'northeast', 'southeast', 'northwest', 'southwest') THEN v END;
  v := fp -> 'furnished' ->> 'v';
  NEW.furnished := CASE WHEN v IN ('furnished', 'partially', 'unfurnished', 'negotiable') THEN v END;
  v := fp -> 'legal_status' ->> 'v';
  NEW.legal_status := CASE WHEN v IN ('so_rieng', 'cho_so', 'hdmb', 'so_chung_vi_bang', 'khong_so') THEN v END;
  v := fp -> 'view' ->> 'v';
  ds := CASE WHEN v ~ '^[a-z_]+(,[a-z_]+)*$' THEN string_to_array(v, ',') END;
  NEW."view" := CASE WHEN ds <@ ARRAY['city', 'lake', 'river', 'park_greenbelt', 'garden', 'pool', 'panoramic', 'other'] THEN ds END;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS sale_offer_records_chieu_dac_diem_161 ON sale_offer_records;
CREATE TRIGGER sale_offer_records_chieu_dac_diem_161 BEFORE INSERT OR UPDATE OF field_provenance ON sale_offer_records
  FOR EACH ROW EXECUTE FUNCTION sale_offer_records_chieu_dac_diem_161();

-- 6. Chiếu một lần cho tin đã có giá trị thắng trước 161 (lần áp hai: cột đã đúng nên không dòng nào khớp).
UPDATE sale_offer_records r SET field_provenance = r.field_provenance
 WHERE r.field_provenance ?| ARRAY['direction_faces', 'furnished', 'legal_status', 'view']
   AND (r.direction_faces, r.furnished, r.legal_status, r."view") IS NOT DISTINCT FROM (NULL::text, NULL::text, NULL::text, NULL::text[]);

-- 7. Sổ từ vựng (khớp pipeline/mappings.yaml: trục assertion_field, trục legal_status mới, bốn cột của sale_offers).
INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('assertion_field', 'furnished', 'Furnished', 'Nội thất', false, 26),
  ('assertion_field', 'view', 'View', 'View', false, 27),
  ('assertion_field', 'legal_status', NULL, 'Pháp lý', true, 28),
  ('legal_status', 'so_rieng', NULL, 'Sổ riêng', true, 1),
  ('legal_status', 'cho_so', NULL, 'Chờ sổ', true, 2),
  ('legal_status', 'hdmb', NULL, 'Hợp đồng mua bán', true, 3),
  ('legal_status', 'so_chung_vi_bang', NULL, 'Sổ chung, vi bằng', true, 4),
  ('legal_status', 'khong_so', NULL, 'Không sổ', true, 5)
ON CONFLICT (lookup_name, lookup_value) DO UPDATE SET standard_lookup_value = EXCLUDED.standard_lookup_value,
  label_vi = EXCLUDED.label_vi, is_local = EXCLUDED.is_local, sort_order = EXCLUDED.sort_order;

INSERT INTO ref_field_lookup (table_name, column_name, lookup_name) VALUES
  ('sale_offers', 'direction_faces', 'direction_faces'),
  ('sale_offers', 'furnished', 'furnished'),
  ('sale_offers', 'legal_status', 'legal_status'),
  ('sale_offers', 'view', 'view')
ON CONFLICT (table_name, column_name) DO UPDATE SET lookup_name = EXCLUDED.lookup_name;
