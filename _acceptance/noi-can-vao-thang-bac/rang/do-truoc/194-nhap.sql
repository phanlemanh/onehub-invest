-- 194-nhap.sql — bản nháp để ĐO trước khi viết migration 194 (DO5). Không phải migration, chỉ chạy trong giao dịch bị huỷ.
DO $va$
DECLARE
  f  text;
  d  text;
  i  integer;
  cu text[];
  moi text[];
BEGIN
  FOREACH f IN ARRAY ARRAY['unit_data_level()', 'data_level_units()'] LOOP
    d := pg_get_functiondef(f::regprocedure);
    IF f = 'unit_data_level()' THEN
      cu := ARRAY[$q$JOIN units un ON un.unit_key = offer_unit_key(o.offer_id) AND un.status = 'active'$q$];
      moi := ARRAY[$q$JOIN (WITH gc AS MATERIALIZED (SELECT ou.offer_id, ou.unit_key FROM offer_unit ou WHERE ou.muc = 'can')
            SELECT * FROM gc) gc ON gc.offer_id = o.offer_id   -- 194 (DO5): đọc offer_unit một lần cho cả tập
      JOIN units un ON un.unit_key = gc.unit_key AND un.status = 'active'$q$];
    ELSE
      cu := ARRAY[
        $q$WITH dv AS (SELECT offer_id FROM offer_project WHERE status = 'mot_du_an')$q$,
        $q$AND (NOT offer_core_complete(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id)
          OR NOT EXISTS (SELECT 1 FROM units un WHERE un.unit_key = offer_unit_key(o.offer_id) AND un.status = 'active'))$q$,
        $q$FROM unit_data_level() u$q$];
      moi := ARRAY[
        $q$WITH dv AS (SELECT offer_id FROM offer_project WHERE status = 'mot_du_an'),
  can AS MATERIALIZED (SELECT * FROM unit_data_level()),   -- 194 (DO5): tính căn một lần; tin bám đúng danh sách tin của căn
  trong_can AS MATERIALIZED (SELECT unnest(c.offer_ids) AS offer_id FROM can c)$q$,
        $q$AND NOT EXISTS (SELECT 1 FROM trong_can tc WHERE tc.offer_id = o.offer_id)$q$,
        $q$FROM can u$q$];
    END IF;
    FOR i IN 1 .. cardinality(cu) LOOP
      IF (length(d) - length(replace(d, cu[i], ''))) <> length(cu[i]) THEN
        RAISE EXCEPTION '194: đoạn % của % không xuất hiện đúng một lần', i, f;
      END IF;
    END LOOP;
    FOR i IN 1 .. cardinality(cu) LOOP d := replace(d, cu[i], moi[i]); END LOOP;
    EXECUTE d;
  END LOOP;
END $va$;
