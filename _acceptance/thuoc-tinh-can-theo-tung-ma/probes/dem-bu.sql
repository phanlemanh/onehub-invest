-- dem-bu.sql — DA80: đếm ô bù bằng SQL thuần, không gọi pipeline/lib/thuoc-tinh-can-chuan.mjs (AC-8, E8). Gốc là câu đếm của hồ sơ DA77, đổi một chỗ:
-- mỗi mã căn lấy lần thu mới nhất có mã đó trong dự án S16, thay vì lần thu mới nhất của từng dự án nguồn. Chỉ đọc bảng chung; không in mã căn, tên lần thu.
-- psql -v ON_ERROR_STOP=1 -v nguong=0.9 -v mau=30 -v lech=0.5 -f dem-bu.sql. Dòng đọc máy: BU (ô mới), ROI (ô giữ vì căn đã rời), SONG (phát biểu bù đang sống).
\pset footer off
\timing on
\set QUIET on
BEGIN; -- chỉ đọc bảng chung; bảng tạm của phiên có thống kê để planner không chọn vòng lặp lồng (CTE treo quá 4 phút, đo 22/12); cuối là ROLLBACK
SET LOCAL statement_timeout = '60s';
SET LOCAL work_mem = '256MB';
SET LOCAL jit = off;
CREATE TEMP TABLE to_tien ON COMMIT DROP AS WITH RECURSIVE x AS (
  SELECT id AS nut, id AS cha FROM asset_nodes
  UNION SELECT t.nut, n.parent_id FROM x t JOIN asset_nodes n ON n.id = t.cha WHERE n.parent_id IS NOT NULL) SELECT * FROM x;
ANALYZE to_tien;
CREATE TEMP TABLE da16 ON COMMIT DROP AS 
  -- dự án S16 → nút: bảng nối duyệt 14/11 (năm dự án), rồi project_links S16
  SELECT x.du_an, coalesce((SELECT n.id FROM asset_nodes n JOIN (VALUES ('ocean-park','vinhomes-ocean-park-1'),('ocean-park-2','vinhomes-ocean-park-2'),
           ('ocean-park-3','vinhomes-ocean-park-3'),('smart-city','vinhomes-smart-city'),('grand-park','vinhomes-grand-park')) b(duoi, slug)
           ON b.slug = n.slug WHERE b.duoi = regexp_replace(x.du_an, '^[a-z0-9]+-', '')),
         (SELECT l.asset_node_id FROM project_links l WHERE l.source = 'S16' AND l.source_project_id = x.du_an AND l.status = 'noi')) AS nut
    FROM (SELECT DISTINCT du_an FROM v_s16_can UNION SELECT DISTINCT du_an FROM stg_s16_can_chi_tiet) x;
ANALYZE da16;
CREATE TEMP TABLE ma ON COMMIT DROP AS 
  SELECT x.du_an, x.ma, bool_or(x.mo_ho) AS mo_ho,
         btrim(regexp_replace(upper(translate(regexp_replace(normalize(x.ma, NFD), U&'[\0300-\036F]', '', 'g'), 'đĐ', 'DD')), '[^A-Z0-9]+', '-', 'g'), '-') AS k
    FROM (SELECT du_an, ma_can AS ma, mo_ho FROM v_s16_can UNION ALL SELECT du_an, upper(btrim(ma_can)), count(DISTINCT toa) > 1 FROM stg_s16_can_chi_tiet GROUP BY snapshot_id, 1, 2) x
   GROUP BY x.du_an, x.ma;
ANALYZE ma;
CREATE TEMP TABLE ma1 ON COMMIT DROP AS SELECT m.*, count(*) OVER (PARTITION BY du_an, k) AS so_k FROM ma m;
ANALYZE ma1;
CREATE TEMP TABLE can ON COMMIT DROP AS 
  SELECT m.du_an, m.k, u.unit_key FROM ma1 m
    JOIN registry_aliases a ON a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL AND a.value = m.du_an || '/' || m.ma AND a.object_key LIKE 'unt\_%'
    JOIN units u ON u.unit_key = a.object_key AND u.status = 'active'
   WHERE m.so_k = 1 AND NOT m.mo_ho;
