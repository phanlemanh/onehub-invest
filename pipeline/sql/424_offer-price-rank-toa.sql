-- 424_offer-price-rank-toa.sql — CG11 gia-tot-cap-toa: hạng giá cấp toà, lùi phân khu, của tin S03 gắn toà hay vùng
-- (_acceptance/gia-tot-cap-toa/design.md §3 D2–D5). Chạy bởi pipeline/xep-hang-gia.mjs SAU 422 trong cùng giao dịch, chỉ khi
-- có view offer_building (117) và bảng offer_price_rank_toa (147); ghi bảng riêng, không đụng offer_price_rank.
-- Tham số như 422: $1 = run_id · $2 = jsonb mảng {offer_id, ly_do} tin phi lý ON11.
-- Luật (chép 422, đổi nút):
--   · tin = offer_building.status = 'gan'; toà = building_key (muc 'toa'); vùng = subzone_node_id (muc 'vung'); xung_dot và
--     tin không có dòng offer_building thì không có dòng ở đây
--   · phân khu của tin = nút subzone gần nhất đi lên (kể cả chính nó) từ v_toa_nut_vung.region_node_id (tin toà) hay
--     offer_building.subzone_node_id (tin vùng); không có tổ tiên subzone → không có cấp phân khu
--   · loại ra như 422 (ngung-rao, chua-ro-loai, phi-ly, thieu-dt-va-pn, thieu-gia, ngoai-khoang) → không dòng; không đòi phường
--   · phiếu = căn (property_offers) hay chính tin; mỗi phiếu một lần mỗi nhóm, tin thấy sau cùng làm đại diện
--   · nhóm = nút × loại × bán/thuê, thêm PN khi nhóm PN từ 10 phiếu (không thì cả nhóm, pn_lui); thuê thiếu m² so giá tháng × PN
--   · nhóm phân khu gom MỌI phiếu của phân khu (tin vùng và tin mọi toà trong phân khu, kể cả toà đã đủ 10)
--   · chọn cấp: toà ≥ 10 → toa; không thì phân khu ≥ 10 → phan_khu (tin toà ghi ly_do toa-duoi-10); còn lại dòng không số
--     ly_do toa-pk-duoi-10 (trang đọc hạng dự án)
--   · tầng = offer_unit.floor khi gắn căn (danh-ba), không thì floor_raw một–hai chữ số (tin); bộ lọc, không chia nhóm
INSERT INTO offer_price_rank_toa (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, building_key,
                                  subzone_node_id, pn_nhom, pn_lui, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, ly_do,
                                  tang, tang_nguon, run_id)
