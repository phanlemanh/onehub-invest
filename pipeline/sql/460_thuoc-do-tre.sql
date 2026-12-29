-- 460_thuoc-do-tre.sql — TT1: độ trễ «đăng → hiện trên Invest» theo nguồn × ngày đăng (giờ VN). CHỈ ĐỌC.
-- Không thuộc lượt chạy 4xx nào: chỉ scripts/thuoc-dang-den-invest.mjs đọc tệp này, chạy trong giao dịch READ ONLY.
-- Thiết kế: docs/superpowers/specs/2026-11-30-thuoc-dang-den-invest-theo-nguon-design.md §2, §5.
--
-- Tham số (lệnh truyền; hằng số VISIBLE đọc từ app/src/lib/offers-filters.ts và vocab.generated.ts, không chép tay):
--   $1  jsonb   mảng lượt sync [[bat_dau ISO, xong ISO], …], chỉ từ dòng «sync xong <ISO> (run <UTC>-…)»
--   $2  date    từ ngày đăng (VN), $3 date tới ngày đăng (VN), lấy cả hai đầu
--   $4  text    KIND.sale            $5  text    KIND.rent_lt         $6  text    PROPERTY_TYPE.unknown
--   $7  numeric OFFER_SALE_MIN_VND   $8  numeric OFFER_RENT_MIN_VND   $9  numeric OFFER_RENT_MAX_VND
--   $10 int     OFFER_RECENT_DAYS    $11 text[]  OFFER_PORTAL_SOURCES (nguồn có quyền tin rao ở cổng, sổ quyền BT11)
--   $12 jsonb   mảng lượt đẩy riêng tin S03 đã xong [[bat_dau ISO, xong ISO, [mã tin đã gửi]], …] (PL22); không có thì []
--
-- Ba mốc của một tin:
--   dang      S06: stg_chotot_ads.list_time; S03: bài sớm nhất trong post_ids (tin gộp từ nhiều bài lấy bài sớm nhất)
--   san_sang  dữ kiện trường đầu tiên của tin (S06 theo mã tin, S03 theo mọi bài trong post_ids). Nhãn offer của đọc gộp KHÔNG
--             vào mốc: lời Mạnh «TT1: bỏ nhãn đọc gộp khỏi mốc hiện S03» 2026-12-05T10:58Z.
--             Tin S03 thiếu m² chỉ hiện nhờ dải diện tích (GC3, view offer_area_band): mốc muộn hơn giữa dữ kiện đầu tiên và dữ
--             kiện dải ĐẦU TIÊN, kể cả dòng dải đã rút (HT86, Mạnh duyệt 23/12). Tin có m² không xét dải.
--             Thước vòng phút BT22 (461) lấy dữ kiện đầu tiên cho mọi tin, nên hai thước khác mốc ở tin chỉ có dải.
--   hien      giờ xong của lượt sync đầu tiên có giờ bắt đầu ≥ san_sang; tin S03 lấy giờ sớm hơn giữa lượt ấy và lượt đẩy riêng đầu
--             tiên bắt đầu ≥ san_sang CÓ gửi đúng tin này (PL22 AC-9)
-- Phần chiếu của s06, s03, t là chữ BT22 vá để lấy từng tin (scripts/thuoc-vong-phut); đổi chữ thì ca E2 của BT22 đỏ.
-- Tin đạt VISIBLE: có hien → vào n và phân vị; có san_sang mà chưa có lượt → cho_sync; thiếu san_sang → thieu_moc.
-- ket_30: tin S03 đạt VISIBLE, vào máy quá 30 phút mà chưa có hien (gồm cả thiếu mốc). S06 để trống: thước S06 không đổi.
-- Tin không đạt VISIBLE → chua_hien (đếm riêng, không vào phân vị).
WITH runs AS (
  SELECT (r->>0)::timestamptz AS bat_dau, (r->>1)::timestamptz AS xong
  FROM jsonb_array_elements($1::jsonb) r
),
ung_vien AS (
  -- offer_id chỉ để nối mốc dải và cho test so từng tin với cổng; câu cuối không trả nó ra
  SELECT o.offer_id, o.source AS nguon, o.originating_system_key AS osk, o.post_ids,
    coalesce(o.area_m2, 0) <= 0 AS thieu_m2,
    coalesce(
      o.kind IN ($4, $5)
      AND o.property_type IS NOT NULL AND o.property_type <> $6
      AND o.price_vnd > 0
      AND (o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))
      AND o.area_id IS NOT NULL
      AND (o.kind <> $4 OR o.price_vnd >= $7)
      AND (o.kind <> $5 OR (o.price_vnd >= $8 AND o.price_vnd < $9))
      AND o.source = ANY($11::text[])
      AND o.last_seen >= now() - make_interval(days => $10),
      false) AS hien_duoc
  FROM sale_offers o
  -- first_seen ≥ giờ đăng, nên lọc trước theo first_seen không bỏ sót tin đăng trong cửa sổ
  WHERE o.source IN ('S03', 'S06')
    AND o.first_seen >= ($2::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
),
-- Mốc dải đọc một lượt trên cả bảng: dòng đã rút không nằm trong index subject_key, dò từng tin là quét bảng mỗi tin.
moc_dai AS MATERIALIZED (
  SELECT f.subject_key, min(f.created_at) AS luc
  FROM field_assertions f
  WHERE f.field = 'living_area' AND f.rule_id IN ('dtsr-truc', 'dtsr-toa', 'dtsr-phan-khu') AND f.value_low IS NOT NULL
  GROUP BY f.subject_key
),
dai AS (
  SELECT u.offer_id, min(d.luc) AS luc
  FROM ung_vien u
  CROSS JOIN LATERAL unnest(u.post_ids) AS p(post_id)
  JOIN moc_dai d ON d.subject_key = 'S03:' || p.post_id
  WHERE u.nguon = 'S03' AND u.hien_duoc AND u.thieu_m2
  GROUP BY u.offer_id
),
-- Lượt đẩy riêng gom theo tin, để nối một lần thay vì dò cả nhật ký cho từng tin.
rieng AS (
  SELECT g.ma, array_agg(d.bat_dau ORDER BY d.bat_dau, d.xong) AS bat_dau, array_agg(d.xong ORDER BY d.bat_dau, d.xong) AS xong
  FROM (
    SELECT (r->>0)::timestamptz AS bat_dau, (r->>1)::timestamptz AS xong, r->2 AS gui
    FROM jsonb_array_elements($12::jsonb) r
  ) d
  CROSS JOIN LATERAL jsonb_array_elements_text(d.gui) AS g(ma)
  GROUP BY g.ma
),
-- Mã tin trong hai CTE dưới mang tên `ma`, không phải `offer_id`: test của TT1 và BT22 vá thêm cột offer_id vào ba phần chiếu.
s06 AS (
  SELECT u.nguon, u.hien_duoc, c.dang, fa.san_sang, u.offer_id AS ma
  FROM ung_vien u
  CROSS JOIN LATERAL (
    SELECT min(a.list_time) AS dang FROM stg_chotot_ads a
    WHERE a.list_id = CASE WHEN u.osk ~ '^[0-9]{1,18}$' THEN u.osk::bigint END
  ) c
  LEFT JOIN LATERAL (
    SELECT min(f.created_at) AS san_sang FROM field_assertions f
    WHERE u.hien_duoc AND f.subject_key = 'S06:' || u.osk AND f.retracted_at IS NULL
  ) fa ON true
  WHERE u.nguon = 'S06'
),
s03 AS (
  SELECT u.nguon, u.hien_duoc, p.dang, fa.fa AS san_sang, u.offer_id AS ma
  FROM ung_vien u
  CROSS JOIN LATERAL (
    SELECT min(z.posted_at) AS dang FROM stg_zalo_posts z WHERE z.post_id = ANY(u.post_ids)
  ) p
  LEFT JOIN dai ON dai.offer_id = u.offer_id
  LEFT JOIN LATERAL (
    SELECT CASE WHEN u.thieu_m2 THEN greatest(min(f.created_at), dai.luc) ELSE min(f.created_at) END AS fa
    FROM field_assertions f
    WHERE u.hien_duoc AND f.retracted_at IS NULL
      AND f.subject_key = ANY(ARRAY(SELECT 'S03:' || x FROM unnest(u.post_ids) x))
  ) fa ON true
  WHERE u.nguon = 'S03'
),
t AS (
  SELECT m.nguon, m.hien_duoc, m.dang, m.san_sang,
    (m.dang AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay,
    CASE WHEN m.hien_duoc AND m.san_sang IS NOT NULL THEN least(
      (SELECT r.xong FROM runs r WHERE r.bat_dau >= m.san_sang ORDER BY r.bat_dau LIMIT 1),
      (SELECT x.xong FROM unnest(d.bat_dau, d.xong) AS x(bat_dau, xong) WHERE x.bat_dau >= m.san_sang ORDER BY x.bat_dau, x.xong LIMIT 1)
    ) END AS hien
  FROM (SELECT * FROM s06 UNION ALL SELECT * FROM s03) m
  LEFT JOIN rieng d ON m.nguon = 'S03' AND d.ma = m.ma
  WHERE (m.dang AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN $2::date AND $3::date
)
SELECT nguon, to_char(ngay, 'YYYY-MM-DD') AS ngay,
  count(*) FILTER (WHERE hien IS NOT NULL)::int AS n,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM hien - dang) / 60) FILTER (WHERE hien IS NOT NULL) AS p50,
  percentile_cont(0.9) WITHIN GROUP (ORDER BY extract(epoch FROM hien - dang) / 60) FILTER (WHERE hien IS NOT NULL) AS p90,
  percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM san_sang - dang) / 60) FILTER (WHERE hien IS NOT NULL) AS p50_san_sang,
  count(*) FILTER (WHERE hien_duoc AND san_sang IS NOT NULL AND hien IS NULL)::int AS cho_sync,
  count(*) FILTER (WHERE hien_duoc AND san_sang IS NULL)::int AS thieu_moc,
  count(*) FILTER (WHERE NOT hien_duoc)::int AS chua_hien,
  CASE WHEN nguon = 'S03' THEN count(*) FILTER (WHERE hien_duoc AND hien IS NULL AND dang < now() - interval '30 minutes')::int END AS ket_30
FROM t
GROUP BY nguon, ngay
ORDER BY nguon, ngay