ANALYZE can;
CREATE TEMP TABLE tho16 ON COMMIT DROP AS 
  SELECT DISTINCT ON (t.du_an, upper(btrim(t.ma_can))) t.*, upper(btrim(t.ma_can)) AS ma
    FROM stg_s16_can_chi_tiet t JOIN airbnb_snapshots s USING (snapshot_id)
   ORDER BY t.du_an, upper(btrim(t.ma_can)), s.collected_at DESC NULLS LAST, t.snapshot_id DESC, t.dong;
ANALYZE tho16;
CREATE TEMP TABLE h16 ON COMMIT DROP AS 
  -- hướng tính trên từng chữ khác nhau, không trên từng căn
  SELECT c.chu, string_agg(DISTINCT b.ma, ',' ORDER BY b.ma) AS ma
    FROM (SELECT DISTINCT direction AS chu FROM stg_s16_can_chi_tiet UNION SELECT DISTINCT balcony_direction FROM stg_s16_can_chi_tiet) c
    CROSS JOIN LATERAL regexp_split_to_table(regexp_replace(upper(c.chu), '^([NSEW])_([NSEW])$', '\1\2'), '_') w
    JOIN (VALUES ('N','n'),('S','s'),('E','e'),('W','w'),('NORTH','n'),('SOUTH','s'),('EAST','e'),('WEST','w'),
                 ('NE','ne'),('NW','nw'),('SE','se'),('SW','sw')) b(chu, ma) ON b.chu = w
   GROUP BY c.chu;
ANALYZE h16;
CREATE TEMP TABLE s16 ON COMMIT DROP AS 
  SELECT m.du_an, m.k, t.height_type = 'HIGH_RISE' AS cao,
         nullif(t.area_using, 0) AS dt_su_dung, nullif(t.area_building, 0) AS dt_xay,
         CASE t.property_type WHEN 'APARTMENT' THEN 'apartment' WHEN 'PENT_HOUSE' THEN 'apartment'
              WHEN 'ROW_HOUSE' THEN 'house' WHEN 'SEMI_DETACHED_VILLA' THEN 'house' WHEN 'DETACHED_VILLA' THEN 'house' WHEN 'QUADRUPLE_VILLA' THEN 'house'
              WHEN 'SHOP_HOUSE' THEN 'commercial' WHEN 'ROW_SHOP_HOUSE' THEN 'commercial' WHEN 'SEMI_DETACHED_SHOP' THEN 'commercial'
              WHEN 'DETACHED_SHOP' THEN 'commercial' WHEN 'COMMERCIAL_SERVICE' THEN 'commercial' END AS loai,
         nullif(t.bedroom, 0) AS pn, nullif(t.bathroom, 0) AS wc,
         h.ma AS huong
    FROM ma1 m JOIN tho16 t ON t.du_an = m.du_an AND t.ma = m.ma
    LEFT JOIN h16 h ON h.chu = CASE WHEN t.height_type = 'HIGH_RISE' THEN t.balcony_direction ELSE t.direction END
   WHERE m.so_k = 1 AND NOT m.mo_ho AND t.height_type IN ('HIGH_RISE', 'LOW_RISE');
ANALYZE s16;
CREATE TEMP TABLE noi10 ON COMMIT DROP AS 
  SELECT l.project_id, d.du_an FROM (SELECT project_id, asset_node_id, status FROM s10_project_links WHERE status = 'noi'
        UNION SELECT source_project_id, asset_node_id, status FROM project_links WHERE source = 'S10' AND status = 'noi') l JOIN to_tien t ON t.nut = l.asset_node_id JOIN da16 d ON d.nut = t.cha WHERE l.status = 'noi';
