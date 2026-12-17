-- 430_party_activity_stats.sql — NG1 tong-hop-theo-nguoi: hai câu SELECT THUẦN (không ghi) cho bảng party_activity_stats và
-- party_activity_weeks (migration 151). Người gọi: pipeline/lib/tong-hop-nguoi.mjs bọc INSERT … SELECT theo tên cột, thêm as_of và
-- run_id, trong một giao dịch có khoá tư vấn. Tham số: $1::date = as_of (ngày VN của lượt); câu weeks không dùng tham số.
-- Hai câu ngăn bằng dòng đánh dấu `-- @cau stats` / `-- @cau weeks` (tong-hop-nguoi.mjs tách theo dòng này; mỗi câu một dấu).
-- Thiết kế: docs/superpowers/specs/2026-12-01-tong-hop-theo-nguoi-design.md («Nghĩa chốt», luật hoà, tiem-nang-v1).
-- Nghĩa chốt:
--   người cuối  = parties.status <> 'merged'; tin của người cuối = tin của mọi người mà chuỗi merged_into (mọi bậc) dẫn về nó.
--   tin         = bản ghi sale_offer_records khớp khoá vai sống <S0x>:<originating_system_key>, gồm bản ghi nghỉ; mỗi bản ghi
--                 đếm một lần mỗi người cuối; khoá tin của nhiều người đếm cho mỗi người (không chia).
--   tin sống    = retired_at IS NULL (gồm mọi offer_status); riêng n_offers_active chỉ offer_status = 'active'.
--   30 ngày     = first_seen theo ngày VN trong (as_of − 30, as_of]; tuần = date_trunc('week', first_seen giờ VN);
--   13 tuần     = tuần VN chứa as_of và 12 tuần trước. Tin mới (30 ngày, tuần) tính mọi bản ghi, sống hay nghỉ.
--   có giá      = price_vnd > 0.
--   liên hệ     = xac_minh (bí danh sdt sống trên một người của chuỗi) · suy_ra (chỉ có tin mang seller_phone) · khong.

