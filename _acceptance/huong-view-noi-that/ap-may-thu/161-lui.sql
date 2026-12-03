-- 161-lui.sql — CG12: lùi migration 161 (db/migrations/161_huong_view_noi_that.sql). Chạy trong MỘT giao dịch (psql -1 hoặc
-- BEGIN … COMMIT); lỗi ở bất kỳ bước nào thì cả khối không đổi gì.
-- 1) Rút mọi phát biểu sống của ba trường mới (rào chỉ-thêm 045 cấm xoá; rút = retracted_at + lý do).
-- 2) View sale_offers về thân 159: không bỏ được cột của view bằng CREATE OR REPLACE, nên lưu định nghĩa mọi view phụ thuộc
--    (bắc cầu: offer_building, offer_project, offer_unit, sellers, v_ruler_p2, v_ruler_p2_area hôm 02/12 — không view nào có quyền
--    hay chú thích riêng), bỏ chúng từ sâu lên, dựng lại sale_offers, rồi dựng lại chúng theo đúng định nghĩa đã lưu. Không CASCADE.
-- 3) Bỏ hai trigger, hai hàm, bốn CHECK và bốn cột của 161; xoá dòng sổ từ vựng 161 thêm.
-- 4) CHECK field_assertions_field_chk về tập 131 CHỈ khi bảng không còn dòng nào của ba trường mới (kể cả dòng đã rút). Còn dòng
--    → GIỮ CHECK rộng hơn 131 ba mã (phần dư có chủ đích, như lui-131) và in NOTICE.

UPDATE field_assertions
   SET retracted_at = clock_timestamp(), retract_reason = 'lui-cg12-161'
 WHERE retracted_at IS NULL AND field IN ('furnished', 'view', 'legal_status');

DO $lui$
DECLARE
  v record;  -- không đặt tên «r»: trùng bí danh pg_rewrite trong câu dưới, PL/pgSQL thay nhầm
BEGIN
  CREATE TEMP TABLE lui161_phu ON COMMIT DROP AS
  WITH RECURSIVE dep(oid, lvl) AS (
    SELECT 'sale_offers'::regclass::oid, 0
    UNION
    SELECT r.ev_class, dep.lvl + 1
      FROM dep
      JOIN pg_depend d ON d.refobjid = dep.oid AND d.classid = 'pg_rewrite'::regclass
      JOIN pg_rewrite r ON r.oid = d.objid
     WHERE r.ev_class <> dep.oid AND dep.lvl < 20
  )
  SELECT c.oid, quote_ident(n.nspname) || '.' || quote_ident(c.relname) AS ten, c.relkind, max(dep.lvl) AS lvl,
         pg_get_viewdef(c.oid) AS dinh_nghia
    FROM dep JOIN pg_class c ON c.oid = dep.oid JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE dep.lvl > 0
   GROUP BY c.oid, n.nspname, c.relname, c.relkind;

  IF EXISTS (SELECT 1 FROM lui161_phu WHERE relkind <> 'v') THEN
    RAISE EXCEPTION '161-lui: có đối tượng phụ thuộc sale_offers không phải view thường — lùi tay';
  END IF;

  FOR v IN SELECT * FROM lui161_phu ORDER BY lvl DESC, ten LOOP
    EXECUTE format('DROP VIEW %s', v.ten);
  END LOOP;

  DROP VIEW sale_offers;
  CREATE VIEW sale_offers AS
  SELECT offer_id, area_id, kind, price_vnd, area_m2, price_perm2, bedrooms, phuong_raw, confidence, first_seen, last_seen,
         n_reposts, post_ids, source, price_tier, district_raw, seller_name, seller_phone, seller_phone_hash, seller_ref,
         bait_gap_pct, listing_url, property_type, street_raw, block_raw, floor_raw, bathrooms, retired_at, retired_reason,
         superseded_by, originating_system_key, field_provenance, offer_status, street_number, unit_number, frontage_length,
         lot_size_dimensions, stories, latitude, longitude,
         (seller_phone IS NOT NULL
          AND ((source = 'S06' AND field_provenance -> 'seller_phone' ->> 'rule_id' IS DISTINCT FROM 's06-so-tren-tin')
               OR field_provenance -> 'seller_phone' ->> 'rule_id' IS NOT DISTINCT FROM 's03-qua-nguoi-dang')) AS seller_phone_inferred,
         building_name_post, subdivision_name_post
    FROM sale_offer_records
   WHERE retired_at IS NULL;

  FOR v IN SELECT * FROM lui161_phu ORDER BY lvl, ten LOOP
    EXECUTE format('CREATE VIEW %s AS %s', v.ten, v.dinh_nghia);
  END LOOP;
END $lui$;

DROP TRIGGER IF EXISTS sale_offer_records_chieu_dac_diem_161 ON sale_offer_records;
DROP FUNCTION IF EXISTS sale_offer_records_chieu_dac_diem_161();
DROP TRIGGER IF EXISTS field_assertions_gia_tri_161 ON field_assertions;
DROP FUNCTION IF EXISTS field_assertions_gia_tri_161();

ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_direction_faces_chk;
ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_furnished_chk;
ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_legal_status_chk;
ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_view_chk;
ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS direction_faces;
ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS furnished;
ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS legal_status;
ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS "view";

DELETE FROM ref_field_lookup
 WHERE table_name = 'sale_offers' AND column_name IN ('direction_faces', 'furnished', 'legal_status', 'view');
DELETE FROM ref_lookup
 WHERE (lookup_name = 'assertion_field' AND lookup_value IN ('furnished', 'view', 'legal_status'))
    OR lookup_name = 'legal_status';

DO $chk$
BEGIN
  IF EXISTS (SELECT 1 FROM field_assertions WHERE field IN ('furnished', 'view', 'legal_status')) THEN
    RAISE NOTICE '161-lui: còn dòng phát biểu của ba trường mới (đã rút) — giữ CHECK field_assertions_field_chk rộng hơn 131';
  ELSE
    ALTER TABLE field_assertions DROP CONSTRAINT IF EXISTS field_assertions_field_chk;
    ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_field_chk
      CHECK (field IN ('property_type', 'bedrooms', 'bathrooms', 'street_raw', 'block_raw', 'offer_status', 'street_number', 'unit_number', 'frontage_length', 'lot_size_dimensions', 'stories', 'latitude', 'longitude', 'builder_name', 'area_id', 'floor_raw', 'floor_band', 'project_node_id', 'subzone_node_id', 'living_area', 'building_area_total', 'direction_faces', 'lot_size_area', 'universal_property_id', 'universal_property_sub_id'));
  END IF;
END $chk$;
