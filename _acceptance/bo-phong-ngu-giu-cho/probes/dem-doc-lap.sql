-- dem-doc-lap.sql — DA84: đếm dòng phòng ngủ S16 đang sống ở căn mà nguồn chỉ ghi số giữ chỗ. SQL viết riêng, không gọi mã của lệnh, CHỈ ĐỌC.
-- Ra: 1|dự án|cao thấp tầng|mã kiểu nhà|số dòng sẽ rút · 2|tổng · 3|số căn ấy đang có phòng ngủ ở bản chiếu lên cloud. Không in mã căn, tên nguồn.
-- Dùng cho may-thu.mjs trên bản chép và cho người áp trên DB máy thu (ap.md mục 2, mục 5).
WITH
-- <GC> may-thu.mjs lấy nguyên đoạn này để biết căn nào thuộc diện giữ chỗ
ma_moi AS MATERIALIZED (
  SELECT DISTINCT ON (x.du_an || '/' || upper(btrim(x.ma_can))) x.du_an || '/' || upper(btrim(x.ma_can)) AS ma, x.du_an, x.height_type, x.house_style, s.collected_at
    FROM stg_s16_can_chi_tiet x JOIN airbnb_snapshots s ON s.snapshot_id = x.snapshot_id
   WHERE s.collected_at IS NOT NULL
   ORDER BY x.du_an || '/' || upper(btrim(x.ma_can)), s.collected_at DESC, s.snapshot_id DESC, x.dong
), can_moi AS MATERIALIZED (
  SELECT DISTINCT ON (a.object_key) a.object_key AS unit_key, regexp_replace(m.du_an, '^[a-z0-9]+-', '') AS du_an,
         coalesce(nullif(m.height_type, ''), 'không rõ') AS cao, coalesce(nullif(m.house_style, ''), 'trống') AS kieu
    FROM registry_aliases a JOIN ma_moi m ON m.ma = a.value
   WHERE a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.object_key LIKE 'unt\_%'
     AND NOT EXISTS (SELECT 1 FROM v_s16_can v WHERE v.mo_ho AND v.du_an || '/' || v.ma_can = a.value)
   ORDER BY a.object_key, m.collected_at DESC, m.ma
), giu_cho AS MATERIALIZED (
  SELECT * FROM can_moi WHERE NOT (cao = 'HIGH_RISE' AND (upper(kieu) LIKE '%BEDROOM%' OR upper(kieu) LIKE '%STUDIO%'))
)
-- </GC>
, dong AS MATERIALIZED (
  SELECT g.* FROM giu_cho g JOIN field_assertions f ON f.subject_key = g.unit_key AND f.resource_name = 'Unit' AND f.field = 'bedrooms'
   WHERE f.method = 'source_field' AND f.evidence ->> 'nguon' = 'S16' AND f.retracted_at IS NULL
)
SELECT * FROM (
  SELECT '1' AS muc, du_an, cao, kieu, count(*) AS n FROM dong GROUP BY 2, 3, 4
  UNION ALL SELECT '2', '', '', '', count(*) FROM dong
  UNION ALL SELECT '3', '', '', '', count(*) FROM giu_cho g JOIN registry_units r ON r.unit_key = g.unit_key AND r.bedrooms IS NOT NULL
) z ORDER BY muc, n DESC, du_an, cao, kieu;