-- @cau stats
WITH RECURSIVE
-- Chuỗi gộp: mỗi người (cuối hay đã gộp) nối về người cuối; đi xuống từ người cuối qua merged_into.
chuoi (party_key, final_key) AS (
  SELECT party_key, party_key FROM parties WHERE status <> 'merged'
  UNION ALL
  SELECT p.party_key, ch.final_key FROM parties p JOIN chuoi ch ON p.merged_into = ch.party_key WHERE p.status = 'merged'
),
-- (người cuối, bản ghi tin) không trùng: vai sống của mọi người trong chuỗi, khoá tin tách thành nguồn + khoá gốc.
tin_cua AS (
  SELECT DISTINCT ch.final_key AS party_key, o.offer_id
    FROM party_roles r
    JOIN chuoi ch ON ch.party_key = r.party_key
    JOIN sale_offer_records o ON o.source = left(r.subject_key, 3) AND o.originating_system_key = substr(r.subject_key, 5)
   WHERE r.retracted_at IS NULL
),
tin AS (
  SELECT t.party_key, o.offer_id, o.kind, o.price_vnd, o.area_id, o.first_seen, o.last_seen, o.offer_status, o.seller_phone,
         o.retired_at IS NULL                                                AS song,
         (o.first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date                AS ngay_vn,
         date_trunc('week', o.first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS tuan
    FROM tin_cua t JOIN sale_offer_records o ON o.offer_id = t.offer_id
),
dem AS (
  SELECT party_key,
         count(*) FILTER (WHERE song AND offer_status = 'active')                  AS n_offers_active,
         count(*) FILTER (WHERE song AND offer_status <> 'active')                 AS n_offers_unknown,
         count(*) FILTER (WHERE NOT song)                                          AS n_offers_retired,
         count(*) FILTER (WHERE song AND kind = 'sale')                            AS n_sale_active,
         count(*) FILTER (WHERE song AND kind = 'rent_lt')                         AS n_rent_active,
         count(*) FILTER (WHERE ngay_vn > $1::date - 30 AND ngay_vn <= $1::date)   AS n_offers_new_30d,
         min(first_seen)                                                           AS first_seen,
         max(last_seen)                                                            AS last_seen,
         bool_or(nullif(btrim(seller_phone), '') IS NOT NULL)                      AS co_so_tren_tin
    FROM tin GROUP BY party_key
),
-- Khoảng giá: tin sống có giá, tách bán / thuê; cực trị không kéo p25–p75.
gia AS (SELECT party_key, kind, price_vnd FROM tin WHERE song AND price_vnd > 0),
phan_vi AS (
  SELECT party_key,
         percentile_cont(0.25) WITHIN GROUP (ORDER BY price_vnd) FILTER (WHERE kind = 'sale')    AS sale_price_p25,
         percentile_cont(0.5)  WITHIN GROUP (ORDER BY price_vnd) FILTER (WHERE kind = 'sale')    AS sale_price_p50,
         percentile_cont(0.75) WITHIN GROUP (ORDER BY price_vnd) FILTER (WHERE kind = 'sale')    AS sale_price_p75,
         percentile_cont(0.25) WITHIN GROUP (ORDER BY price_vnd) FILTER (WHERE kind = 'rent_lt') AS rent_price_p25,
         percentile_cont(0.5)  WITHIN GROUP (ORDER BY price_vnd) FILTER (WHERE kind = 'rent_lt') AS rent_price_p50,
         percentile_cont(0.75) WITHIN GROUP (ORDER BY price_vnd) FILTER (WHERE kind = 'rent_lt') AS rent_price_p75
    FROM gia GROUP BY party_key
),
-- Khu chính: phường nhiều tin sống nhất → last_seen mới nhất → area_id nhỏ nhất. Tin không phường không tính.
khu AS (
  SELECT party_key, area_id, count(*) AS n, max(last_seen) AS moi_nhat
    FROM tin WHERE song AND area_id IS NOT NULL GROUP BY party_key, area_id
),
khu_chinh AS (
  SELECT DISTINCT ON (party_key) party_key, area_id, n FROM khu ORDER BY party_key, n DESC, moi_nhat DESC, area_id
),
so_khu AS (SELECT party_key, count(*) AS n_areas FROM khu GROUP BY party_key),
-- Dự án chính: chỉ dòng offer_project một dự án (xung đột không tính); cùng luật hoà, khoá nhỏ nhất là id nút nhỏ nhất.
du_an_tin AS MATERIALIZED (SELECT offer_id, project_node_id FROM offer_project WHERE status = 'mot_du_an'),
du_an AS (
  SELECT t.party_key, d.project_node_id, count(*) AS n, max(t.last_seen) AS moi_nhat
    FROM tin t JOIN du_an_tin d ON d.offer_id = t.offer_id
   WHERE t.song GROUP BY t.party_key, d.project_node_id
),
du_an_chinh AS (
  SELECT DISTINCT ON (party_key) party_key, project_node_id, n FROM du_an
   ORDER BY party_key, n DESC, moi_nhat DESC, project_node_id
),
so_du_an AS (SELECT party_key, count(*) AS n_projects FROM du_an GROUP BY party_key),
-- Tuần hoạt động: tuần VN có tin mới, trong tuần chứa as_of và 12 tuần trước.
tuan AS (
  SELECT DISTINCT party_key, tuan FROM tin
   WHERE tuan BETWEEN date_trunc('week', $1::date::timestamp)::date - 84 AND date_trunc('week', $1::date::timestamp)::date
),
so_tuan AS (SELECT party_key, count(*) AS active_weeks_13 FROM tuan GROUP BY party_key),
-- Liên hệ xác minh: bí danh sdt sống trên bất kỳ người nào của chuỗi.
co_sdt AS (
  SELECT DISTINCT ch.final_key AS party_key
    FROM chuoi ch JOIN registry_aliases a ON a.object_key = ch.party_key AND a.kind = 'sdt' AND a.retired_at IS NULL
),
nguoi AS (
  SELECT p.party_key, p.source,
         coalesce(d.n_offers_active, 0)   AS n_offers_active,
         coalesce(d.n_offers_unknown, 0)  AS n_offers_unknown,
         coalesce(d.n_offers_retired, 0)  AS n_offers_retired,
         coalesce(d.n_sale_active, 0)     AS n_sale_active,
         coalesce(d.n_rent_active, 0)     AS n_rent_active,
         coalesce(d.n_offers_new_30d, 0)  AS n_offers_new_30d,
         d.first_seen, d.last_seen,
         kc.area_id AS main_area_id, kc.n AS main_area_offers, sk.n_areas,
         dc.project_node_id AS main_project_node_id, dc.n AS main_project_offers, sd.n_projects,
         g.sale_price_p25, g.sale_price_p50, g.sale_price_p75, g.rent_price_p25, g.rent_price_p50, g.rent_price_p75,
         coalesce(st.active_weeks_13, 0)  AS active_weeks_13,
         CASE WHEN cs.party_key IS NOT NULL THEN 'xac_minh' WHEN d.co_so_tren_tin THEN 'suy_ra' ELSE 'khong' END AS contact_level
    FROM parties p
    LEFT JOIN dem d          ON d.party_key = p.party_key
    LEFT JOIN khu_chinh kc   ON kc.party_key = p.party_key
    LEFT JOIN so_khu sk      ON sk.party_key = p.party_key
    LEFT JOIN du_an_chinh dc ON dc.party_key = p.party_key
    LEFT JOIN so_du_an sd    ON sd.party_key = p.party_key
    LEFT JOIN phan_vi g      ON g.party_key = p.party_key
    LEFT JOIN so_tuan st     ON st.party_key = p.party_key
    LEFT JOIN co_sdt cs      ON cs.party_key = p.party_key
   WHERE p.status <> 'merged'
),
-- tiem-nang-v1 (Hỏi-1): hoạt động = 0,5·min(1, tin mới 30 ngày/10) + 0,5·tuần có tin mới/13; liên hệ 1 · 0,5 · 0.
-- Không thành phần khu hay dự án: trọng số khu/dự án của đợt mời là việc của NG3 lúc lọc (mục 66 câu 2).
diem AS (
  SELECT n.*,
         0.5 * least(1, n.n_offers_new_30d / 10.0) + 0.5 * n.active_weeks_13 / 13.0                    AS hoat_dong,
         CASE n.contact_level WHEN 'xac_minh' THEN 1.0 WHEN 'suy_ra' THEN 0.5 ELSE 0.0 END             AS lien_he
    FROM nguoi n
)
SELECT party_key,
       source,
       n_offers_active::int      AS n_offers_active,
       n_offers_unknown::int     AS n_offers_unknown,
       n_offers_retired::int     AS n_offers_retired,
       n_sale_active::int        AS n_sale_active,
       n_rent_active::int        AS n_rent_active,
       n_offers_new_30d::int     AS n_offers_new_30d,
       first_seen,
       last_seen,
       main_area_id,
       main_area_offers::int     AS main_area_offers,
       n_areas::int              AS n_areas,
       main_project_node_id::bigint AS main_project_node_id,
       main_project_offers::int  AS main_project_offers,
       n_projects::int           AS n_projects,
       sale_price_p25::numeric   AS sale_price_p25,
       sale_price_p50::numeric   AS sale_price_p50,
       sale_price_p75::numeric   AS sale_price_p75,
       rent_price_p25::numeric   AS rent_price_p25,
       rent_price_p50::numeric   AS rent_price_p50,
       rent_price_p75::numeric   AS rent_price_p75,
       active_weeks_13::int      AS active_weeks_13,
       contact_level,
       round(0.6 * hoat_dong + 0.4 * lien_he, 3) AS potential_score,
       jsonb_build_object(
         'luat', 'tiem-nang-v1', 'evidence_tier', 'inferred', 'method', 'e1_rule',
         'hoat_dong', round(hoat_dong, 4), 'lien_he', lien_he,
         'n_offers_new_30d', n_offers_new_30d, 'active_weeks_13', active_weeks_13, 'contact_level', contact_level
       ) AS potential_evidence
  FROM diem
 ORDER BY party_key;

-- @cau weeks
WITH RECURSIVE
chuoi (party_key, final_key) AS (
  SELECT party_key, party_key FROM parties WHERE status <> 'merged'
  UNION ALL
  SELECT p.party_key, ch.final_key FROM parties p JOIN chuoi ch ON p.merged_into = ch.party_key WHERE p.status = 'merged'
),
tin_cua AS (
  SELECT DISTINCT ch.final_key AS party_key, o.offer_id
    FROM party_roles r
    JOIN chuoi ch ON ch.party_key = r.party_key
    JOIN sale_offer_records o ON o.source = left(r.subject_key, 3) AND o.originating_system_key = substr(r.subject_key, 5)
   WHERE r.retracted_at IS NULL
),
tin AS (
  SELECT t.party_key, o.kind, date_trunc('week', o.first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS tuan
    FROM tin_cua t JOIN sale_offer_records o ON o.offer_id = t.offer_id
)
SELECT party_key,
       tuan                                            AS week_start,
       count(*)::int                                   AS n_new_offers,
       (count(*) FILTER (WHERE kind = 'sale'))::int    AS n_new_sale,
       (count(*) FILTER (WHERE kind = 'rent_lt'))::int AS n_new_rent
  FROM tin
 GROUP BY party_key, tuan
 ORDER BY party_key, tuan;