WITH RECURSIVE phi_ly AS (
  SELECT x ->> 'offer_id' AS offer_id, min(x ->> 'ly_do') AS ly_do
    FROM jsonb_array_elements(coalesce($2::jsonb, '[]'::jsonb)) x
   GROUP BY 1
), ob AS MATERIALIZED (
  SELECT b.offer_id, b.building_key,
         CASE WHEN b.muc = 'toa' THEN v.region_node_id ELSE b.subzone_node_id END AS nut_vung
    FROM offer_building b
    LEFT JOIN v_toa_nut_vung v ON b.muc = 'toa' AND v.building_key = b.building_key
   WHERE b.status = 'gan'
), len AS (          -- đi lên từ nút vùng tới subzone gần nhất (độ sâu tối đa 16, như 117)
  SELECT ob.offer_id, n.id, n.parent_id, n.node_type, 0 AS sau
    FROM ob JOIN asset_nodes n ON n.id = ob.nut_vung
  UNION ALL
  SELECT l.offer_id, n.id, n.parent_id, n.node_type, l.sau + 1
    FROM len l JOIN asset_nodes n ON n.id = l.parent_id
   WHERE l.node_type <> 'subzone' AND l.sau < 16
), pk AS (
  SELECT DISTINCT ON (offer_id) offer_id, id AS pk FROM len WHERE node_type = 'subzone' ORDER BY offer_id, sau
), tin AS (
  SELECT o.offer_id, o.kind, o.property_type, o.bedrooms, o.last_seen, o.price_vnd, o.area_m2, o.price_perm2, o.floor_raw, o.offer_status,
         pl.ly_do AS phi_ly, ob.building_key AS bk, pk.pk,
         CASE WHEN o.area_m2 > 0 AND o.price_perm2 > 0 THEN 'gia-m2'
              WHEN o.kind = 'rent_lt' AND o.bedrooms IS NOT NULL AND o.price_vnd > 0 THEN 'gia-thang-pn' END AS thuoc
    FROM sale_offers o
    JOIN ob ON ob.offer_id = o.offer_id
    LEFT JOIN pk ON pk.offer_id = o.offer_id
    LEFT JOIN phi_ly pl ON pl.offer_id = o.offer_id
), tin2 AS (
  SELECT t.*,
         CASE t.thuoc WHEN 'gia-m2' THEN t.price_perm2::numeric WHEN 'gia-thang-pn' THEN t.price_vnd::numeric END AS gia_tri,
         coalesce((SELECT 'p:' || min(po.property_id) FROM property_offers po WHERE po.offer_id = t.offer_id),
                  'o:' || t.offer_id) AS phieu
    FROM tin t
), loc AS (
  SELECT t.*,
         CASE
           WHEN t.offer_status = 'withdrawn' THEN 'ngung-rao'
           WHEN t.property_type IS NULL OR t.property_type = 'unknown' THEN 'chua-ro-loai'
           WHEN t.phi_ly IS NOT NULL THEN 'phi-ly'
           WHEN t.thuoc IS NULL AND t.kind = 'rent_lt' THEN 'thieu-dt-va-pn'
           WHEN t.thuoc IS NULL THEN 'thieu-gia'
           WHEN t.thuoc = 'gia-m2' AND t.kind = 'sale' AND NOT t.gia_tri BETWEEN 5000000 AND 500000000 THEN 'ngoai-khoang'
           WHEN t.thuoc = 'gia-m2' AND t.kind = 'rent_lt' AND NOT t.gia_tri BETWEEN 20000 AND 2000000 THEN 'ngoai-khoang'
           WHEN t.thuoc = 'gia-thang-pn' AND NOT t.gia_tri BETWEEN 1000000 AND 500000000 THEN 'ngoai-khoang'
         END AS loai_ra
    FROM tin2 t
), hl AS (SELECT * FROM loc WHERE loai_ra IS NULL),
vt AS (              -- phiếu gia-m2 cấp toà
  SELECT DISTINCT ON (phieu, bk, property_type, kind) phieu, bk, property_type, kind, bedrooms, gia_tri
    FROM hl WHERE thuoc = 'gia-m2' AND bk IS NOT NULL
   ORDER BY phieu, bk, property_type, kind, last_seen DESC NULLS LAST, offer_id
), vtm AS (          -- phiếu giá tháng cấp toà
  SELECT DISTINCT ON (phieu, bk, property_type, bedrooms) phieu, bk, property_type, bedrooms, price_vnd::numeric AS gia_tri
    FROM hl WHERE kind = 'rent_lt' AND bedrooms IS NOT NULL AND price_vnd BETWEEN 1000000 AND 500000000 AND bk IS NOT NULL
   ORDER BY phieu, bk, property_type, bedrooms, last_seen DESC NULLS LAST, offer_id
), vk AS (           -- phiếu gia-m2 cấp phân khu (mọi tin của phân khu)
  SELECT DISTINCT ON (phieu, pk, property_type, kind) phieu, pk, property_type, kind, bedrooms, gia_tri
    FROM hl WHERE thuoc = 'gia-m2' AND pk IS NOT NULL
   ORDER BY phieu, pk, property_type, kind, last_seen DESC NULLS LAST, offer_id
), vkm AS (          -- phiếu giá tháng cấp phân khu
  SELECT DISTINCT ON (phieu, pk, property_type, bedrooms) phieu, pk, property_type, bedrooms, price_vnd::numeric AS gia_tri
    FROM hl WHERE kind = 'rent_lt' AND bedrooms IS NOT NULL AND price_vnd BETWEEN 1000000 AND 500000000 AND pk IS NOT NULL
   ORDER BY phieu, pk, property_type, bedrooms, last_seen DESC NULLS LAST, offer_id
), mem AS (
  SELECT 'tall|' || bk || '|' || property_type || '|' || kind AS g, phieu, gia_tri FROM vt
  UNION ALL
  SELECT 'tpn|' || bk || '|' || property_type || '|' || kind || '|' || bedrooms, phieu, gia_tri FROM vt WHERE bedrooms IS NOT NULL
  UNION ALL
  SELECT 'tth|' || bk || '|' || property_type || '|' || bedrooms, phieu, gia_tri FROM vtm
  UNION ALL
  SELECT 'kall|' || pk || '|' || property_type || '|' || kind, phieu, gia_tri FROM vk
  UNION ALL
  SELECT 'kpn|' || pk || '|' || property_type || '|' || kind || '|' || bedrooms, phieu, gia_tri FROM vk WHERE bedrooms IS NOT NULL
  UNION ALL
  SELECT 'kth|' || pk || '|' || property_type || '|' || bedrooms, phieu, gia_tri FROM vkm
), st AS (
  SELECT g, count(*)::int AS n,
         percentile_cont(0.5) WITHIN GROUP (ORDER BY gia_tri) AS trung_vi,
         percentile_cont(0.2) WITHIN GROUP (ORDER BY gia_tri) AS p20
    FROM mem GROUP BY g
), rk AS (
  SELECT g, phieu, gia_tri, percent_rank() OVER (PARTITION BY g ORDER BY gia_tri) AS pr FROM mem
), chon_t AS (       -- nhóm cấp toà của tin (theo thuộc tính phiếu đại diện trong toà)
  SELECT l.offer_id,
         CASE
           WHEN l.thuoc = 'gia-thang-pn' THEN 'tth|' || l.bk || '|' || l.property_type || '|' || l.bedrooms
           WHEN d.bedrooms IS NOT NULL AND s.n >= 10 THEN 'tpn|' || d.bk || '|' || d.property_type || '|' || d.kind || '|' || d.bedrooms
           ELSE 'tall|' || l.bk || '|' || l.property_type || '|' || l.kind
         END AS g,
         CASE WHEN l.thuoc = 'gia-thang-pn' THEN l.bedrooms WHEN d.bedrooms IS NOT NULL AND s.n >= 10 THEN d.bedrooms END AS pn_nhom,
         (l.thuoc = 'gia-m2' AND d.bedrooms IS NOT NULL AND coalesce(s.n, 0) < 10) AS pn_lui
    FROM hl l
    LEFT JOIN vt d ON l.thuoc = 'gia-m2' AND d.phieu = l.phieu AND d.bk = l.bk AND d.property_type = l.property_type AND d.kind = l.kind
    LEFT JOIN st s ON s.g = 'tpn|' || d.bk || '|' || d.property_type || '|' || d.kind || '|' || d.bedrooms
   WHERE l.bk IS NOT NULL
), chon_k AS (       -- nhóm cấp phân khu của tin
  SELECT l.offer_id,
         CASE
           WHEN l.thuoc = 'gia-thang-pn' THEN 'kth|' || l.pk || '|' || l.property_type || '|' || l.bedrooms
           WHEN d.bedrooms IS NOT NULL AND s.n >= 10 THEN 'kpn|' || d.pk || '|' || d.property_type || '|' || d.kind || '|' || d.bedrooms
           ELSE 'kall|' || l.pk || '|' || l.property_type || '|' || l.kind
         END AS g,
         CASE WHEN l.thuoc = 'gia-thang-pn' THEN l.bedrooms WHEN d.bedrooms IS NOT NULL AND s.n >= 10 THEN d.bedrooms END AS pn_nhom,
         (l.thuoc = 'gia-m2' AND d.bedrooms IS NOT NULL AND coalesce(s.n, 0) < 10) AS pn_lui
    FROM hl l
    LEFT JOIN vk d ON l.thuoc = 'gia-m2' AND d.phieu = l.phieu AND d.pk = l.pk AND d.property_type = l.property_type AND d.kind = l.kind
    LEFT JOIN st s ON s.g = 'kpn|' || d.pk || '|' || d.property_type || '|' || d.kind || '|' || d.bedrooms
   WHERE l.pk IS NOT NULL
), chon AS (
  SELECT l.offer_id,
         CASE WHEN stt.n >= 10 THEN 'toa' WHEN stk.n >= 10 THEN 'phan_khu' END AS cap,
         CASE WHEN stt.n >= 10 THEN t.g WHEN stk.n >= 10 THEN k.g END AS g,
         CASE WHEN stt.n >= 10 THEN t.pn_nhom WHEN stk.n >= 10 THEN k.pn_nhom END AS pn_nhom,
         CASE WHEN stt.n >= 10 THEN t.pn_lui WHEN stk.n >= 10 THEN k.pn_lui ELSE false END AS pn_lui,
         CASE WHEN stt.n >= 10 THEN l.bk WHEN stk.n >= 10 THEN l.pk::text END AS nut,
         CASE WHEN stt.n >= 10 THEN NULL
              WHEN stk.n >= 10 THEN CASE WHEN l.bk IS NOT NULL THEN 'toa-duoi-10' END
              ELSE 'toa-pk-duoi-10' END AS ly_do
    FROM hl l
    LEFT JOIN chon_t t ON t.offer_id = l.offer_id
    LEFT JOIN chon_k k ON k.offer_id = l.offer_id
    LEFT JOIN st stt ON stt.g = t.g
    LEFT JOIN st stk ON stk.g = k.g
), so AS (
  SELECT ch.*, s.n, s.trung_vi, s.p20, r.gia_tri AS gv, r.pr
    FROM chon ch
    JOIN hl l ON l.offer_id = ch.offer_id
    LEFT JOIN st s ON s.g = ch.g
    LEFT JOIN rk r ON r.g = ch.g AND r.phieu = l.phieu
), tang AS (
  SELECT l.offer_id,
         CASE WHEN u.floor ~ '^[0-9]{1,3}$' THEN u.floor::int
              WHEN btrim(l.floor_raw) ~ '^[0-9]{1,2}$' THEN btrim(l.floor_raw)::int END AS tang,
         CASE WHEN u.floor ~ '^[0-9]{1,3}$' THEN 'danh-ba'
              WHEN btrim(l.floor_raw) ~ '^[0-9]{1,2}$' THEN 'tin' END AS nguon
    FROM hl l
    LEFT JOIN offer_unit u ON u.offer_id = l.offer_id AND u.status = 'gan' AND u.floor IS NOT NULL
)
SELECT l.offer_id, l.kind, l.property_type, l.bedrooms, l.thuoc, coalesce(so.gv, l.gia_tri),
       so.cap, so.nut, l.bk, l.pk, so.pn_nhom, coalesce(so.pn_lui, false),
       so.n, so.trung_vi, so.p20,
       CASE WHEN so.cap IS NOT NULL THEN round((so.pr * 100)::numeric, 1) END,
       CASE WHEN so.cap IS NOT NULL AND so.trung_vi > 0 THEN round((1 - so.gv / so.trung_vi::numeric) * 100, 1) END,
       CASE WHEN so.cap IS NOT NULL AND so.gv <= so.p20 AND so.trung_vi > 0
             AND round((1 - so.gv / so.trung_vi::numeric) * 100, 1) >= 5 THEN 'gia-tot' END,
       so.ly_do,
       tg.tang, tg.nguon,
       $1
  FROM hl l
  JOIN so ON so.offer_id = l.offer_id
  LEFT JOIN tang tg ON tg.offer_id = l.offer_id
 WHERE so.cap IS NOT NULL OR so.ly_do IS NOT NULL;
