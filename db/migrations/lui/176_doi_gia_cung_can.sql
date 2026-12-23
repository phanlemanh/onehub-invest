-- lui/176_doi_gia_cung_can.sql — GT6 doi-gia-cung-can: lùi migration 176. Chạy trong MỘT giao dịch (psql -1 hoặc BEGIN … COMMIT);
-- lỗi ở bất kỳ bước nào thì cả khối không đổi gì. Khuôn 170-lui (_acceptance/huong-view-noi-that/ap-may-thu/170-lui.sql).
-- 1) View sale_offers bỏ ba cột cuối: không bỏ được cột của view bằng CREATE OR REPLACE, nên lưu định nghĩa mọi view phụ thuộc (bắc
--    cầu), bỏ chúng từ sâu lên, dựng lại sale_offers từ định nghĩa đang có trừ ba cột cuối, rồi dựng lại chúng. Không CASCADE.
-- 2) history_doi_gia về thân 059.
-- 3) Bỏ chỉ số khoá bài và bốn cột. Dòng lịch sử lượt bật đã ghi (có khoá bài) GIỮ NGUYÊN như dòng 059 thường (mất cột khoá) —
--    bảng lịch sử chỉ thêm, lùi không xoá dòng.

DO $lui$
DECLARE
  v record;
  dinh_nghia text;
  duoi constant text := E',\n    sale_offer_records.original_list_price,\n    sale_offer_records.previous_list_price,\n    sale_offer_records.price_change_timestamp\n   FROM sale_offer_records';
  duoi_tron constant text := E',\n    original_list_price,\n    previous_list_price,\n    price_change_timestamp\n   FROM sale_offer_records';
  dung text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                  WHERE table_schema = 'public' AND table_name = 'sale_offers' AND column_name = 'original_list_price') THEN
    RETURN;   -- view chưa có ba cột (chưa áp hay đã lùi)
  END IF;
  dinh_nghia := pg_get_viewdef('sale_offers'::regclass, true);
  IF position(duoi_tron IN dinh_nghia) > 0 THEN dung := duoi_tron;
  ELSIF position(duoi IN dinh_nghia) > 0 THEN dung := duoi;
  ELSE RAISE EXCEPTION '176-lui: view sale_offers không kết thúc bằng ba cột của 176 — lùi tay';
  END IF;
  CREATE TEMP TABLE lui176_phu ON COMMIT DROP AS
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
  -- DROP VIEW mất theo chú thích và quyền của view (sale_offers và mọi view phụ thuộc): lưu thành lệnh, chạy lại sau khi dựng.
  CREATE TEMP TABLE lui176_kem ON COMMIT DROP AS
  WITH vw AS (
    SELECT oid, ten FROM lui176_phu
    UNION ALL SELECT 'sale_offers'::regclass::oid, 'public.sale_offers'
  )
  SELECT format('COMMENT ON VIEW %s IS %L', vw.ten, d.description) AS lenh
    FROM vw JOIN pg_description d ON d.objoid = vw.oid AND d.classoid = 'pg_class'::regclass AND d.objsubid = 0
  UNION ALL
  SELECT format('COMMENT ON COLUMN %s.%I IS %L', vw.ten, a.attname, d.description)
    FROM vw JOIN pg_description d ON d.objoid = vw.oid AND d.classoid = 'pg_class'::regclass AND d.objsubid > 0
    JOIN pg_attribute a ON a.attrelid = vw.oid AND a.attnum = d.objsubid
   WHERE NOT (vw.oid = 'sale_offers'::regclass
              AND a.attname IN ('original_list_price', 'previous_list_price', 'price_change_timestamp'))
  UNION ALL
  SELECT format('GRANT %s ON %s TO %s%s', x.privilege_type, vw.ten,
                CASE WHEN x.grantee = 0 THEN 'PUBLIC' ELSE quote_ident(pg_get_userbyid(x.grantee)) END,
                CASE WHEN x.is_grantable THEN ' WITH GRANT OPTION' ELSE '' END)
    FROM vw JOIN pg_class c ON c.oid = vw.oid CROSS JOIN LATERAL aclexplode(c.relacl) x
   WHERE x.grantee <> c.relowner;
  IF EXISTS (SELECT 1 FROM pg_class c WHERE c.reloptions IS NOT NULL
              AND (c.oid = 'sale_offers'::regclass OR c.oid IN (SELECT oid FROM lui176_phu))) THEN
    RAISE EXCEPTION '176-lui: có view mang tuỳ chọn (reloptions) — lùi tay';
  END IF;
  IF EXISTS (SELECT 1 FROM lui176_phu WHERE relkind <> 'v') THEN
    RAISE EXCEPTION '176-lui: có đối tượng phụ thuộc sale_offers không phải view thường — lùi tay';
  END IF;
  FOR v IN SELECT * FROM lui176_phu ORDER BY lvl DESC, ten LOOP
    EXECUTE format('DROP VIEW %s', v.ten);
  END LOOP;
  DROP VIEW sale_offers;
  EXECUTE 'CREATE VIEW sale_offers AS ' || replace(dinh_nghia, dung, E'\n   FROM sale_offer_records');
  FOR v IN SELECT * FROM lui176_phu ORDER BY lvl, ten LOOP
    EXECUTE format('CREATE VIEW %s AS %s', v.ten, v.dinh_nghia);
  END LOOP;
  FOR v IN SELECT lenh FROM lui176_kem LOOP
    EXECUTE v.lenh;
  END LOOP;
END $lui$;

CREATE OR REPLACE FUNCTION history_doi_gia()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  INSERT INTO history_transactional (resource_record_key, field_name, previous_value, new_value, change_type)
  VALUES (NEW.offer_id, 'ListPrice', OLD.price_vnd::text, NEW.price_vnd::text, 'price_change');
  RETURN NULL;
END $$;

DROP INDEX IF EXISTS history_transactional_bai_uq;
ALTER TABLE history_transactional DROP COLUMN IF EXISTS originating_system_history_key;
ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS price_change_timestamp;
ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS previous_list_price;
ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS original_list_price;