ANALYZE noi10;
CREATE TEMP TABLE noi08 ON COMMIT DROP AS 
  SELECT l.project_id, d.du_an FROM (SELECT project_id, asset_node_id, status FROM s08_project_links WHERE status = 'noi'
        UNION SELECT source_project_id, asset_node_id, status FROM project_links WHERE source = 'S08' AND status = 'noi') l JOIN to_tien t ON t.nut = l.asset_node_id JOIN da16 d ON d.nut = t.cha WHERE l.status = 'noi';
ANALYZE noi08;
CREATE TEMP TABLE r10 ON COMMIT DROP AS 
  SELECT n.du_an, s.snapshot_id, s.project_id, s.captured_at, nullif(s.lot_size_m2, 0) AS dat, nullif(s.building_area_m2, 0) AS xay,
         nullif(btrim(s.property_sub_type_raw), '') AS loai, nullif(btrim(s.direction_faces_raw), '') AS huong,
         btrim(regexp_replace(upper(translate(regexp_replace(normalize(s.unit_number, NFD), U&'[\0300-\036F]', '', 'g'), 'đĐ', 'DD')), '[^A-Z0-9]+', '-', 'g'), '-') AS k
    FROM stg_s10_stock s JOIN noi10 n USING (project_id) WHERE btrim(coalesce(s.unit_number, '')) <> '';
ANALYZE r10;
CREATE TEMP TABLE c10 ON COMMIT DROP AS 
  SELECT r.*, m.hang, m.moi_nhat FROM r10 r JOIN (
    SELECT x.du_an, x.k, x.snapshot_id, row_number() OVER (PARTITION BY x.du_an, x.k ORDER BY g.gio DESC NULLS LAST, x.snapshot_id DESC) AS hang, g.thu = 1 AS moi_nhat
      FROM (SELECT DISTINCT du_an, k, snapshot_id FROM r10) x
      JOIN (SELECT du_an, snapshot_id, max(captured_at) AS gio, row_number() OVER (PARTITION BY du_an ORDER BY max(captured_at) DESC NULLS LAST, snapshot_id DESC) AS thu FROM r10 GROUP BY 1, 2) g USING (du_an, snapshot_id)
  ) m USING (du_an, k, snapshot_id);
ANALYZE c10;
CREATE TEMP TABLE r08 ON COMMIT DROP AS 
  SELECT n.du_an, s.snapshot_id, s.project_id, coalesce(s.fetched_at, s.captured_at) AS luc, lower(s.project_type) = 'high_rise' AS cao,
         nullif(s.land_area, 0) AS dat, nullif(s.construction_area, 0) AS xay, nullif((s.payload ->> 'carpet_area')::text, '')::numeric AS thong_thuy,
         nullif((s.payload ->> 'built_up_area')::text, '')::numeric AS tim_tuong, nullif(btrim(s.base_direction_name), '') AS huong,
         nullif(s.number_of_room, 0) AS pn, nullif(s.number_of_wc, 0) AS wc,
         btrim(regexp_replace(upper(translate(regexp_replace(normalize(s.product_code, NFD), U&'[\0300-\036F]', '', 'g'), 'đĐ', 'DD')), '[^A-Z0-9]+', '-', 'g'), '-') AS k
    FROM stg_s08_inventory s JOIN noi08 n USING (project_id) WHERE btrim(s.product_code) <> '';
ANALYZE r08;
CREATE TEMP TABLE c08 ON COMMIT DROP AS 
  SELECT r.*, m.hang, m.moi_nhat FROM r08 r JOIN (
    SELECT x.du_an, x.k, x.snapshot_id, row_number() OVER (PARTITION BY x.du_an, x.k ORDER BY g.gio DESC NULLS LAST, x.snapshot_id DESC) AS hang, g.thu = 1 AS moi_nhat
      FROM (SELECT DISTINCT du_an, k, snapshot_id FROM r08) x
      JOIN (SELECT du_an, snapshot_id, max(luc) AS gio, row_number() OVER (PARTITION BY du_an ORDER BY max(luc) DESC NULLS LAST, snapshot_id DESC) AS thu FROM r08 GROUP BY 1, 2) g USING (du_an, snapshot_id)
  ) m USING (du_an, k, snapshot_id);
