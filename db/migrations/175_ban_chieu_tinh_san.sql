-- 175_ban_chieu_tinh_san.sql — DN8 sửa đồng bộ danh bạ (danh-ba-len-cloud-sua-dong-bo): bốn bảng chiếu danh bạ tính sẵn trên máy thu.
-- Thiết kế: docs/superpowers/specs/2026-12-17-danh-ba-len-cloud-sua-dong-bo-design.md · hồ sơ _acceptance/danh-ba-len-cloud-sua-dong-bo/
--
-- Lượt áp 16/12 của DN4 hỏng vì bốn view chiếu của 173/174 tính lúc đọc quá chậm: pha đọc của sync-cloud quá trần 1.500 s. Migration
-- này giữ nguyên TÊN bốn đối tượng sync và data-api đọc, nhưng đổi chúng thành BẢNG trên máy thu:
--   registry_building_names · registry_units · registry_code_hashes · registry_building_listing_counts
-- Thân tính của 173/174 sống tiếp dưới tên view tính v_chieu_building_names, v_chieu_units, v_chieu_code_hashes,
-- v_chieu_listing_counts (chỉ máy thu; định nghĩa để so trong test, không ai đọc lúc chạy). registry_buildings giữ là view.
--
--   danh_ba_chieu_phien    — một dòng: lần làm tươi cuối (lam_luc, giay, so_dong theo bảng) và khoa_kiem = HMAC của một chuỗi hằng
--                            bằng khoá (dấu khoá, không lộ khoá; test chỉ làm tươi lại khi khoá thử đổi).
--   lam_tuoi_ban_chieu()   — dựng bốn bảng <tên>_moi từ view tính (mã băm tính từ bảng căn vừa dựng, không tính lại thuộc tính căn),
--                            rồi trong lock_timeout 5 s đổi tên bảng đang dùng thành <tên>_cu, bảng mới thành tên thật, xoá _cu.
--                            Không TRUNCATE, không DELETE trên bảng đang có người đọc. Một giao dịch: hỏng ở đâu thì lùi trọn.
--                            Khoá HMAC vắng → lỗi gọi tên onehub.danh_ba_khoa. Hai lượt chồng nhau → lượt sau lỗi «đang có lượt làm
--                            tươi khác». GUC thử onehub.chieu_cho_truoc_doi_ten (giây) chèn một quãng chờ giữa pha dựng và pha đổi tên.
--
-- KHÔNG sync cloud: danh_ba_chieu_phien, bốn view v_chieu_* (không vào FILL). Cloud đã có bốn bảng cùng tên từ 16/12.
-- Áp lại được: đổi tên view chỉ khi đối tượng còn là view; CREATE TABLE IF NOT EXISTS; CREATE OR REPLACE.
-- Sau 175, KHÔNG áp lại 173/174 (CREATE OR REPLACE VIEW trên một bảng là lỗi) — pipeline/lib/ap-danh-ba-cloud.mjs bỏ qua chúng.
-- Lùi: DROP FUNCTION IF EXISTS lam_tuoi_ban_chieu(); DROP TABLE IF EXISTS danh_ba_chieu_phien, registry_building_names,
--      registry_units, registry_code_hashes, registry_building_listing_counts; DROP VIEW IF EXISTS v_chieu_listing_counts,
--      v_chieu_code_hashes, v_chieu_units, v_chieu_building_names; rồi lùi 174, 173 theo hồ sơ áp.

DO $$
DECLARE
  cap text[];
BEGIN
  FOREACH cap SLICE 1 IN ARRAY ARRAY[
    ARRAY['registry_building_names', 'v_chieu_building_names'],
    ARRAY['registry_units', 'v_chieu_units'],
    ARRAY['registry_code_hashes', 'v_chieu_code_hashes'],
    ARRAY['registry_building_listing_counts', 'v_chieu_listing_counts']]
  LOOP
    IF EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
                WHERE n.nspname = 'public' AND c.relname = cap[1] AND c.relkind = 'v') THEN
      EXECUTE format('ALTER VIEW public.%I RENAME TO %I', cap[1], cap[2]);
    END IF;
  END LOOP;
