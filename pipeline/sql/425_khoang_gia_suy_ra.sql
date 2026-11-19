-- 425_khoang_gia_suy_ra.sql — CG16 khoang-gia-m2-suy-ra: khoảng giá/m² suy ra cho tin thiếu m² vào offer_inferred_price_range (121).
-- Chạy bởi pipeline/xep-hang-gia.mjs cùng giao dịch SAU 422, 421, 423 (bảng đã xoá trọn), chỉ khi DB có view offer_project (105),
-- bảng project_area_band (106) và bảng 121. $1 = run_id · $2 = công tắc nhãn (boolean).
-- Luật (docs/superpowers/specs/2026-11-19-khoang-gia-m2-suy-ra-design.md §2; Hỏi-6, Hỏi-7 Mạnh duyệt 19/11):
--   · tin vào: tin bán mà 422 ghi ly_do = 'thieu-gia', hay tin thuê không có m² thật; cộng căn hộ, một dự án (mot_du_an), có PN,
--     giá > 0, có dải dự án × PN với p10 > 0. Tin có area_m2 > 0 không bao giờ có dòng.
--   · khoảng: giá ÷ p90 (đầu rẻ) và giá ÷ p10 (đầu đắt).
--   · nhóm so (chỉ tin bán): nhóm cấp dự án × PN đã chấm trong offer_price_rank (thuoc gia-m2, cùng loại, bán, pn_nhom = PN của
--     tin) — dựng từ tin có m² thật. Không có nhóm × PN thì không nhãn (nhom-pn-duoi-10), KHÔNG lùi về nhóm cả dự án.
--   · đạt ngưỡng: nhóm ≥ 10, đầu đắt ≤ p20, dưới trung vị ở đầu đắt từ 5%, cả hai đầu trong 5–500 tr/m².
-- Chỉ đọc offer_price_rank, project_area_band, sale_offers, offer_project; không ghi area_m2, không đổi hạng (ROADMAP §3 mục 50).
INSERT INTO offer_inferred_price_range (offer_id, kind, project_node_id, bedrooms, area_p10, area_p90, area_n, price_perm2_low,
                                        price_perm2_high, pn_nhom, n, trung_vi, p20, duoi_trung_vi_pct, dat_nguong, nhan,
                                        can_xac_minh, ly_do, run_id)
WITH ung_vien AS (
  SELECT o.offer_id, o.kind, o.property_type, o.bedrooms, o.price_vnd::numeric AS gia, op.project_node_id AS pj,
         b.p10, b.p90, b.n AS area_n
    FROM sale_offers o
    JOIN offer_price_rank r ON r.offer_id = o.offer_id
    JOIN offer_project op ON op.offer_id = o.offer_id AND op.status = 'mot_du_an'
    JOIN project_area_band b ON b.project_node_id = op.project_node_id AND b.bedrooms = o.bedrooms AND b.p10 > 0 AND b.p90 > 0
   WHERE ((o.kind = 'sale' AND r.ly_do = 'thieu-gia')
          OR (o.kind = 'rent_lt' AND coalesce(r.ly_do, '') NOT IN ('chua-ro-loai', 'thieu-phuong') AND coalesce(r.ly_do, '') NOT LIKE 'phi-ly:%'))
     AND NOT coalesce(o.area_m2 > 0, false)
     AND o.property_type = 'apartment' AND o.bedrooms IS NOT NULL AND o.price_vnd > 0
), nhom AS (          -- nhóm cấp dự án × PN dựng từ tin có m² thật (mọi dòng của một nhóm cùng n, trung_vi, p20)
  SELECT DISTINCT ON (r.nut, r.property_type, r.pn_nhom) r.nut, r.property_type, r.pn_nhom, r.n, r.trung_vi, r.p20
    FROM offer_price_rank r
   WHERE r.cap = 'du_an' AND r.thuoc = 'gia-m2' AND r.kind = 'sale' AND r.pn_nhom IS NOT NULL
   ORDER BY r.nut, r.property_type, r.pn_nhom, r.offer_id
), khoang AS (
  SELECT u.*, u.gia / u.p90 AS low, u.gia / u.p10 AS high,
         nh.pn_nhom, nh.n, nh.trung_vi, nh.p20,
         CASE WHEN nh.trung_vi > 0 THEN round((1 - (u.gia / u.p10) / nh.trung_vi) * 100, 1) END AS duoi
    FROM ung_vien u
    LEFT JOIN nhom nh ON u.kind = 'sale' AND nh.nut = u.pj::text AND nh.property_type = u.property_type
                     AND nh.pn_nhom = u.bedrooms
), dat AS (
  SELECT k.*,
         coalesce(k.n >= 10 AND k.high <= k.p20 AND k.duoi >= 5 AND k.low >= 5000000 AND k.high <= 500000000, false) AS dat_nguong
    FROM khoang k
)
SELECT d.offer_id, d.kind, d.pj, d.bedrooms, d.p10, d.p90, d.area_n, d.low, d.high,
       d.pn_nhom, d.n, d.trung_vi, d.p20, d.duoi, d.dat_nguong,
       CASE WHEN d.kind = 'sale' AND d.dat_nguong AND $2::boolean THEN 'gia-tot-suy-ra' END,
       coalesce(d.duoi > 35, false),
       CASE
         WHEN d.kind <> 'sale' THEN NULL
         WHEN d.n IS NULL OR d.n < 10 THEN 'nhom-pn-duoi-10'
         WHEN NOT (d.low >= 5000000 AND d.high <= 500000000) THEN 'ngoai-khoang'
         WHEN NOT d.dat_nguong THEN 'khoang-chua-dat'
         WHEN NOT $2::boolean THEN 'nhan-tat-kiem-nguoc'
       END,
       $1
  FROM dat d;
