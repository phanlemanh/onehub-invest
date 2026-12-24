-- dem-doc-lap.sql — DA81: đếm độc lập với mã của lệnh, chỉ đọc. Lần thu S16 mới nhất có thuộc tính → ô cần ghi, ô giữ trống loại nhà, và số trên
-- danh bạ lên cloud. Chỉ in mã trường, đuôi mã dự án và số đếm; không in mã căn, tên nguồn hay tên snapshot.
SET default_transaction_read_only = on;
SET statement_timeout = '100s';
WITH sn AS (
  SELECT s.snapshot_id FROM airbnb_snapshots s
   WHERE EXISTS (SELECT 1 FROM stg_s16_can_chi_tiet x WHERE x.snapshot_id = s.snapshot_id)
   ORDER BY s.collected_at DESC NULLS LAST, s.snapshot_id DESC LIMIT 1
), mh AS MATERIALIZED (SELECT du_an || '/' || ma_can AS k FROM v_s16_can WHERE mo_ho),
nt AS (SELECT c.du_an, upper(btrim(c.ma_can)) AS ma FROM stg_s16_can_chi_tiet c JOIN sn USING (snapshot_id) GROUP BY 1, 2 HAVING count(DISTINCT coalesce(c.toa, '')) > 1),
d AS MATERIALIZED (
  SELECT DISTINCT ON (u.unit_key) u.unit_key, u.building_key, u.status, regexp_replace(c.du_an, '^[a-z0-9]+-', '') AS da, c.height_type AS h, upper(btrim(coalesce(c.property_type, ''))) AS p,
         c.area_using::numeric AS a_dung, c.area_building::numeric AS a_xay, c.bedroom::numeric AS pn, c.bathroom::numeric AS wc,
         upper(btrim(coalesce(CASE c.height_type WHEN 'HIGH_RISE' THEN c.balcony_direction WHEN 'LOW_RISE' THEN c.direction END, ''))) AS hg
    FROM stg_s16_can_chi_tiet c JOIN sn USING (snapshot_id)
    JOIN registry_aliases a ON a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'unt\_%' AND a.value = c.du_an || '/' || upper(btrim(c.ma_can))
    JOIN units u ON u.unit_key = a.object_key
   WHERE NOT EXISTS (SELECT 1 FROM mh WHERE mh.k = a.value) AND NOT EXISTS (SELECT 1 FROM nt WHERE nt.du_an || '/' || nt.ma = a.value)
   ORDER BY u.unit_key, c.dong
), o AS MATERIALIZED (
  SELECT unit_key, 'living_area' AS f, 1 AS n FROM d WHERE a_dung > 0
  UNION ALL SELECT unit_key, CASE h WHEN 'HIGH_RISE' THEN 'building_area_total' ELSE 'lot_size_area' END, 1 FROM d WHERE a_xay > 0 AND h IN ('HIGH_RISE', 'LOW_RISE')
  UNION ALL SELECT unit_key, 'bedrooms', 1 FROM d WHERE pn > 0
  UNION ALL SELECT unit_key, 'bathrooms', 1 FROM d WHERE wc > 0
  UNION ALL SELECT unit_key, 'direction_faces', CASE WHEN hg ~ '^[NSEW]_[NSEW]$' OR hg !~ '_' THEN 1 ELSE 2 END FROM d WHERE hg NOT IN ('', 'OTHER')
  UNION ALL SELECT unit_key, 'property_type', 1 FROM d WHERE p NOT IN ('', 'UNDEF')
), song AS MATERIALIZED (
  SELECT DISTINCT subject_key AS unit_key, field AS f FROM field_assertions
   WHERE resource_name = 'Unit' AND method = 'source_field' AND evidence ->> 'nguon' = 'S16' AND retracted_at IS NULL
), x AS MATERIALIZED (
  SELECT d.unit_key, d.building_key, d.da, d.status, o.f, o.n, s.unit_key IS NOT NULL AS da_ghi, rb.building_key IS NOT NULL AS cloud,
         CASE WHEN o.f = 'property_type' AND s.unit_key IS NULL AND d.h = 'LOW_RISE' AND d.p LIKE '%SHOP%' THEN 'shophouse'
              WHEN o.f = 'property_type' AND s.unit_key IS NULL AND rb.building_key IS NOT NULL AND d.status = 'active'
                   AND d.p IN ('ROW_HOUSE', 'SEMI_DETACHED_VILLA', 'DETACHED_VILLA', 'QUADRUPLE_VILLA') THEN 'khu-thap-tang' END AS giu
    FROM d JOIN o USING (unit_key) LEFT JOIN song s ON s.unit_key = d.unit_key AND s.f = o.f
    LEFT JOIN registry_buildings rb ON rb.building_key = d.building_key
)
SELECT '0 can trong lan thu | da co o S16 | moi', count(DISTINCT unit_key)::text, count(DISTINCT unit_key) FILTER (WHERE da_ghi)::text, count(DISTINCT unit_key) FILTER (WHERE NOT da_ghi)::text FROM x
UNION ALL SELECT '1 dong ghi ' || f, coalesce(sum(n) FILTER (WHERE giu IS NULL), 0)::text, count(*) FILTER (WHERE giu IS NOT NULL)::text, NULL FROM x WHERE NOT da_ghi GROUP BY f
UNION ALL SELECT '2 tong dong ghi | o giu', coalesce(sum(n) FILTER (WHERE giu IS NULL), 0)::text, count(*) FILTER (WHERE giu IS NOT NULL)::text, count(DISTINCT unit_key) FILTER (WHERE giu IS NULL)::text FROM x WHERE NOT da_ghi
UNION ALL SELECT '3 giu ' || giu || ' ' || da, count(*)::text, count(DISTINCT building_key)::text, count(*) FILTER (WHERE cloud)::text FROM x WHERE giu IS NOT NULL GROUP BY giu, da
UNION ALL SELECT '4 can tren cloud co them so', count(DISTINCT unit_key)::text, NULL, NULL FROM x WHERE NOT da_ghi AND cloud AND giu IS NULL AND f IN ('living_area', 'bedrooms', 'bathrooms', 'property_type')
UNION ALL SELECT '5 v_toa_l4 | toa ngoai cloud neu ghi ca loai nha', (SELECT count(*) FROM v_toa_l4)::text, count(DISTINCT building_key)::text, (SELECT count(*) FROM units u WHERE u.building_key IN (SELECT building_key FROM x WHERE giu = 'khu-thap-tang'))::text FROM x WHERE giu = 'khu-thap-tang'
UNION ALL SELECT '6 can theo du an ' || da, count(DISTINCT unit_key)::text, NULL, NULL FROM x WHERE NOT da_ghi GROUP BY da
ORDER BY 1;