END $$;

-- Thân 174, đọc view tính căn (đổi tên ở trên đã giữ phụ thuộc theo OID; câu này để tệp tự đủ khi áp lại).
CREATE OR REPLACE VIEW v_chieu_code_hashes AS
WITH k AS (SELECT nullif(current_setting('onehub.danh_ba_khoa', true), '') AS khoa),
     ma AS (
       SELECT a.object_key, a.object_key AS building_key, a.value, true AS co_can
         FROM registry_aliases a
         JOIN registry_buildings rb ON rb.building_key = a.object_key
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
       UNION ALL
       SELECT a.object_key, ru.building_key, a.value, true
         FROM registry_aliases a
         JOIN v_chieu_units ru ON ru.unit_key = a.object_key AND ru.status = 'active'
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
       UNION ALL
       SELECT a.object_key, s.building_key, a.value, true
         FROM registry_aliases a
         JOIN stacks s ON s.stack_key = a.object_key AND s.status = 'active'
         JOIN registry_buildings rb ON rb.building_key = s.building_key
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
       UNION ALL
       SELECT a.object_key, NULL::text, regexp_replace(btrim(a.value), '^du_an/', '', 'i'), false
         FROM registry_aliases a
         JOIN asset_nodes n ON a.object_key = 'node:' || n.id
        WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
          AND n.node_type IN ('project', 'subzone')
          AND btrim(regexp_replace(btrim(a.value), '^du_an/', '', 'i')) <> '')
SELECT DISTINCT
       encode(hmac(upper(btrim(ma.value)), k.khoa, 'sha256'), 'hex') AS code_hmac,
       CASE WHEN ma.co_can AND btrim(split_part(ma.value, '/', 2)) <> ''
            THEN encode(hmac(upper(btrim(split_part(ma.value, '/', 2))), k.khoa, 'sha256'), 'hex') END AS unit_code_hmac,
       ma.object_key, ma.building_key
  FROM ma CROSS JOIN k
;

-- Bốn bảng: kiểu cột chép đúng view tính; khoá chính như bảng cloud (docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql).
CREATE TABLE IF NOT EXISTS registry_building_names AS SELECT * FROM v_chieu_building_names WITH NO DATA;
CREATE TABLE IF NOT EXISTS registry_units AS SELECT * FROM v_chieu_units WITH NO DATA;
CREATE TABLE IF NOT EXISTS registry_code_hashes AS SELECT * FROM v_chieu_code_hashes WITH NO DATA;
CREATE TABLE IF NOT EXISTS registry_building_listing_counts AS SELECT * FROM v_chieu_listing_counts WITH NO DATA;

DO $$
DECLARE
  cap text[];
BEGIN
  FOREACH cap SLICE 1 IN ARRAY ARRAY[
    ARRAY['registry_building_names', 'building_key, name'],
    ARRAY['registry_units', 'unit_key'],
    ARRAY['registry_code_hashes', 'code_hmac, object_key'],
    ARRAY['registry_building_listing_counts', 'building_key']]
  LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = ('public.' || cap[1])::regclass AND contype = 'p') THEN
      EXECUTE format('ALTER TABLE public.%I ADD CONSTRAINT %I PRIMARY KEY (%s)', cap[1], cap[1] || '_pkey', cap[2]);
    END IF;
  END LOOP;
END $$;

CREATE TABLE IF NOT EXISTS danh_ba_chieu_phien (
  id        boolean PRIMARY KEY DEFAULT true CHECK (id),
  lam_luc   timestamptz NOT NULL,
  giay      numeric NOT NULL,
  so_dong   jsonb NOT NULL,
  khoa_kiem text NOT NULL
);

