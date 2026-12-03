-- 600_data_flow.sql — DF1 `dong-chay-len-cloud`: làm tươi data_flow_snapshot (migration 051), MỘT định nghĩa số
-- «Dòng chảy dữ liệu» cho cả trang máy thu lẫn khối `dataFlow` lên cloud (luật 10, ADR-0014).
-- Chạy mỗi lượt cloud-sync, TRƯỚC push-ops-facts (scripts/cloud-sync.sh). Idempotent: xoá rồi ghi lại đúng ba dòng
-- (7d · 30d · all) trong một giao dịch. Ghi data_flow_snapshot và dòng số mốc S03 của hôm nay; bảng nạp và bảng tin chỉ được đọc.
-- Mốc = now() của lượt làm tươi; ngày theo giờ VN. Phép gộp chuyển nguyên từ getDataFlow (app/src/lib/data-flow-
-- queries.ts) trước DF1: bài thử theo bốn dấu của pipeline/lib/test-posts.mjs (dấu nội dung chép từ NOI_DUNG_SQL, GN5), năm trường lõi của lib/data-level.ts,
-- S06 «đọc được» = min(tin, quảng cáo) (chưa có khoá nối ngược), chuỗi ngày 30 ngày gần nhất cho mọi cửa sổ.
-- Tên không mang tiền tố lược đồ: phép đo chạy tệp này trên lược đồ tạm mà không chạm bảng thật.
-- Mốc «hôm nay» = `now()`; phép đo đặt `SET oneinvest.flow_now = '<ISO>'` trong phiên để ghim ngày (trống → now()).
-- Năm đoạn định nghĩa đứng trong cặp chú thích `/*<<<TÊN*/ … /*TÊN>>>*/` (IS_TEST · COMPLETE · ENRICH · LOCATED_PENDING ·
-- UNIQUE_ID) để bài kiểm rút
-- đúng câu thật thay vì chép tay.
-- DF6 (`bai-nhan-tru-bai-chi-anh`): nhánh của bài S03 (ảnh đã ghép vào tin · Yêu cầu · ảnh chưa ghép) KHÔNG tính ở đây —
-- bộ chạy refresh-data-flow.mjs tính bằng hàm của transform (pipeline/lib/nhanh-bai-s03.mjs), nạp bảng tạm
-- `flow_s03_branch` của phiên rồi bật `oneinvest.flow_branch`. Cờ tắt (600 chạy trần) → khối KHÔNG có ba khoá nhánh, giống
-- hệt khối trước DF6 (trang đọc khoá vắng thành null — normalizeFacts).
-- «Đọc được» thắng mọi nhánh: bài trong post_ids của tin không bao giờ vào nhánh mới.
-- SM1 (`so-so-tren-man-theo-ngay`): mỗi ngày VN một dòng `dq_check_results` (`check_name = 's03-moc-ngay'`), xoá rồi ghi trong CÙNG câu
-- lệnh dựng snapshot nên số mốc và số của màn chặng đọc cùng một ảnh dữ liệu. Bảng chỉ có khoá `id`: khoá advisory của giao dịch giữ
-- «một dòng mỗi ngày» khi hai lượt chạy đồng thời. `facts.milestones` chở 30 ngày gần nhất, tăng dần theo ngày.

CREATE TEMP TABLE IF NOT EXISTS flow_s03_branch (post_id text PRIMARY KEY, branch text NOT NULL);
-- GT7 (`ngan-bai-da-gop`): khoá bản chữ từng bài S03 (normText của bộ đọc, nạp bởi refresh-data-flow.mjs — lib/ban-chu-s03.mjs). Cờ
-- `oneinvest.flow_ban_chu` tắt (600 chạy trần) → khối KHÔNG có khoá `gomTin` (trang đọc khoá vắng thành «chưa tính»).
CREATE TEMP TABLE IF NOT EXISTS flow_s03_ban_chu (post_id text PRIMARY KEY, khoa text NOT NULL);
-- Tên nguồn thật cần che trong tên nhóm/người (bộ nạp đọc `source_registry.real_name`; lược đồ không có sổ → bảng rỗng).
CREATE TEMP TABLE IF NOT EXISTS flow_ten_an (t text NOT NULL);