ANALYZE c08;
CREATE TEMP TABLE g10 ON COMMIT DROP AS 
  SELECT du_an, k, CASE WHEN count(DISTINCT dat) = 1 THEN min(dat) END AS dat, CASE WHEN count(DISTINCT xay) = 1 THEN min(xay) END AS xay,
         CASE WHEN count(DISTINCT loai) = 1 THEN min(loai) END AS loai, CASE WHEN count(DISTINCT huong) = 1 THEN min(huong) END AS huong
    FROM c10 WHERE hang = 1 GROUP BY 1, 2;
ANALYZE g10;
CREATE TEMP TABLE g08 ON COMMIT DROP AS 
  SELECT du_an, k, CASE WHEN count(DISTINCT cao) = 1 THEN bool_and(cao) END AS cao, CASE WHEN count(DISTINCT dat) = 1 THEN min(dat) END AS dat,
         CASE WHEN count(DISTINCT xay) = 1 THEN min(xay) END AS xay, CASE WHEN count(DISTINCT nullif(thong_thuy, 0)) = 1 THEN min(nullif(thong_thuy, 0)) END AS thong_thuy,
         CASE WHEN count(DISTINCT nullif(tim_tuong, 0)) = 1 THEN min(nullif(tim_tuong, 0)) END AS tim_tuong, CASE WHEN count(DISTINCT huong) = 1 THEN min(huong) END AS huong,
         CASE WHEN count(DISTINCT pn) = 1 THEN min(pn) END AS pn, CASE WHEN count(DISTINCT wc) = 1 THEN min(wc) END AS wc
    FROM c08 WHERE hang = 1 GROUP BY 1, 2;
ANALYZE g08;
CREATE TEMP TABLE hvn ON COMMIT DROP AS 
  SELECT 'S10' AS nguon, c.huong AS chu, string_agg(DISTINCT b.ma, ',' ORDER BY b.ma) AS ma
    FROM (SELECT DISTINCT huong FROM r10 WHERE huong IS NOT NULL) c CROSS JOIN LATERAL regexp_split_to_table(c.huong, '\s*-\s*') w
    JOIN (VALUES ('Đ','e'),('T','w'),('N','s'),('B','n'),('ĐB','ne'),('TB','nw'),('ĐN','se'),('TN','sw')) b(chu, ma) ON b.chu = btrim(w) GROUP BY c.huong
  UNION ALL
  SELECT 'S08', c.huong, string_agg(DISTINCT b.ma, ',' ORDER BY b.ma)
    FROM (SELECT DISTINCT huong FROM r08 WHERE huong IS NOT NULL) c CROSS JOIN LATERAL regexp_split_to_table(upper(c.huong), '\s+-\s+') w
    JOIN (VALUES ('ĐÔNG','e'),('TÂY','w'),('NAM','s'),('BẮC','n'),('ĐÔNG BẮC','ne'),('TÂY BẮC','nw'),('ĐÔNG NAM','se'),('TÂY NAM','sw')) b(chu, ma) ON b.chu = btrim(w) GROUP BY c.huong;
