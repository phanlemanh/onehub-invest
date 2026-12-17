-- dem-doc-lap.sql — NG1 tong-hop-theo-nguoi (AC-9, E9; ca đối chiếu trong pipeline/tests/tong-hop-nguoi.itest.mjs): phép đếm ĐỘC
-- LẬP của bảng tổng hợp theo người, viết lại từ design doc («Nghĩa chốt», luật hoà, tiem-nang-v1), KHÔNG đọc hay gọi
-- pipeline/sql/430_party_activity_stats.sql. Chỉ đọc; chạy được bằng psql (PGOPTIONS default_transaction_read_only=on) và bằng pg.
-- Mốc lượt: tham số phiên `ng1.as_of` (ngày VN 'YYYY-MM-DD'; psql: SET ng1.as_of = '2026-12-01'; pg: set_config('ng1.as_of', …,
-- true)); trống thì lấy ngày VN hiện tại. Hai câu, ngăn bằng dòng `-- @cau nguoi` / `-- @cau tuan`.
-- Cách viết khác 430 có chủ đích:
--   chuỗi gộp đi NGƯỢC (từ mỗi người lần merged_into lên tới người không merged), 430 đi xuôi từ người cuối;
--   nối tin bằng chuỗi ghép source || ':' || originating_system_key = subject_key, 430 tách khoá vai;
--   cửa sổ 30 ngày so mốc timestamptz [as_of − 29 00:00 VN, as_of + 1 00:00 VN), 430 so ngày VN;
--   tuần = ngày VN trừ (isodow − 1), 430 dùng date_trunc;
--   khu/dự án chính bằng row_number trên nhóm, 430 dùng DISTINCT ON; phân vị bằng percentile_cont mảng.
-- Đầu ra câu nguoi: một dòng mỗi người cuối, cùng tên cột với party_activity_stats (trừ potential_evidence, as_of, run_id) và
-- thêm hoat_dong (round 4), lien_he để so thành phần của potential_evidence. Câu tuan: một dòng mỗi (người cuối, tuần có tin mới).