BEGIN;

SELECT pg_advisory_xact_lock(hashtext('s03-moc-ngay'));

DELETE FROM data_flow_snapshot;

WITH
-- Mốc: ngày VN hôm nay; cửa sổ bắt đầu ngày (hôm nay − n + 1); chuỗi ngày 30 ngày gần nhất.
today AS (
  SELECT (coalesce(nullif(current_setting('oneinvest.flow_now', true), '')::timestamptz, now())
          AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS d
),
win AS (
  SELECT w.time_window, w.n,
         CASE WHEN w.n IS NULL THEN NULL ELSE (SELECT d FROM today) - (w.n - 1) END AS since_day
  FROM (VALUES ('7d', 7), ('30d', 30), ('all', NULL::int)) AS w(time_window, n)
),
series AS (SELECT (SELECT d FROM today) - 29 AS from_day),
src AS (SELECT * FROM (VALUES ('S03', 1), ('S05', 2), ('S06', 3)) AS s(source, ord)),
-- Nhánh bài S03 chỉ có nghĩa khi bộ chạy đã nạp (cờ bật). Nối THẲNG bảng tạm (khoá chính post_id) — bọc nó trong CTE
-- thì planner mất chỉ mục và lặp lồng hàng tỉ dòng (đo 09/11: 1 giây thành hơn 3 phút).
flag AS (SELECT coalesce(current_setting('oneinvest.flow_branch', true), '') = 'on' AS on_),
-- Bài S03/S05: bản chụp mới nhất của mỗi post_id; nguồn theo tác tử; dấu bài thử.
p AS (
  SELECT DISTINCT ON (post_id) post_id, snapshot_id, agent_id, group_name, sender_name, posted_at, text
  FROM stg_zalo_posts
  ORDER BY post_id, captured_at DESC
),
t AS (
  SELECT post_id, posted_at, group_name,
         CASE WHEN agent_id = 'apify-facebook' THEN 'S05' ELSE 'S03' END AS src,
         (/*<<<IS_TEST*/split_part(snapshot_id, '__', 2) ~* '(mock|test|e2e)' OR split_part(snapshot_id, '__', 2) = 'example'
          OR coalesce(agent_id, '') ~* '^(e2e|test|mock)' OR btrim(coalesce(group_name, '')) ~* '^test($|[^[:alpha:]])'
          OR normalize(coalesce(text, ''), NFC) ~* 'trycloudflare\.com|\[tên sàn\]'/*IS_TEST>>>*/) AS is_test
  FROM p
),
used AS (
  SELECT DISTINCT unnest(post_ids) AS post_id, source FROM sale_offers WHERE source IN ('S03', 'S05')
),
link AS (
  SELECT DISTINCT unnest(post_ids) AS post_id, offer_id, source FROM sale_offers WHERE source IN ('S03', 'S05')
),
-- Theo (nguồn, ngày VN) cho mọi thời gian — cửa sổ chỉ là bộ lọc ngày.
posts_daily AS (
  SELECT t.src AS source, (t.posted_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS d,
         count(*) FILTER (WHERE NOT t.is_test) AS received,
         count(*) FILTER (WHERE t.is_test) AS test_rejected,
         count(*) FILTER (WHERE NOT t.is_test AND u.post_id IS NOT NULL) AS readable,
         count(*) FILTER (WHERE NOT t.is_test AND u.post_id IS NULL AND b.branch = 'anh-da-ghep') AS image_merged,
         count(*) FILTER (WHERE NOT t.is_test AND u.post_id IS NULL AND b.branch = 'yeu-cau') AS inquiry,
         count(*) FILTER (WHERE NOT t.is_test AND u.post_id IS NULL AND b.branch = 'anh-chua-ghep') AS image_unmerged,
         -- GT8: rổ hàng, bảng giá quảng cáo (nhanBaiS03) — không thành tin, đếm riêng; bài nằm trong tin cũ vẫn «đọc được».
         count(*) FILTER (WHERE NOT t.is_test AND u.post_id IS NULL AND b.branch = 'ro') AS basket,
         count(*) FILTER (WHERE NOT t.is_test AND u.post_id IS NULL AND b.branch = 'quang-cao') AS ad,
         max(t.posted_at) FILTER (WHERE NOT t.is_test)::text AS latest
  FROM t LEFT JOIN used u ON u.post_id = t.post_id AND u.source = t.src
         LEFT JOIN flow_s03_branch b ON b.post_id = t.post_id AND t.src = 'S03' AND (SELECT on_ FROM flag)
  GROUP BY 1, 2
),
ads_daily AS (
  SELECT 'S06'::text AS source, (list_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS d,
         count(*) AS received, max(list_time)::text AS latest
  FROM stg_chotot_ads GROUP BY 2
),
-- Mức nhận diện của tin (gan-can-dinh-danh-duy-nhat, FRAMING §3.4 viết lại 08/11). Gom cụm: tin nằm trong cụm
-- `properties` có từ hai tin SỐNG (view sale_offers) — cụm một tin không tính. Định vị (B2) và Gắn căn (B3) chỉ tính khi
-- tin khớp một nút của danh bạ; toà, trục, mã căn, số nhà trong chữ tin chỉ là «chờ khớp».
cum AS (
  SELECT po.property_id, count(DISTINCT po.offer_id) AS n
  FROM property_offers po JOIN sale_offers o ON o.offer_id = po.offer_id
  GROUP BY 1
),
-- Định vị CẤP DỰ ÁN (DV7, migration 105): tin có đúng một dự án gốc trong nguồn chung offer_project — cùng nguồn với bậc B2
-- (offer_located, data_level_units). Khớp toà (ON25 `ops-hien-dung-chang-s03`): tin có dòng gắn toà mức toà của bộ ghép toà PL20
-- (view offer_building, migration 117) — cùng điều kiện offer_unit dùng chọn tin mức toà; gắn tới vùng hay xung đột không tính. DB
-- chưa có view thì bộ chạy thay dòng này bằng CTE rỗng (toaKhiCoView, pipeline/lib/than-600.mjs). Gắn căn (ON26
-- `ops-gan-can-s03-doc-offer-unit`): tin có dòng mức căn của bộ gắn trục, căn PL36 (view offer_unit, migration 131 + 138) — tới trục
-- chưa tới căn không tính. Khớp trục (số mốc, ON26): mức trục hoặc căn (cộng dồn như Khớp toà). DB chưa có offer_unit thì bộ chạy
-- thay hai dòng bằng CTE rỗng (canKhiCoView). «Chờ khớp» (locatedPending): tin ghi toà/trục mà chưa khớp toà.
dinh_vi_link AS MATERIALIZED (SELECT offer_id FROM offer_project WHERE status = 'mot_du_an'),
toa_link AS MATERIALIZED (SELECT offer_id FROM offer_building WHERE status = 'gan' AND muc = 'toa'),
gan_can_link AS MATERIALIZED (SELECT offer_id FROM offer_unit WHERE status = 'gan' AND muc = 'can'),
truc_link AS MATERIALIZED (SELECT offer_id FROM offer_unit WHERE status = 'gan' AND muc IN ('truc', 'can')),
muc AS (
  SELECT o.offer_id,
         EXISTS (SELECT 1 FROM property_offers po JOIN cum c ON c.property_id = po.property_id
                 WHERE po.offer_id = o.offer_id AND c.n >= 2) AS clustered,
         EXISTS (SELECT 1 FROM dinh_vi_link l WHERE l.offer_id = o.offer_id) AS located,
         EXISTS (SELECT 1 FROM toa_link l WHERE l.offer_id = o.offer_id) AS toa_khop,
         EXISTS (SELECT 1 FROM gan_can_link l WHERE l.offer_id = o.offer_id) AS unit_linked,
         EXISTS (SELECT 1 FROM truc_link l WHERE l.offer_id = o.offer_id) AS truc_khop,
         coalesce(/*<<<LOCATED_PENDING*/nullif(btrim(o.block_raw), '') IS NOT NULL OR o.unit_number ~* 'xx'/*LOCATED_PENDING>>>*/, false) AS ghi_toa,
         coalesce(/*<<<UNIQUE_ID*/(nullif(btrim(o.block_raw), '') IS NOT NULL AND o.unit_number !~* 'xx'
                   AND o.unit_number NOT IN ('0', '1') AND length(o.unit_number) >= 3)
                  OR (o.street_number NOT IN ('0', '1') AND nullif(btrim(o.street_raw), '') IS NOT NULL
                   AND a.region_type = 'submarket')/*UNIQUE_ID>>>*/, false) AS dinh_danh
  FROM sale_offers o LEFT JOIN areas a ON a.id = o.area_id
  WHERE o.source IN ('S03', 'S05', 'S06')
),
offers_daily AS (
  SELECT o.source, (o.first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS d,
         count(*) AS offers,
         count(*) FILTER (WHERE m.clustered) AS clustered,
         count(*) FILTER (WHERE m.located) AS located,
         count(*) FILTER (WHERE m.unit_linked) AS unit_linked,
         count(*) FILTER (WHERE m.ghi_toa AND NOT m.toa_khop) AS located_pending,
         count(*) FILTER (WHERE m.dinh_danh AND NOT m.unit_linked) AS unique_id_pending,
         count(*) FILTER (WHERE m.located AND NOT m.unit_linked) AS deep_located,
         count(*) FILTER (WHERE m.clustered AND NOT m.located AND NOT m.unit_linked) AS deep_clustered,
         count(*) FILTER (WHERE o.area_id IS NOT NULL) AS with_ward,
         count(*) FILTER (WHERE o.property_type <> 'unknown') AS with_type,
         count(*) FILTER (WHERE o.price_vnd IS NOT NULL AND o.area_m2 IS NOT NULL) AS with_price_area,
         count(*) FILTER (WHERE o.confidence = 'high') AS high_conf,
         count(*) FILTER (WHERE /*<<<COMPLETE*/o.kind IS NOT NULL AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
                          AND o.price_vnd > 0 AND o.area_m2 > 0 AND o.area_id IS NOT NULL/*COMPLETE>>>*/) AS complete,
         count(*) FILTER (WHERE o.kind = 'sale') AS sale,
         count(*) FILTER (WHERE o.kind = 'rent_lt') AS rent_lt
  FROM sale_offers o JOIN muc m USING (offer_id)
  GROUP BY 1, 2
),
-- Tổng theo (cửa sổ, nguồn).
recv AS (
  SELECT w.time_window, x.source,
         sum(x.received) AS received, sum(x.readable) AS readable, sum(x.test_rejected) AS test_rejected, max(x.latest) AS latest,
         sum(x.image_merged) AS image_merged, sum(x.inquiry) AS inquiry, sum(x.image_unmerged) AS image_unmerged,
         sum(x.basket) AS basket, sum(x.ad) AS ad
  FROM win w
  JOIN (
    SELECT source, d, received, readable, test_rejected, latest, image_merged, inquiry, image_unmerged, basket, ad FROM posts_daily
    UNION ALL
    SELECT source, d, received, 0, 0, latest, 0, 0, 0, 0, 0 FROM ads_daily
  ) x ON w.since_day IS NULL OR x.d >= w.since_day
  GROUP BY 1, 2
),
offs AS (
  SELECT w.time_window, o.source,
         sum(o.offers) AS offers, sum(o.clustered) AS clustered, sum(o.located) AS located,
         sum(o.unit_linked) AS unit_linked, sum(o.located_pending) AS located_pending,
         sum(o.unique_id_pending) AS unique_id_pending, sum(o.deep_located) AS deep_located,
         sum(o.deep_clustered) AS deep_clustered, sum(o.with_ward) AS with_ward, sum(o.with_type) AS with_type,
         sum(o.with_price_area) AS with_price_area, sum(o.complete) AS complete, sum(o.high_conf) AS high_conf,
         sum(o.sale) AS sale, sum(o.rent_lt) AS rent_lt
  FROM win w JOIN offers_daily o ON w.since_day IS NULL OR o.d >= w.since_day
  GROUP BY 1, 2
),
sources_by_win AS (
  SELECT w.time_window,
         jsonb_agg(jsonb_build_object(
           'source', s.source,
           'received', coalesce(r.received, 0),
           'readable', CASE WHEN s.source = 'S06' THEN least(coalesce(f.offers, 0), coalesce(r.received, 0))
                            ELSE coalesce(r.readable, 0) END,
           'offers', coalesce(f.offers, 0),
           'clustered', coalesce(f.clustered, 0),
           'located', coalesce(f.located, 0),
           'unitLinked', coalesce(f.unit_linked, 0),
           'locatedPending', coalesce(f.located_pending, 0),
           'uniqueIdPending', coalesce(f.unique_id_pending, 0),
           'deepest', jsonb_build_object('unitLinked', coalesce(f.unit_linked, 0), 'located', coalesce(f.deep_located, 0),
                                         'clustered', coalesce(f.deep_clustered, 0)),
           'testRejected', coalesce(r.test_rejected, 0),
           'withWard', coalesce(f.with_ward, 0),
           'withType', coalesce(f.with_type, 0),
           'withPriceArea', coalesce(f.with_price_area, 0),
           'complete', coalesce(f.complete, 0),
           'highConfidence', coalesce(f.high_conf, 0),
           'latestAt', r.latest,
           'approx', s.source = 'S06'
         ) || CASE WHEN (SELECT on_ FROM flag) THEN jsonb_build_object(
           'imageMerged', coalesce(r.image_merged, 0), 'inquiry', coalesce(r.inquiry, 0),
           'imageUnmerged', coalesce(r.image_unmerged, 0), 'basket', coalesce(r.basket, 0), 'ad', coalesce(r.ad, 0)) ELSE '{}'::jsonb END ORDER BY s.ord) AS sources,
         jsonb_build_object('sale', coalesce(sum(f.sale), 0), 'rentLt', coalesce(sum(f.rent_lt), 0)) AS mix_base
  FROM win w CROSS JOIN src s
  LEFT JOIN recv r ON r.time_window = w.time_window AND r.source = s.source
  LEFT JOIN offs f ON f.time_window = w.time_window AND f.source = s.source
  GROUP BY 1
),
-- Chuỗi 30 ngày theo (nguồn, ngày) — giống nhau ở mọi cửa sổ; chỉ ngày có số.
days_raw AS (
  SELECT source, d, sum(received) AS received, sum(readable) AS readable, sum(offers) AS offers,
         sum(unit_linked) AS unit_linked, sum(image_merged) AS image_merged, sum(inquiry) AS inquiry,
         sum(image_unmerged) AS image_unmerged, sum(basket) AS basket, sum(ad) AS ad
  FROM (
    SELECT source, d, received, readable, 0 AS offers, 0 AS unit_linked, image_merged, inquiry, image_unmerged, basket, ad FROM posts_daily
    UNION ALL
    SELECT source, d, received, 0, 0, 0, 0, 0, 0, 0, 0 FROM ads_daily
    UNION ALL
    SELECT source, d, 0, 0, offers, unit_linked, 0, 0, 0, 0, 0 FROM offers_daily
  ) x
  WHERE d >= (SELECT from_day FROM series)
  GROUP BY 1, 2
),
days_json AS (
  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'source', source, 'day', d::text, 'received', received,
           'readable', CASE WHEN source = 'S06' THEN least(offers, received) ELSE readable END,
           'offers', offers, 'unitLinked', unit_linked
         ) || CASE WHEN (SELECT on_ FROM flag) THEN jsonb_build_object(
           'imageMerged', image_merged, 'inquiry', inquiry, 'imageUnmerged', image_unmerged, 'basket', basket, 'ad', ad) ELSE '{}'::jsonb END
         ORDER BY d, source), '[]'::jsonb) AS days
  FROM days_raw
),
-- Nhóm thu theo cửa sổ (đếm phân biệt nên tính riêng mỗi cửa sổ, không cộng theo ngày).
groups_by_win AS (
  SELECT w.time_window,
         coalesce(jsonb_agg(jsonb_build_object(
           'group', g.g, 'source', g.src, 'received', g.received, 'readable', g.readable, 'offers', g.offers,
           'latestAt', g.latest
         ) || CASE WHEN (SELECT on_ FROM flag) THEN jsonb_build_object(
           'imageMerged', g.image_merged, 'inquiry', g.inquiry, 'imageUnmerged', g.image_unmerged, 'basket', g.basket, 'ad', g.ad) ELSE '{}'::jsonb END ORDER BY g.src, g.g) FILTER (WHERE g.g IS NOT NULL), '[]'::jsonb) AS groups
  FROM win w
  LEFT JOIN LATERAL (
    -- Tên nhóm là tầng C; tên rỗng hay chính là mã nhóm (handler thiếu tên kênh ghi mã vào group_name) gộp vào
    -- «Nhóm chưa có tên» — khối lên cloud không mang mã nhóm (Hỏi-2 27/10, cùng luật khối s03).
    SELECT t.src,
           CASE WHEN btrim(coalesce(t.group_name, '')) = '' OR btrim(t.group_name) ~ '^[0-9]{15,}$'
                     OR btrim(t.group_name) LIKE 'group:%' THEN 'Nhóm chưa có tên'
                ELSE btrim(t.group_name) END AS g,
           count(DISTINCT t.post_id) AS received,
           count(DISTINCT t.post_id) FILTER (WHERE l.offer_id IS NOT NULL) AS readable,
           count(DISTINCT l.offer_id) AS offers,
           max(t.posted_at)::text AS latest,
           count(DISTINCT t.post_id) FILTER (WHERE l.offer_id IS NULL AND b.branch = 'anh-da-ghep') AS image_merged,
           count(DISTINCT t.post_id) FILTER (WHERE l.offer_id IS NULL AND b.branch = 'yeu-cau') AS inquiry,
           count(DISTINCT t.post_id) FILTER (WHERE l.offer_id IS NULL AND b.branch = 'anh-chua-ghep') AS image_unmerged,
           count(DISTINCT t.post_id) FILTER (WHERE l.offer_id IS NULL AND b.branch = 'ro') AS basket,
           count(DISTINCT t.post_id) FILTER (WHERE l.offer_id IS NULL AND b.branch = 'quang-cao') AS ad
    FROM t LEFT JOIN link l ON l.post_id = t.post_id AND l.source = t.src
           LEFT JOIN flow_s03_branch b ON b.post_id = t.post_id AND t.src = 'S03' AND (SELECT on_ FROM flag)
    WHERE NOT t.is_test
      AND (w.since_day IS NULL OR t.posted_at >= (w.since_day::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh'))
    GROUP BY 1, 2
  ) g ON TRUE
  GROUP BY 1
),
short_by_win AS (
  SELECT w.time_window,
         jsonb_build_object(
           'received', (SELECT count(DISTINCT listing_id) FROM stg_abnb_listings
                        WHERE w.since_day IS NULL OR fetched_at >= (w.since_day::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')),
           'stored', count(l.id), 'withWard', count(l.area_id), 'latestAt', max(l.last_seen)::text
         ) AS short_stay
  FROM win w
  LEFT JOIN listings l ON w.since_day IS NULL OR l.last_seen >= w.since_day
  GROUP BY w.time_window, w.since_day
),
enrich AS (SELECT /*<<<ENRICH*/count(*) AS n FROM enrichment_proposals WHERE status = 'queued'/*ENRICH>>>*/),
-- SM1: bốn số mốc của S03 trên tin đang rao. Mỗi tin chỉ giữ một dòng hạng ở cấp mịn nhất, nên «hạng cấp dự án» gồm cả phân khu và toà:
-- đếm đúng cap = 'du_an' thì số sẽ tụt đúng ngày hạng cấp toà ra đời.
moc_hom_nay AS (
  SELECT jsonb_build_object(
           'ngay', (SELECT d FROM today)::text,
           'offers_total', count(*),
           'project_linked', count(*) FILTER (WHERE m.located),
           'building_linked', count(*) FILTER (WHERE m.toa_khop),
           'project_ranked', count(*) FILTER (WHERE r.hang_pct IS NOT NULL AND r.cap IN ('du_an', 'phan_khu', 'toa')),
           'building_ranked', count(*) FILTER (WHERE r.hang_pct IS NOT NULL AND r.cap = 'toa'),
           'stack_linked', count(*) FILTER (WHERE m.truc_khop),
           'unit_linked', count(*) FILTER (WHERE m.unit_linked)
         ) || CASE WHEN (SELECT on_ FROM flag) THEN jsonb_build_object(
           -- GT8: bài rổ hàng, quảng cáo S03 nhận trong ngày (không thành tin).
           'basket', (SELECT coalesce(sum(p.basket), 0) FROM posts_daily p WHERE p.source = 'S03' AND p.d = (SELECT d FROM today)),
           'ad', (SELECT coalesce(sum(p.ad), 0) FROM posts_daily p WHERE p.source = 'S03' AND p.d = (SELECT d FROM today))) ELSE '{}'::jsonb END AS j
  FROM sale_offers o
  JOIN muc m USING (offer_id)
  LEFT JOIN offer_price_rank r ON r.offer_id = o.offer_id
  WHERE o.source = 'S03'
),
-- `detail` của kiểm khác không phải JSON: CASE giữ phép ép kiểu chỉ chạy trên dòng số mốc, thứ tự của AND không được bảo đảm.
moc_da_ghi AS (
  SELECT id, CASE WHEN check_name = 's03-moc-ngay' THEN detail::jsonb END AS j
  FROM dq_check_results
  WHERE check_name = 's03-moc-ngay'
),
moc_xoa AS (
  DELETE FROM dq_check_results x USING moc_da_ghi c
  WHERE x.id = c.id AND c.j ->> 'ngay' = (SELECT d FROM today)::text
),
moc_ghi AS (
  INSERT INTO dq_check_results (check_name, entity, status, detail)
  SELECT 's03-moc-ngay', 'S03', 'pass', j::text FROM moc_hom_nay
),
-- GT7: Gom tin S03 trong 30 ngày VN — theo ngày (bài · tin · bản chữ), theo nhóm, theo người đăng (tên hiển thị `sender_name`, tầng C;
-- không `sender_id`). Bản chữ = (tin, khoá normText). Tên nhóm/người chứa tên nguồn thật (`source_registry.real_name`) về NULL — tầng A
-- không lên cloud qua khối này (AGENTS luật 6); danh sách tên do bộ nạp đổ vào bảng tạm flow_ten_an. Chỉ số đếm và tên; không chữ bài, không SĐT.
gom_flag AS (SELECT coalesce(current_setting('oneinvest.flow_ban_chu', true), '') = 'on' AS on_),
gom_bai AS (
  SELECT o.offer_id, p.post_id, (p.posted_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay, p.group_name, p.sender_name, bc.khoa
  FROM sale_offers o
  CROSS JOIN LATERAL unnest(o.post_ids) AS pid(post_id)
  JOIN p ON p.post_id = pid.post_id
  JOIN flow_s03_ban_chu bc ON bc.post_id = p.post_id
  WHERE o.source = 'S03' AND (SELECT on_ FROM gom_flag)
    AND (p.posted_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= (SELECT d FROM today) - 29
    AND (p.posted_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date <= (SELECT d FROM today)
),
gom_an AS (SELECT lower(t) AS t FROM flow_ten_an WHERE nullif(btrim(t), '') IS NOT NULL),
gom_ngay AS (
  SELECT ngay, count(DISTINCT post_id) AS bai, count(DISTINCT offer_id) AS tin, count(DISTINCT (offer_id, khoa)) AS ban_chu
  FROM gom_bai GROUP BY ngay
),
gom_nhom AS (
  SELECT CASE WHEN EXISTS (SELECT 1 FROM gom_an a WHERE position(a.t IN lower(coalesce(group_name, ''))) > 0) THEN NULL ELSE group_name END AS ten,
         count(DISTINCT post_id) AS bai, count(DISTINCT offer_id) AS tin, count(DISTINCT (offer_id, khoa)) AS ban_chu
  FROM gom_bai GROUP BY group_name ORDER BY 2 DESC, 1 LIMIT 20
),
gom_nguoi AS (
  SELECT CASE WHEN EXISTS (SELECT 1 FROM gom_an a WHERE position(a.t IN lower(coalesce(sender_name, ''))) > 0) THEN NULL ELSE sender_name END AS ten,
         count(DISTINCT post_id) AS bai, count(DISTINCT offer_id) AS tin, count(DISTINCT (offer_id, khoa)) AS ban_chu
  FROM gom_bai GROUP BY sender_name ORDER BY 2 DESC, 1 LIMIT 20
),
gom_json AS (
  SELECT CASE WHEN (SELECT on_ FROM gom_flag) THEN jsonb_build_object('gomTin', jsonb_build_object(
    'ngay', coalesce((SELECT jsonb_agg(jsonb_build_object('ngay', ngay::text, 'bai', bai, 'tin', tin, 'banChu', ban_chu) ORDER BY ngay) FROM gom_ngay), '[]'::jsonb),
    'nhom', coalesce((SELECT jsonb_agg(jsonb_build_object('ten', ten, 'bai', bai, 'tin', tin, 'banChu', ban_chu) ORDER BY bai DESC, ten) FROM gom_nhom), '[]'::jsonb),
    'nguoi', coalesce((SELECT jsonb_agg(jsonb_build_object('ten', ten, 'bai', bai, 'tin', tin, 'banChu', ban_chu) ORDER BY bai DESC, ten) FROM gom_nguoi), '[]'::jsonb)
  )) ELSE '{}'::jsonb END AS j
),
moc_chuoi AS (
  SELECT jsonb_agg(x.j ORDER BY x.j ->> 'ngay') AS items
  FROM (
    SELECT j FROM moc_hom_nay
    UNION ALL
    (SELECT j FROM moc_da_ghi WHERE j ->> 'ngay' < (SELECT d FROM today)::text ORDER BY j ->> 'ngay' DESC LIMIT 29)
  ) x
)
INSERT INTO data_flow_snapshot (time_window, computed_at, facts)
SELECT w.time_window, now(),
       jsonb_build_object(
         'sources', s.sources,
         'days', (SELECT days FROM days_json),
         'groups', g.groups,
         'shortStay', ss.short_stay,
         'mix', s.mix_base || jsonb_build_object('shortStay', ss.short_stay -> 'stored'),
         'enrichPending', (SELECT n FROM enrich),
         'milestones', (SELECT items FROM moc_chuoi)
       ) || (SELECT j FROM gom_json)
FROM win w
JOIN sources_by_win s USING (time_window)
JOIN groups_by_win g USING (time_window)
JOIN short_by_win ss USING (time_window);

COMMIT;