ANALYZE hvn;
CREATE TEMP TABLE nen ON COMMIT DROP AS 
  SELECT m.du_an, m.k, coalesce(s.cao, e.cao, CASE WHEN t.loai = 'Mới CĐT' THEN true WHEN t.loai IN ('Liền kề','Song Lập','Đơn Lập','Tứ Lập','Biệt thự','LK-Góc','LK-Xẻ Khe','Shophouse','TMDV') THEN false END) AS cao,
         t.dat AS t_dat, t.xay AS t_xay, t.loai AS t_loai, t.huong AS t_huong, ht.ma AS t_hma, he.ma AS e_hma, e.dat AS e_dat, e.xay AS e_xay, e.thong_thuy AS e_tt, e.tim_tuong AS e_tim, e.huong AS e_huong, e.pn AS e_pn, e.wc AS e_wc,
         s.dt_su_dung, s.dt_xay, s.loai AS s_loai, s.pn AS s_pn, s.wc AS s_wc, s.huong AS s_huong
    FROM ma1 m LEFT JOIN s16 s USING (du_an, k) LEFT JOIN g10 t USING (du_an, k) LEFT JOIN g08 e USING (du_an, k)
    LEFT JOIN hvn ht ON ht.nguon = 'S10' AND ht.chu = t.huong LEFT JOIN hvn he ON he.nguon = 'S08' AND he.chu = e.huong
   WHERE m.so_k = 1 AND NOT m.mo_ho AND (t.k IS NOT NULL OR e.k IS NOT NULL OR s.k IS NOT NULL);
ANALYZE nen;
CREATE TEMP TABLE dai ON COMMIT DROP AS 
  SELECT n.du_an, n.k, n.cao, v.truong, v.nguon, v.gt FROM nen n CROSS JOIN LATERAL (VALUES
    ('living_area', 'S16', n.dt_su_dung::text), ('living_area', 'S10', (CASE WHEN n.cao THEN n.t_dat ELSE n.t_xay END)::text), ('living_area', 'S08', (CASE WHEN n.cao THEN n.e_tt ELSE n.e_xay END)::text),
    ('building_area_total', 'S16', CASE WHEN n.cao THEN n.dt_xay END::text), ('building_area_total', 'S10', CASE WHEN n.cao THEN n.t_xay END::text), ('building_area_total', 'S08', CASE WHEN n.cao THEN n.e_tim END::text),
    ('lot_size_area', 'S16', CASE WHEN NOT n.cao THEN n.dt_xay END::text), ('lot_size_area', 'S10', CASE WHEN NOT n.cao THEN n.t_dat END::text), ('lot_size_area', 'S08', CASE WHEN NOT n.cao THEN n.e_dat END::text),
    ('property_type', 'S16', n.s_loai), ('property_type', 'S10', CASE WHEN n.cao AND n.t_loai = 'Mới CĐT' THEN 'apartment' WHEN n.t_loai IN ('Shophouse','TMDV') THEN 'commercial'
       WHEN NOT n.cao AND n.t_loai IN ('Liền kề','Song Lập','Đơn Lập','Tứ Lập','Biệt thự','LK-Góc','LK-Xẻ Khe') THEN 'house' END),
    ('bedrooms', 'S16', n.s_pn::text), ('bedrooms', 'S08', n.e_pn::text), ('bathrooms', 'S16', n.s_wc::text), ('bathrooms', 'S08', n.e_wc::text),
    ('direction_faces', 'S16', n.s_huong),
    ('direction_faces', 'S10', CASE WHEN NOT n.cao THEN n.t_hma END), ('direction_faces', 'S08', n.e_hma)
  ) v(truong, nguon, gt) WHERE n.cao IS NOT NULL AND v.gt IS NOT NULL;
ANALYZE dai;
CREATE TEMP TABLE so ON COMMIT DROP AS 
  SELECT p.nguon, p.du_an, p.cao, p.truong, count(*) AS n,
         count(*) FILTER (WHERE CASE WHEN p.truong LIKE '%area%' THEN abs(p.gt::numeric - s.gt::numeric) <= :lech ELSE p.gt = s.gt END) AS khop
    FROM dai p JOIN dai s ON s.nguon = 'S16' AND s.du_an = p.du_an AND s.k = p.k AND s.truong = p.truong
   WHERE p.nguon <> 'S16' GROUP BY 1, 2, 3, 4;
