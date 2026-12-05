-- 166_gan_tin_bang_tinh_san.sql — NG1 noi-gan-doc-theo-mot-tin: `offer_registry_link` thành BẢNG tính sẵn cùng tên, cùng cột.
-- docs/superpowers/specs/2026-12-04-noi-gan-doc-theo-mot-tin-design.md · _acceptance/noi-gan-doc-theo-mot-tin/ (Mạnh duyệt 05/12)
-- Vì sao: view 148 tính lại nơi gắn của cả ~26 nghìn tin cho mỗi câu đọc, nên trang một tin trên máy thu mất 14,9 s. Câu đọc của
-- app, sync-cloud, data-api giữ nguyên tên `offer_registry_link`; thân 148 sống tiếp dưới tên `v_offer_registry_link` làm nguồn.
-- Làm tươi: `SELECT * FROM lam_tuoi_offer_registry_link()` — ghi chênh lệch (không TRUNCATE), dưới khoá tư vấn, người đọc không bị
-- chặn; chú thích bảng mang giờ làm tươi (tuổi đọc bằng obj_description). Bước `pipeline/lam-tuoi-gan-tin.mjs` đứng đầu cloud-sync.
-- Áp lại được. Áp lại 148 sau migration này phải đổi đích sang `v_offer_registry_link` (pipeline/lib/gan-tin-tinh-san.mjs).
-- Lùi: _acceptance/noi-gan-doc-theo-mot-tin/lui.sql (DROP FUNCTION, DROP TABLE, đổi tên view về). Cloud không đổi: đã là bảng ở đó.

DO $$
BEGIN
  IF (SELECT relkind FROM pg_class WHERE oid = to_regclass('public.offer_registry_link')) = 'v' THEN
    ALTER VIEW offer_registry_link RENAME TO v_offer_registry_link;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS offer_registry_link (LIKE v_offer_registry_link);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'offer_registry_link'::regclass AND contype = 'p') THEN
    ALTER TABLE offer_registry_link ADD PRIMARY KEY (offer_id);
  END IF;
END $$;

CREATE OR REPLACE FUNCTION lam_tuoi_offer_registry_link()
RETURNS TABLE (them int, sua int, xoa int)
LANGUAGE plpgsql AS $$
DECLARE
  id_xoa text[];
  id_chen text[];
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('lam_tuoi_offer_registry_link'));
  DROP TABLE IF EXISTS pg_temp.ng1_moi;
  CREATE TEMP TABLE ng1_moi ON COMMIT DROP AS SELECT * FROM v_offer_registry_link;
  CREATE INDEX ON ng1_moi (offer_id);
  ANALYZE ng1_moi;

  -- Bước một: gỡ dòng của bảng không còn dòng TRÙNG NGUYÊN DÒNG trong bản mới (so ROW … IS NOT DISTINCT FROM: NULL không làm
  -- dòng «khác» mãi). Hai câu riêng: câu chèn phải thấy kết quả câu gỡ.
  WITH d AS (
    DELETE FROM offer_registry_link t
     WHERE NOT EXISTS (SELECT 1 FROM ng1_moi m WHERE m.offer_id = t.offer_id AND ROW(m.*) IS NOT DISTINCT FROM ROW(t.*))
    RETURNING t.offer_id::text AS id)
  SELECT coalesce(array_agg(id), '{}') INTO id_xoa FROM d;

  -- Bước hai: chèn dòng mới mà khoá chưa có (dòng trùng nguyên dòng đã ở yên trong bảng).
  WITH i AS (
    INSERT INTO offer_registry_link
    SELECT m.* FROM ng1_moi m
     WHERE NOT EXISTS (SELECT 1 FROM offer_registry_link t WHERE t.offer_id = m.offer_id)
    RETURNING offer_id::text AS id)
  SELECT coalesce(array_agg(id), '{}') INTO id_chen FROM i;

  sua := cardinality(ARRAY(SELECT unnest(id_xoa) INTERSECT SELECT unnest(id_chen)));
  xoa := cardinality(id_xoa) - sua;
  them := cardinality(id_chen) - sua;

  EXECUTE format('COMMENT ON TABLE offer_registry_link IS %L',
    'nguồn v_offer_registry_link; làm tươi ' || to_char(clock_timestamp() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'));
  RETURN NEXT;
END $$;

COMMENT ON VIEW v_offer_registry_link IS
  'NG1: thân 148 (nơi gắn danh bạ đã phân xử của mỗi tin sống); nguồn làm tươi của bảng offer_registry_link';
COMMENT ON FUNCTION lam_tuoi_offer_registry_link() IS
  'NG1: làm tươi bảng offer_registry_link từ v_offer_registry_link — ghi chênh lệch dưới khoá tư vấn; trả (them, sua, xoa)';

SELECT * FROM lam_tuoi_offer_registry_link();