CREATE OR REPLACE FUNCTION lam_tuoi_ban_chieu() RETURNS jsonb
LANGUAGE plpgsql AS $fn$
DECLARE
  v_khoa text := nullif(current_setting('onehub.danh_ba_khoa', true), '');
  v_cho  numeric := coalesce(nullif(current_setting('onehub.chieu_cho_truoc_doi_ten', true), '')::numeric, 0);
  v_t0   timestamptz := clock_timestamp();
  v_bang text[] := ARRAY['registry_building_names', 'registry_units', 'registry_code_hashes', 'registry_building_listing_counts'];
  v_t    text;
  v_n    bigint;
  v_so   jsonb := '{}'::jsonb;
  v_giay numeric;
BEGIN
  IF v_khoa IS NULL THEN
    RAISE EXCEPTION 'lam_tuoi_ban_chieu: thiếu khoá HMAC — đặt GUC onehub.danh_ba_khoa trước khi làm tươi';
  END IF;
  IF NOT pg_try_advisory_xact_lock(hashtext('lam_tuoi_ban_chieu')) THEN
    RAISE EXCEPTION 'lam_tuoi_ban_chieu: đang có lượt làm tươi khác';
  END IF;

  -- Pha dựng: chỉ đọc bảng gốc qua view tính, không đụng bốn bảng đang có người đọc.
  DROP TABLE IF EXISTS registry_building_names_moi, registry_units_moi, registry_code_hashes_moi,
                       registry_building_listing_counts_moi;
  CREATE TABLE registry_building_names_moi AS SELECT * FROM v_chieu_building_names;
  ALTER TABLE registry_building_names_moi ADD CONSTRAINT registry_building_names_moi_pkey PRIMARY KEY (building_key, name);
  CREATE TABLE registry_units_moi AS SELECT * FROM v_chieu_units;
  ALTER TABLE registry_units_moi ADD CONSTRAINT registry_units_moi_pkey PRIMARY KEY (unit_key);
  -- Mã băm: thân v_chieu_code_hashes, nhánh căn nối BẢNG căn vừa dựng (bỏ lần tính thuộc tính căn thứ hai).
  CREATE TABLE registry_code_hashes_moi AS
  WITH ma AS (
         SELECT a.object_key, a.object_key AS building_key, a.value, true AS co_can
           FROM registry_aliases a
           JOIN registry_buildings rb ON rb.building_key = a.object_key
          WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
         UNION ALL
         SELECT a.object_key, ru.building_key, a.value, true
           FROM registry_aliases a
           JOIN registry_units_moi ru ON ru.unit_key = a.object_key AND ru.status = 'active'
          WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
         UNION ALL
         SELECT a.object_key, s.building_key, a.value, true
           FROM registry_aliases a
           JOIN stacks s ON s.stack_key = a.object_key AND s.status = 'active'
           JOIN registry_buildings rb ON rb.building_key = s.building_key
          WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
         UNION ALL
         SELECT a.object_key, NULL::text, regexp_replace(btrim(a.value), '^du_an/', '', 'i'), false
           FROM registry_aliases a
           JOIN asset_nodes nd ON a.object_key = 'node:' || nd.id
          WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.source ~ '^S[0-9]{2}$'
            AND nd.node_type IN ('project', 'subzone')
            AND btrim(regexp_replace(btrim(a.value), '^du_an/', '', 'i')) <> '')
  SELECT DISTINCT
         encode(hmac(upper(btrim(ma.value)), k.khoa, 'sha256'), 'hex') AS code_hmac,
         CASE WHEN ma.co_can AND btrim(split_part(ma.value, '/', 2)) <> ''
              THEN encode(hmac(upper(btrim(split_part(ma.value, '/', 2))), k.khoa, 'sha256'), 'hex') END AS unit_code_hmac,
         ma.object_key, ma.building_key
    FROM ma CROSS JOIN (SELECT nullif(current_setting('onehub.danh_ba_khoa', true), '') AS khoa) k;
  ALTER TABLE registry_code_hashes_moi ADD CONSTRAINT registry_code_hashes_moi_pkey PRIMARY KEY (code_hmac, object_key);
  CREATE TABLE registry_building_listing_counts_moi AS SELECT * FROM v_chieu_listing_counts;
  ALTER TABLE registry_building_listing_counts_moi ADD CONSTRAINT registry_building_listing_counts_moi_pkey PRIMARY KEY (building_key);

  IF v_cho > 0 THEN
    PERFORM pg_sleep(v_cho);
  END IF;

  -- Pha đổi tên: khoá AccessExclusive chỉ giữ từ lệnh đổi tên đầu tới COMMIT; người đọc giữ bảng quá 5 s → lỗi, lùi trọn.
  PERFORM set_config('lock_timeout', '5s', true);
  FOREACH v_t IN ARRAY v_bang LOOP
    EXECUTE format('ALTER TABLE public.%I RENAME TO %I', v_t, v_t || '_cu');
    EXECUTE format('ALTER TABLE public.%I RENAME TO %I', v_t || '_moi', v_t);
    EXECUTE format('DROP TABLE public.%I', v_t || '_cu');
    EXECUTE format('ALTER INDEX public.%I RENAME TO %I', v_t || '_moi_pkey', v_t || '_pkey');
    EXECUTE format('SELECT count(*) FROM public.%I', v_t) INTO v_n;
    v_so := v_so || jsonb_build_object(v_t, v_n);
  END LOOP;

  v_giay := round(extract(epoch FROM clock_timestamp() - v_t0)::numeric, 1);
  INSERT INTO danh_ba_chieu_phien (id, lam_luc, giay, so_dong, khoa_kiem)
  VALUES (true, now(), v_giay, v_so, encode(hmac('dn8-khoa-kiem', v_khoa, 'sha256'), 'hex'))
  ON CONFLICT (id) DO UPDATE
    SET lam_luc = EXCLUDED.lam_luc, giay = EXCLUDED.giay, so_dong = EXCLUDED.so_dong, khoa_kiem = EXCLUDED.khoa_kiem;
  RETURN jsonb_build_object('lam_luc', now(), 'giay', v_giay, 'so_dong', v_so);