ANALYZE so;
CREATE TEMP TABLE co_so ON COMMIT DROP AS 
  SELECT DISTINCT subject_key AS unit_key, field FROM field_assertions
   WHERE resource_name = 'Unit' AND retracted_at IS NULL AND method <> 'registry_inherit' AND coalesce(rule_id, '') NOT IN ('ttc-s10', 'ttc-s08');
ANALYZE co_so;
CREATE TEMP TABLE o ON COMMIT DROP AS 
  SELECT d.du_an, d.k, d.truong, d.cao, c.unit_key, count(*) AS so_nguon, bool_or(g.n >= :mau AND g.khop >= :nguong * g.n) AS dat, bool_or(g.n >= :mau) AS du_mau,
         array_agg(d.gt ORDER BY d.nguon) FILTER (WHERE g.n >= :mau AND g.khop >= :nguong * g.n) AS cac
    FROM dai d LEFT JOIN so g ON g.nguon = d.nguon AND g.du_an = d.du_an AND g.cao = d.cao AND g.truong = d.truong
    LEFT JOIN can c ON c.du_an = d.du_an AND c.k = d.k
   WHERE d.nguon <> 'S16' AND NOT EXISTS (SELECT 1 FROM dai s WHERE s.nguon = 'S16' AND s.du_an = d.du_an AND s.k = d.k AND s.truong = d.truong)
     AND NOT EXISTS (SELECT 1 FROM co_so x WHERE x.unit_key = c.unit_key AND x.field = d.truong)
   GROUP BY 1, 2, 3, 4, 5;
ANALYZE o;
CREATE TEMP TABLE xep ON COMMIT DROP AS 
  SELECT o.*, CASE WHEN dat AND cardinality(cac) = 2 AND CASE WHEN truong LIKE '%area%' THEN abs(cac[1]::numeric - cac[2]::numeric) > :lech ELSE cac[1] <> cac[2] END THEN 'hai-nguon-lech'
         WHEN dat THEN 'dat' WHEN du_mau THEN 'duoi-nguong' ELSE 'thieu-mau' END AS phan FROM o;
ANALYZE xep;
CREATE TEMP TABLE da_ten ON COMMIT DROP AS SELECT du_an, regexp_replace(du_an, '^[a-z0-9]+-', '') AS ten, nut FROM da16;
ANALYZE da_ten;
CREATE TEMP TABLE moi ON COMMIT DROP AS SELECT x.* FROM xep x WHERE x.unit_key IS NOT NULL AND x.phan = 'dat'
  AND NOT EXISTS (SELECT 1 FROM field_assertions f WHERE f.resource_name = 'Unit' AND f.subject_key = x.unit_key AND f.field = x.truong AND f.rule_id IN ('ttc-s08', 'ttc-s10') AND f.retracted_at IS NULL);
