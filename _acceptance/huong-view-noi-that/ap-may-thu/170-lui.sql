-- 170-lui.sql — CG12: lùi migration 170 (db/migrations/170_view_cua_tin.sql). Chạy trong MỘT giao dịch (psql -1 hoặc
-- BEGIN … COMMIT); lỗi ở bất kỳ bước nào thì cả khối không đổi gì. Không đụng gì của 169.
-- 1) Rút mọi phát biểu sống của trường view (rào chỉ-thêm 045 cấm xoá; rút = retracted_at + lý do).
-- 2) View sale_offers bỏ cột "view" cuối: không bỏ được cột của view bằng CREATE OR REPLACE, nên lưu định nghĩa mọi view phụ
--    thuộc (bắc cầu), bỏ chúng từ sâu lên, dựng lại sale_offers từ định nghĩa đang có trừ cột cuối, rồi dựng lại chúng. Không CASCADE.
-- 3) Bỏ hai trigger, hai hàm, CHECK và cột của 170; xoá dòng sổ từ vựng 170 thêm.
-- 4) CHECK field_assertions_field_chk bỏ 'view' CHỈ khi bảng không còn dòng nào của trường view (kể cả dòng đã rút). Còn dòng →
--    GIỮ CHECK rộng hơn một mã (phần dư có chủ đích, như lui-131) và in NOTICE.

UPDATE field_assertions
   SET retracted_at = clock_timestamp(), retract_reason = 'lui-cg12-170'
 WHERE retracted_at IS NULL AND field = 'view';

DO $lui$
DECLARE
  v record;  -- không đặt tên «r»: trùng bí danh pg_rewrite trong câu dưới, PL/pgSQL thay nhầm
  dinh_nghia text := pg_get_viewdef('sale_offers'::regclass, true);
  -- pg_get_viewdef in cột view KHÔNG nháy (VIEW là từ khoá không dành riêng); 170 ghi có nháy. Nhận cả hai dạng.
  duoi text;
BEGIN
  IF position(E',\n    view\n   FROM sale_offer_records' IN dinh_nghia) > 0 THEN
    duoi := E',\n    view\n   FROM sale_offer_records';
  ELSIF position(E',\n    "view"\n   FROM sale_offer_records' IN dinh_nghia) > 0 THEN
    duoi := E',\n    "view"\n   FROM sale_offer_records';
  ELSE
    RAISE EXCEPTION '170-lui: view sale_offers không kết thúc bằng cột "view" của 170 — lùi tay';
  END IF;
  CREATE TEMP TABLE lui170_phu ON COMMIT DROP AS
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

  IF EXISTS (SELECT 1 FROM lui170_phu WHERE relkind <> 'v') THEN
    RAISE EXCEPTION '170-lui: có đối tượng phụ thuộc sale_offers không phải view thường — lùi tay';
  END IF;

  FOR v IN SELECT * FROM lui170_phu ORDER BY lvl DESC, ten LOOP
    EXECUTE format('DROP VIEW %s', v.ten);
  END LOOP;

  DROP VIEW sale_offers;
  EXECUTE 'CREATE VIEW sale_offers AS ' || replace(dinh_nghia, duoi, E'\n   FROM sale_offer_records');

  FOR v IN SELECT * FROM lui170_phu ORDER BY lvl, ten LOOP
    EXECUTE format('CREATE VIEW %s AS %s', v.ten, v.dinh_nghia);
  END LOOP;
END $lui$;

DROP TRIGGER IF EXISTS sale_offer_records_chieu_view_170 ON sale_offer_records;
DROP FUNCTION IF EXISTS sale_offer_records_chieu_view_170();
DROP TRIGGER IF EXISTS field_assertions_gia_tri_170 ON field_assertions;
DROP FUNCTION IF EXISTS field_assertions_gia_tri_170();

ALTER TABLE sale_offer_records DROP CONSTRAINT IF EXISTS sale_offer_records_view_chk;
ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS "view";

DELETE FROM ref_field_lookup WHERE table_name = 'sale_offers' AND column_name = 'view';
DELETE FROM ref_lookup WHERE lookup_name = 'assertion_field' AND lookup_value = 'view';

DO $chk$
DECLARE
  dn text;
  ds text[];
BEGIN
  IF EXISTS (SELECT 1 FROM field_assertions WHERE field = 'view') THEN
    RAISE NOTICE '170-lui: còn dòng phát biểu view (đã rút) — giữ CHECK field_assertions_field_chk có view';
    RETURN;
  END IF;
  SELECT pg_get_constraintdef(c.oid) INTO dn
    FROM pg_constraint c WHERE c.conname = 'field_assertions_field_chk' AND c.conrelid = 'field_assertions'::regclass;
  SELECT array_agg(m.t[1] ORDER BY m.i) INTO ds FROM regexp_matches(dn, '''([a-z_]+)''::text', 'g') WITH ORDINALITY AS m(t, i);
  IF NOT ds @> ARRAY['view'] THEN
    RETURN;
  END IF;
  ds := array_remove(ds, 'view');
  ALTER TABLE field_assertions DROP CONSTRAINT field_assertions_field_chk;
  EXECUTE format('ALTER TABLE field_assertions ADD CONSTRAINT field_assertions_field_chk CHECK (field IN (%s))',
                 (SELECT string_agg(quote_literal(x), ', ' ORDER BY i) FROM unnest(ds) WITH ORDINALITY AS u(x, i)));
END $chk$;
