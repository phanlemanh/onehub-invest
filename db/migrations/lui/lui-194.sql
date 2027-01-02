-- lui-194.sql — lùi 194_noi_can_vao_thang_bac.sql: thay ngược đúng bốn đoạn trên thân đang chạy của unit_data_level() và data_level_units(),
-- trả offer_unit_key(text) về không có chú thích như trước 194. Không đụng bảng; dòng ops_audit của lần áp ở lại làm dấu vết.
-- Chạy tay, một giao dịch. Hàm không có dấu 194 thì bỏ qua; đoạn cần thay vắng hay có hơn một lần thì dừng, không đổi gì.
BEGIN;
SET LOCAL lock_timeout = '5s';

DO $lui$
DECLARE
  ham  text[] := ARRAY['unit_data_level()', 'data_level_units()'];
  than text[] := '{}';
  cu   text[];
  moi  text[];
  d    text;
  i    integer;
  k    integer;
  lan  integer;
BEGIN
  FOR k IN 1 .. 2 LOOP
    d := pg_get_functiondef(ham[k]::regprocedure);
    IF position('194 (DO5)' IN d) = 0 THEN
      than := than || NULL::text;
      CONTINUE;
    END IF;
    IF k = 1 THEN
      moi := ARRAY[$q$JOIN units un ON un.unit_key = offer_unit_key(o.offer_id) AND un.status = 'active'$q$];
      cu := ARRAY[$q$JOIN (WITH gc AS MATERIALIZED (SELECT ou.offer_id, ou.unit_key FROM offer_unit ou WHERE ou.muc = 'can')
            SELECT * FROM gc) gc ON gc.offer_id = o.offer_id   -- 194 (DO5): đọc offer_unit một lần cho cả tập
      JOIN units un ON un.unit_key = gc.unit_key AND un.status = 'active'$q$];
    ELSE
      moi := ARRAY[
        $q$WITH dv AS (SELECT offer_id FROM offer_project WHERE status = 'mot_du_an')$q$,
        $q$AND (NOT offer_core_complete(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id)
          OR NOT EXISTS (SELECT 1 FROM units un WHERE un.unit_key = offer_unit_key(o.offer_id) AND un.status = 'active'))$q$,
        $q$FROM unit_data_level() u$q$];
      cu := ARRAY[
        $q$WITH dv AS (SELECT offer_id FROM offer_project WHERE status = 'mot_du_an'),
  can AS MATERIALIZED (SELECT * FROM unit_data_level()),   -- 194 (DO5): tính căn một lần; tin bám đúng danh sách tin của căn
  trong_can AS MATERIALIZED (SELECT unnest(c.offer_ids) AS offer_id FROM can c)$q$,
        $q$AND NOT EXISTS (SELECT 1 FROM trong_can tc WHERE tc.offer_id = o.offer_id)$q$,
        $q$FROM can u$q$];
    END IF;
    FOR i IN 1 .. cardinality(cu) LOOP
      lan := (length(d) - length(replace(d, cu[i], ''))) / length(cu[i]);
      IF lan <> 1 THEN
        RAISE EXCEPTION 'lui-194: đoạn % cần thay trong % xuất hiện % lần, phải đúng một lần — dừng, không đổi gì', i, ham[k], lan;
      END IF;
    END LOOP;
    FOR i IN 1 .. cardinality(cu) LOOP
      d := replace(d, cu[i], moi[i]);
    END LOOP;
    than := than || d;
  END LOOP;
  FOR k IN 1 .. 2 LOOP
    IF than[k] IS NOT NULL THEN EXECUTE than[k]; END IF;
  END LOOP;
END $lui$;

DO $lui$
BEGIN
  IF obj_description('offer_unit_key(text)'::regprocedure, 'pg_proc') LIKE '194 (DO5)%' THEN
    COMMENT ON FUNCTION offer_unit_key(text) IS NULL;
  END IF;
END $lui$;

COMMIT;