ANALYZE moi;
SELECT dong FROM (
  SELECT 0 AS thu_tu, 'LAN-THU | S10 | ' || captured_at::date || ' | snapshot ' || count(DISTINCT snapshot_id) || ' | du an ' || count(DISTINCT project_id) || ' | dong ' || count(*) || ' | dung ' || count(*) FILTER (WHERE hang = 1) AS dong FROM c10 GROUP BY captured_at::date
  UNION ALL SELECT 0, 'LAN-THU | S08 | ' || luc::date || ' | snapshot ' || count(DISTINCT snapshot_id) || ' | du an ' || count(DISTINCT project_id) || ' | dong ' || count(*) || ' | dung ' || count(*) FILTER (WHERE hang = 1) FROM c08 GROUP BY luc::date
  UNION ALL SELECT 0, 'NOI | S10 ' || (SELECT count(*) FROM noi10) || ' (' || (SELECT count(DISTINCT project_id) FROM noi10) || ' ma) | S08 ' || (SELECT count(*) FROM noi08) || ' (' || (SELECT count(DISTINCT project_id) FROM noi08) || ' ma)'
  UNION ALL SELECT 0, 'PHAT-BIEU-SONG | ' || coalesce(evidence ->> 'nguon', '(trong)') || ' | ' || evidence_tier || ' | ' || method || ' | ' || count(*) || ' | can ' || count(DISTINCT subject_key) FROM field_assertions
    WHERE resource_name = 'Unit' AND retracted_at IS NULL AND field IN ('living_area','building_area_total','lot_size_area','bedrooms','bathrooms','direction_faces','property_type') GROUP BY evidence ->> 'nguon', evidence_tier, method
  UNION ALL
  SELECT 1, 'DU-AN | ' || t.ten || ' | nut ' || (t.nut IS NOT NULL) || ' | ma S16 ' || count(m.ma) || ' | trung khoa ' || count(*) FILTER (WHERE m.so_k > 1) || ' | mo ho ' || count(*) FILTER (WHERE m.mo_ho)
         || ' | co can ' || (SELECT count(*) FROM can c WHERE c.du_an = t.du_an) || ' | chua co can ' || (count(*) FILTER (WHERE m.so_k = 1 AND NOT m.mo_ho) - (SELECT count(*) FROM can c WHERE c.du_an = t.du_an))
         || ' | S16 co thuoc tinh ' || (SELECT count(*) FROM s16 s WHERE s.du_an = t.du_an) || ' | S10 ' || (SELECT count(*) FROM g10 g WHERE g.du_an = t.du_an) || ' | S08 ' || (SELECT count(*) FROM g08 g WHERE g.du_an = t.du_an) AS dong
    FROM da_ten t LEFT JOIN ma1 m USING (du_an) GROUP BY t.ten, t.du_an, t.nut
  UNION ALL SELECT 2, 'SO | ' || g.nguon || ' | ' || t.ten || ' | ' || CASE WHEN g.cao THEN 'cao' ELSE 'thap' END || ' | ' || g.truong || ' | ' || g.khop || '/' || g.n || ' | ' || round(100.0 * g.khop / g.n, 1) || '%' FROM so g JOIN da_ten t USING (du_an)
  UNION ALL SELECT 3, 'O | ' || CASE WHEN x.unit_key IS NOT NULL THEN 'CO-CAN' ELSE 'CHUA-CO-CAN' END || ' | ' || t.ten || ' | ' || x.truong || ' | ' || x.phan || ' | ' || count(*) FROM xep x JOIN da_ten t USING (du_an) GROUP BY x.unit_key IS NOT NULL, t.ten, x.truong, x.phan
  UNION ALL SELECT 4, 'TONG | ' || CASE WHEN x.unit_key IS NOT NULL THEN 'CO-CAN' ELSE 'CHUA-CO-CAN' END || ' | ' || x.phan || ' | ' || count(*) FROM xep x GROUP BY x.unit_key IS NOT NULL, x.phan
  UNION ALL SELECT 5, 'BU | ' || t.ten || ' | ' || x.truong || ' | ' || count(*) || ' | ' || count(DISTINCT x.unit_key) FROM moi x JOIN da_ten t USING (du_an) GROUP BY t.ten, x.truong
  UNION ALL SELECT 5, 'BU-CAN | ' || count(DISTINCT unit_key) FROM moi
  UNION ALL SELECT 6, 'ROI | ' || r.ngay || ' | ' || count(DISTINCT x.unit_key) || ' | ' || count(*) FROM xep x JOIN (
      SELECT du_an, k, max(luc)::date AS ngay FROM c08 WHERE hang = 1 GROUP BY 1, 2 HAVING NOT bool_or(moi_nhat)) r USING (du_an, k)
    WHERE x.unit_key IS NOT NULL AND x.phan = 'dat' GROUP BY r.ngay
  UNION ALL SELECT 7, 'SONG | ' || count(*) FROM field_assertions WHERE rule_id IN ('ttc-s08', 'ttc-s10') AND retracted_at IS NULL
) z ORDER BY thu_tu, dong;
ROLLBACK;