-- @cau nguoi
WITH RECURSIVE
moc AS (
  SELECT coalesce(nullif(current_setting('ng1.as_of', true), ''),
                  to_char(now() AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD'))::date AS d
),
len (k, dinh, buoc) AS (
  SELECT party_key, party_key, 0 FROM parties
  UNION ALL
  SELECT l.k, p.merged_into, l.buoc + 1
    FROM len l JOIN parties p ON p.party_key = l.dinh
   WHERE p.status = 'merged' AND l.buoc < 64
),
ve AS (SELECT l.k, l.dinh AS cuoi FROM len l JOIN parties p ON p.party_key = l.dinh WHERE p.status <> 'merged'),
vai AS (SELECT ve.cuoi, r.subject_key FROM party_roles r JOIN ve ON ve.k = r.party_key WHERE r.retracted_at IS NULL),
ban_ghi AS (
  SELECT DISTINCT v.cuoi, o.offer_id, o.kind, o.price_vnd, o.area_id, o.first_seen, o.last_seen, o.offer_status, o.retired_at,
         o.seller_phone
    FROM vai v JOIN sale_offer_records o ON o.source || ':' || o.originating_system_key = v.subject_key
),
dem AS (
  SELECT b.cuoi,
         sum(CASE WHEN b.retired_at IS NULL AND b.offer_status = 'active' THEN 1 ELSE 0 END)                AS n_offers_active,
         sum(CASE WHEN b.retired_at IS NULL AND b.offer_status IS DISTINCT FROM 'active' THEN 1 ELSE 0 END) AS n_offers_unknown,
         sum(CASE WHEN b.retired_at IS NOT NULL THEN 1 ELSE 0 END)                                         AS n_offers_retired,
         sum(CASE WHEN b.retired_at IS NULL AND b.kind = 'sale' THEN 1 ELSE 0 END)                         AS n_sale_active,
         sum(CASE WHEN b.retired_at IS NULL AND b.kind = 'rent_lt' THEN 1 ELSE 0 END)                      AS n_rent_active,
         sum(CASE WHEN b.first_seen >= ((m.d - 29)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
                   AND b.first_seen < ((m.d + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') THEN 1 ELSE 0 END) AS n_offers_new_30d,
         min(b.first_seen) AS first_seen,
         max(b.last_seen)  AS last_seen,
         max(CASE WHEN coalesce(btrim(b.seller_phone), '') <> '' THEN 1 ELSE 0 END) AS co_so
    FROM ban_ghi b CROSS JOIN moc m
   GROUP BY b.cuoi
),
gia_ban AS (
  SELECT cuoi, percentile_cont(ARRAY[0.25, 0.5, 0.75]) WITHIN GROUP (ORDER BY price_vnd) AS p
    FROM ban_ghi WHERE retired_at IS NULL AND kind = 'sale' AND price_vnd > 0 GROUP BY cuoi
),
gia_thue AS (
  SELECT cuoi, percentile_cont(ARRAY[0.25, 0.5, 0.75]) WITHIN GROUP (ORDER BY price_vnd) AS p
    FROM ban_ghi WHERE retired_at IS NULL AND kind = 'rent_lt' AND price_vnd > 0 GROUP BY cuoi
),
khu AS (
  SELECT cuoi, area_id, count(*) AS n,
         row_number() OVER (PARTITION BY cuoi ORDER BY count(*) DESC, max(last_seen) DESC, area_id) AS hang,
         count(*) OVER (PARTITION BY cuoi) AS so_khu
    FROM ban_ghi WHERE retired_at IS NULL AND area_id IS NOT NULL
   GROUP BY cuoi, area_id
),
du_an AS (
  SELECT b.cuoi, op.project_node_id, count(*) AS n,
         row_number() OVER (PARTITION BY b.cuoi ORDER BY count(*) DESC, max(b.last_seen) DESC, op.project_node_id) AS hang,
         count(*) OVER (PARTITION BY b.cuoi) AS so_du_an
    FROM ban_ghi b JOIN offer_project op ON op.offer_id = b.offer_id
   WHERE b.retired_at IS NULL AND op.status = 'mot_du_an'
   GROUP BY b.cuoi, op.project_node_id
),
tuan AS (
  SELECT DISTINCT cuoi,
         (first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
           - (extract(isodow FROM first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::int - 1) AS thu_hai
    FROM ban_ghi
),
tuan13 AS (
  SELECT t.cuoi, count(*) AS n
    FROM tuan t CROSS JOIN moc m
   WHERE t.thu_hai >= m.d - (extract(isodow FROM m.d)::int - 1) - 84
     AND t.thu_hai <= m.d - (extract(isodow FROM m.d)::int - 1)
   GROUP BY t.cuoi
),
xac_minh AS (
  SELECT DISTINCT ve.cuoi FROM registry_aliases a JOIN ve ON ve.k = a.object_key WHERE a.kind = 'sdt' AND a.retired_at IS NULL
),
nguoi AS (
  SELECT p.party_key, p.source,
         coalesce(d.n_offers_active, 0)::int  AS n_offers_active,
         coalesce(d.n_offers_unknown, 0)::int AS n_offers_unknown,
         coalesce(d.n_offers_retired, 0)::int AS n_offers_retired,
         coalesce(d.n_sale_active, 0)::int    AS n_sale_active,
         coalesce(d.n_rent_active, 0)::int    AS n_rent_active,
         coalesce(d.n_offers_new_30d, 0)::int AS n_offers_new_30d,
         d.first_seen, d.last_seen,
         k.area_id AS main_area_id, k.n::int AS main_area_offers, k.so_khu::int AS n_areas,
         da.project_node_id::bigint AS main_project_node_id, da.n::int AS main_project_offers, da.so_du_an::int AS n_projects,
         gb.p[1] AS sale_price_p25, gb.p[2] AS sale_price_p50, gb.p[3] AS sale_price_p75,
         gt.p[1] AS rent_price_p25, gt.p[2] AS rent_price_p50, gt.p[3] AS rent_price_p75,
         coalesce(t.n, 0)::int AS active_weeks_13,
         CASE WHEN x.cuoi IS NOT NULL THEN 'xac_minh' WHEN d.co_so = 1 THEN 'suy_ra' ELSE 'khong' END AS contact_level
    FROM parties p
    LEFT JOIN dem d       ON d.cuoi = p.party_key
    LEFT JOIN khu k       ON k.cuoi = p.party_key AND k.hang = 1
    LEFT JOIN du_an da    ON da.cuoi = p.party_key AND da.hang = 1
    LEFT JOIN gia_ban gb  ON gb.cuoi = p.party_key
    LEFT JOIN gia_thue gt ON gt.cuoi = p.party_key
    LEFT JOIN tuan13 t    ON t.cuoi = p.party_key
    LEFT JOIN xac_minh x  ON x.cuoi = p.party_key
   WHERE p.status <> 'merged'
),
thanh_phan AS (
  SELECT n.*,
         0.5 * (CASE WHEN n.n_offers_new_30d >= 10 THEN 1 ELSE n.n_offers_new_30d / 10.0 END)
           + 0.5 * (n.active_weeks_13 / 13.0) AS hd,
         CASE WHEN n.contact_level = 'xac_minh' THEN 1 WHEN n.contact_level = 'suy_ra' THEN 0.5 ELSE 0 END AS lh
    FROM nguoi n
)
SELECT party_key, source, n_offers_active, n_offers_unknown, n_offers_retired, n_sale_active, n_rent_active, n_offers_new_30d,
       first_seen, last_seen, main_area_id, main_area_offers, n_areas, main_project_node_id, main_project_offers, n_projects,
       sale_price_p25, sale_price_p50, sale_price_p75, rent_price_p25, rent_price_p50, rent_price_p75,
       active_weeks_13, contact_level,
       round(0.6 * hd + 0.4 * lh, 3) AS potential_score,
       round(hd, 4)                  AS hoat_dong,
       lh                            AS lien_he
  FROM thanh_phan
 ORDER BY party_key;

-- @cau tuan
WITH RECURSIVE
len (k, dinh, buoc) AS (
  SELECT party_key, party_key, 0 FROM parties
  UNION ALL
  SELECT l.k, p.merged_into, l.buoc + 1
    FROM len l JOIN parties p ON p.party_key = l.dinh
   WHERE p.status = 'merged' AND l.buoc < 64
),
ve AS (SELECT l.k, l.dinh AS cuoi FROM len l JOIN parties p ON p.party_key = l.dinh WHERE p.status <> 'merged'),
ban_ghi AS (
  SELECT DISTINCT ve.cuoi, o.offer_id, o.kind, o.first_seen
    FROM party_roles r
    JOIN ve ON ve.k = r.party_key
    JOIN sale_offer_records o ON o.source || ':' || o.originating_system_key = r.subject_key
   WHERE r.retracted_at IS NULL
)
SELECT cuoi AS party_key,
       (first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date
         - (extract(isodow FROM first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::int - 1) AS week_start,
       count(*)::int                                            AS n_new_offers,
       sum(CASE WHEN kind = 'sale' THEN 1 ELSE 0 END)::int      AS n_new_sale,
       sum(CASE WHEN kind = 'rent_lt' THEN 1 ELSE 0 END)::int   AS n_new_rent
  FROM ban_ghi
 GROUP BY 1, 2
 ORDER BY 1, 2;