END
$fn$;

COMMENT ON VIEW v_chieu_building_names IS 'DN8: thân tính của bảng chiếu registry_building_names (173); chỉ máy thu, không lên cloud';
COMMENT ON VIEW v_chieu_units IS 'DN8: thân tính của bảng chiếu registry_units (173); chỉ máy thu, không lên cloud';
COMMENT ON VIEW v_chieu_code_hashes IS 'DN8: thân tính của bảng chiếu registry_code_hashes (174); chỉ máy thu, không lên cloud';
COMMENT ON VIEW v_chieu_listing_counts IS 'DN8: thân tính của bảng chiếu registry_building_listing_counts (173); chỉ máy thu';
COMMENT ON TABLE registry_building_names IS 'DN8: bảng chiếu tính sẵn, làm tươi bằng lam_tuoi_ban_chieu(); sync-cloud chép trọn';
COMMENT ON TABLE registry_units IS 'DN8: bảng chiếu tính sẵn, làm tươi bằng lam_tuoi_ban_chieu(); sync-cloud chép trọn';
COMMENT ON TABLE registry_code_hashes IS 'DN8: bảng chiếu tính sẵn (HMAC, không mã chữ rõ), làm tươi bằng lam_tuoi_ban_chieu()';
COMMENT ON TABLE registry_building_listing_counts IS 'DN8: bảng chiếu tính sẵn, làm tươi bằng lam_tuoi_ban_chieu(); sync-cloud chép trọn';
COMMENT ON TABLE danh_ba_chieu_phien IS 'DN8: lần làm tươi bản chiếu cuối; chỉ máy thu, không lên cloud';
COMMENT ON FUNCTION lam_tuoi_ban_chieu() IS 'DN8: dựng bốn bảng chiếu mới rồi đổi tên trong lock_timeout 5 s; khoá GUC onehub.danh_ba_khoa';
