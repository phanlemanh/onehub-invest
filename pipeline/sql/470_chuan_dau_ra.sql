-- 470_chuan_dau_ra.sql — BT21 lệnh kiểm chuẩn đầu ra từng nguồn: số đo «đủ» của từng nguồn, CHỈ ĐỌC (một câu SELECT).
-- $1 = giờ mốc. Trả (code, measure, run_at, value, total):
--   run_at NULL   thước đo theo cửa sổ thời gian, một dòng;
--   run_at có giá trị   thước đo theo lượt thu, mỗi ngày thu (giờ VN) một dòng;
--   total         tổng nguồn công bố (chỉ thước units_vs_published); một dự án không đọc được tổng thì NULL, không đoán.
-- Mức nằm ở scripts/chuan-dau-ra/muc-chuan.json; tên thước ở đó phải là một tên ở đây. Bên đọc duy nhất: scripts/chuan-dau-ra/.
-- Tuổi tính theo GIỜ THU (airbnb_snapshots.collected_at), không theo giờ nạp, cùng luật với scripts/lib/freshness.mjs.
WITH ban AS (
  SELECT snapshot_id, city, source, collected_at FROM airbnb_snapshots WHERE collected_at <= $1::timestamptz
),
-- Lượt thu của nguồn kho theo ngày VN. Đi từ bản thu chứ không từ bảng nạp: lượt nạp 0 dòng phải ra 0, không biến mất.
luot_kho AS (
  SELECT r.code, b.snapshot_id, b.collected_at, (b.collected_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS ngay
    FROM source_registry r JOIN ban b ON b.source = ANY (r.source_ids)
   WHERE r.code IN ('S08', 'S10')
),
s09_ban AS (
  SELECT d.snapshot_id, b.collected_at FROM stg_s09_danh_ba d JOIN ban b USING (snapshot_id)
   WHERE d.kind = 'quy-can' ORDER BY b.collected_at DESC, d.snapshot_id DESC LIMIT 1
),
-- Tổng đọc từ phản hồi của nguồn (payload.meta.total), không từ meta.tongNguon: bộ thu ghi 0 vào đó khi trang lỗi hay phản hồi thiếu tổng.
-- Căn đếm theo id riêng biệt, như v_s09_db_quy_can_doi_soat (130).
s09_trang AS (
  SELECT d.meta ->> 'duAnId' AS du_an, jsonb_typeof(d.payload -> 'data') = 'array' AS doc_duoc, d.payload
    FROM stg_s09_danh_ba d JOIN s09_ban USING (snapshot_id) WHERE d.kind = 'quy-can'
),
s09_can AS (
  SELECT t.du_an, count(DISTINCT c ->> 'id') AS can FROM s09_trang t
   CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN t.doc_duoc THEN t.payload -> 'data' ELSE '[]'::jsonb END) c GROUP BY t.du_an
),
s09_du_an AS (
  SELECT t.du_an, max((t.payload -> 'meta' ->> 'total')::numeric) FILTER (WHERE t.doc_duoc) AS tong, coalesce(max(k.can), 0) AS can
    FROM s09_trang t LEFT JOIN s09_can k ON k.du_an IS NOT DISTINCT FROM t.du_an GROUP BY t.du_an
)
SELECT 'S01' AS code, 'listings_seen_35d' AS measure, NULL::timestamptz AS run_at, count(DISTINCT x.listing_id)::float8 AS value, NULL::float8 AS total
  FROM (SELECT listing_id, snapshot_id FROM stg_abnb_listings UNION ALL SELECT listing_id, snapshot_id FROM stg_abnb_discovery) x
  JOIN ban b USING (snapshot_id) WHERE b.collected_at > $1::timestamptz - interval '35 days'
UNION ALL
SELECT 'S02', 'markets_updated_8d', NULL, count(DISTINCT airdna_id)::float8, NULL
  FROM airdna_markets WHERE captured_at > $1::timestamptz - interval '8 days' AND captured_at <= $1::timestamptz
UNION ALL
SELECT 'S03', 'new_offers_per_day_7d', NULL, round(count(*) / 7.0, 1)::float8, NULL
  FROM sale_offers WHERE source = 'S03' AND first_seen > $1::timestamptz - interval '7 days' AND first_seen <= $1::timestamptz
UNION ALL
-- «vn-<tp>» và «<tp>» là một vùng, như gopThanhPho() của bộ đo độ tươi
SELECT 'S06', 'regions_36h', NULL, count(DISTINCT regexp_replace(b.city, '^vn-(?=.)', ''))::float8, NULL
  FROM stg_chotot_ads a JOIN ban b USING (snapshot_id) WHERE b.collected_at > $1::timestamptz - interval '36 hours'
UNION ALL
SELECT 'S06', 'sale_ads_36h', NULL, count(*)::float8, NULL
  FROM stg_chotot_ads a JOIN ban b USING (snapshot_id) WHERE a.ad_type = 's' AND b.collected_at > $1::timestamptz - interval '36 hours'
UNION ALL
SELECT 'S08', 'units_per_run', max(l.collected_at), count(DISTINCT i.source_id)::float8, NULL
  FROM luot_kho l LEFT JOIN stg_s08_inventory i USING (snapshot_id) WHERE l.code = 'S08' GROUP BY l.ngay
UNION ALL
-- least(): dự án thừa căn không bù được cho dự án thiếu
SELECT 'S09', 'units_vs_published', (SELECT collected_at FROM s09_ban), sum(least(can, tong))::float8,
       CASE WHEN bool_or(tong IS NULL) THEN NULL ELSE sum(tong)::float8 END
  FROM s09_du_an
UNION ALL
SELECT 'S10', 'projects_per_run', max(l.collected_at), count(DISTINCT t.project_id)::float8, NULL
  FROM luot_kho l LEFT JOIN stg_s10_stock t USING (snapshot_id) WHERE l.code = 'S10' GROUP BY l.ngay
ORDER BY 1, 2, 3 DESC NULLS LAST
