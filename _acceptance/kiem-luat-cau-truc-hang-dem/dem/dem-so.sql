-- dem-so.sql — LC3 tám kiểm luật danh bạ: câu đếm độc lập, viết trước mã. Dùng để đếm lại mốc 02/12 và để so ở AC-1.
-- Chỉ đọc: phiên READ ONLY, trần 55 giây mỗi câu. Đã chạy trên M5 ngày 30/12, kết quả ở dem/ket-qua-3012.md.
-- Chạy trên bản chép ở M5 qua khe phụ: bash _acceptance/kiem-luat-cau-truc-hang-dem/dem/dem-m5.sh <chep_luc>
-- Tin tính ở L7, L8 là tin còn trong view sale_offers (retired_at trống); không lọc offer_status, như lần đo 02/12.
-- Mỗi luật ra ĐÚNG MỘT dòng: luat · so (số so ở AC-1) · da_xet (số vật đã xét; 0 nghĩa là không đo được) · phu, danh_sach khi có.
-- Tên dự án, phân khu là thông tin công khai (ROADMAP §3 mục 38). Không câu nào in mã tin, mã dự án của nguồn hay SĐT.
\timing on
\pset expanded on
SET default_transaction_read_only = on;
SET statement_timeout = '55s';

\echo '== nền: cỡ cây (02/12: 660 dự án gốc, 0 có cha, 82 phân khu, 3 building)'
SELECT string_agg(concat_ws(' ', node_type, tier, CASE WHEN nghi THEN 'nghỉ' END, CASE WHEN co_cha THEN 'có cha' END) || ': ' || n, E'\n' ORDER BY node_type, tier) AS cay
  FROM (SELECT node_type, catalog_tier AS tier, COALESCE((meta ->> 'nghi')::boolean, false) AS nghi, parent_id IS NOT NULL AS co_cha, count(*) AS n
          FROM asset_nodes GROUP BY 1, 2, 3, 4) x;

\echo '== L1 (02/12: 3 nút)'
SELECT 'L1' AS luat, count(*) FILTER (WHERE node_type = 'building') AS so, count(*) AS da_xet,
       string_agg(name, '; ' ORDER BY name) FILTER (WHERE node_type = 'building') AS danh_sach
  FROM asset_nodes WHERE NOT COALESCE((meta ->> 'nghi')::boolean, false);

\echo '== L2 cặp gốc: tên một bên chứa trọn tên bên kia, tên ngắn từ hai từ; trùng y hệt cũng là một cặp (02/12: ít nhất 12 cặp)'
WITH g AS (
  SELECT id, normalize(name, NFC) AS name, ' ' || btrim(regexp_replace(lower(normalize(name, NFC)), '[^[:alnum:]]+', ' ', 'g')) || ' ' AS k
    FROM asset_nodes WHERE node_type = 'project' AND parent_id IS NULL AND NOT COALESCE((meta ->> 'nghi')::boolean, false)
), vp AS (
  SELECT a.name AS dai, b.name AS ngan, a.k = b.k AS trung
    FROM g a JOIN g b ON a.id <> b.id AND position(b.k IN a.k) > 0
   WHERE (a.k <> b.k OR a.id < b.id) AND (a.k = b.k OR array_length(string_to_array(btrim(b.k), ' '), 1) >= 2)
)
SELECT 'L2' AS luat, count(*) AS so, (SELECT count(*) FROM g) AS da_xet, 'trùng y hệt: ' || count(*) FILTER (WHERE trung) AS phu,
       string_agg(ngan || ' ⊂ ' || dai, E'\n' ORDER BY ngan, dai) AS danh_sach FROM vp;

\echo '== L3 gốc hay phân khu có HẬU TỐ loại hình (02/12: 4 gốc). «Cần xét» (3 gốc) và phân khu ghi loại hàng (7, DA83) chỉ hiện kèm, không tính'
WITH t AS (SELECT node_type, normalize(name, NFC) AS name, meta FROM asset_nodes), n AS (
  SELECT name, node_type,
         name ~ '[_ ](CT|TT)[0-9]*\s*$' OR name ~* '[_ (](thấp tầng|cao tầng|shophouse|low.?rise|high.?rise)[)]?\s*$' AS hau_to,
         name ~* '(thấp tầng|cao tầng|shophouse|low.?rise|high.?rise)' AS co_chu,
         name ~* '^\s*(TMDV[0-9]*|Parking zone|Nhà để xe|Technopark)\s*$' AS loai_hang
    FROM t WHERE node_type IN ('project', 'subzone') AND NOT COALESCE((meta ->> 'nghi')::boolean, false)
)
SELECT 'L3' AS luat, count(*) FILTER (WHERE hau_to) AS so, count(*) AS da_xet,
       concat_ws(' · ', 'gốc: ' || count(*) FILTER (WHERE hau_to AND node_type = 'project'), 'gốc cần xét: ' || count(*) FILTER (WHERE co_chu AND NOT hau_to AND node_type = 'project'), 'phân khu cần xét: ' || count(*) FILTER (WHERE co_chu AND NOT hau_to AND node_type = 'subzone'),
                 'phân khu ghi loại hàng: ' || count(*) FILTER (WHERE loai_hang AND node_type = 'subzone')) AS phu,
       string_agg(CASE WHEN hau_to THEN 'tính: ' WHEN co_chu THEN 'cần xét: ' ELSE 'loại hàng: ' END || name, E'\n' ORDER BY hau_to DESC, co_chu DESC, name)
         FILTER (WHERE hau_to OR co_chu OR (loai_hang AND node_type = 'subzone')) AS danh_sach
  FROM n;

\echo '== L4 toà có căn mà S16 khai thấp tầng, theo dòng mới nhất CÓ khai của từng mã căn (02/12 theo cách đếm cũ: 25 toà, 15.187 căn)'
WITH moi AS (
  SELECT DISTINCT ON (x.du_an, upper(btrim(x.ma_can)))
         x.du_an || '/' || upper(btrim(x.ma_can)) AS k, upper(btrim(x.height_type)) AS cao
    FROM stg_s16_can_chi_tiet x JOIN airbnb_snapshots s ON s.snapshot_id = x.snapshot_id
   WHERE upper(btrim(x.height_type)) IN ('LOW_RISE', 'HIGH_RISE')
   ORDER BY x.du_an, upper(btrim(x.ma_can)), s.collected_at DESC NULLS LAST, s.snapshot_id DESC, x.dong, x.toa
), can AS (
  SELECT DISTINCT u.unit_key, u.building_key, m.cao
    FROM units u
    JOIN registry_aliases a ON a.object_key = u.unit_key AND a.source = 'S16' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL
    LEFT JOIN moi m ON m.k = a.value
   WHERE u.status = 'active'
), toa AS (
  SELECT c.building_key, max(d.name) AS vung, bool_or(b.created_at >= '2026-12-03 00:00+07') AS sau_0212, bool_or(l.building_key IS NOT NULL) AS co_view, count(*) FILTER (WHERE cao = 'LOW_RISE') AS thap, count(*) FILTER (WHERE cao = 'HIGH_RISE') AS cao, count(*) FILTER (WHERE cao IS NULL) AS chua
    FROM can c JOIN buildings b ON b.building_key = c.building_key AND b.status = 'active'
    LEFT JOIN v_toa_nut_vung v ON v.building_key = c.building_key LEFT JOIN asset_nodes d ON d.id = v.region_node_id
    LEFT JOIN v_toa_l4 l ON l.building_key = c.building_key
   GROUP BY 1
)
SELECT 'L4' AS luat, count(*) FILTER (WHERE thap > 0) AS so, coalesce(sum(thap + cao), 0) AS da_xet,
       concat_ws(' · ', 'căn thấp tầng: ' || sum(thap), 'toà lẫn cao và thấp: ' || count(*) FILTER (WHERE thap > 0 AND cao > 0),
                 'toà có căn chưa khai, chưa thấy thấp tầng: ' || count(*) FILTER (WHERE thap = 0 AND chua > 0), 'căn chưa khai: ' || sum(chua),
                 'toà đúc sau 02/12: ' || count(*) FILTER (WHERE thap > 0 AND sau_0212), 'có trong v_toa_l4: ' || count(*) FILTER (WHERE thap > 0 AND co_view),
                 'v_toa_l4 có mà S16 không khai thấp tầng: ' || count(*) FILTER (WHERE thap = 0 AND co_view)) AS phu,
       string_agg(coalesce(vung, '(không vùng)') || ': ' || thap || ' căn', '; ' ORDER BY thap DESC) FILTER (WHERE thap > 0) AS danh_sach
  FROM toa;

\echo '== L4 kèm: lần thu mới nhất của từng dự án S16 còn khai cao hay thấp tầng không'
WITH moi AS (
  SELECT DISTINCT ON (x.du_an) x.du_an, x.snapshot_id, s.collected_at FROM (SELECT DISTINCT du_an, snapshot_id FROM stg_s16_can_chi_tiet) x
    JOIN airbnb_snapshots s ON s.snapshot_id = x.snapshot_id ORDER BY x.du_an, s.collected_at DESC NULLS LAST, s.snapshot_id DESC
), t AS (
  SELECT m.du_an, max(m.collected_at) AS luc, count(*) AS dong, count(*) FILTER (WHERE upper(btrim(x.height_type)) IN ('LOW_RISE', 'HIGH_RISE')) AS khai
    FROM moi m JOIN stg_s16_can_chi_tiet x ON x.du_an = m.du_an AND x.snapshot_id = m.snapshot_id GROUP BY 1
)
SELECT count(*) AS du_an, min(luc) AS thu_cu_nhat, max(luc) AS thu_moi_nhat, sum(dong) AS dong, sum(khai) AS co_khai, count(*) FILTER (WHERE khai = 0) AS du_an_khong_khai FROM t;

\echo '== L4 kèm: view sẵn có v_toa_l4 (không thấy khu shophouse); toà cỡ dãy S09 và số có căn (02/12: 64 toà, 0 có căn); các giá trị nguồn khai'
SELECT (SELECT count(*) FROM v_toa_l4) AS v_toa_l4,
       (SELECT string_agg(g || ': ' || n, ' · ') FROM (SELECT coalesce(nullif(btrim(height_type), ''), '(trống)') AS g, count(*) AS n FROM stg_s16_can_chi_tiet GROUP BY 1) x) AS s16_khai,
       (SELECT string_agg(g || ': ' || n, ' · ') FROM (SELECT coalesce(sector_type, '(trống)') AS g, count(*) AS n FROM v_s09_phan_khu GROUP BY 1) x) AS s09_khai;
SELECT count(DISTINCT b.building_key) AS toa_day_s09,
       count(DISTINCT b.building_key) FILTER (WHERE EXISTS (SELECT 1 FROM units u WHERE u.building_key = b.building_key AND u.status = 'active')) AS co_can
  FROM buildings b
  JOIN registry_aliases a ON a.object_key = b.building_key AND a.source = 'S09' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL
  JOIN v_s09_toa t ON a.value = t.project_id || '/' || t.block_id
  JOIN v_s09_phan_khu p ON p.project_id = t.project_id AND p.sector_id = t.sector_id
 WHERE b.status = 'active' AND upper(p.sector_type) = 'LOW_RISE';

\echo '== L5 cặp phân khu còn sống, cùng dự án, chung một tên hay bí danh sau khi bỏ dấu, bỏ «The» đầu, bỏ khoảng trắng và gạch (02/12: 5 ca)'
WITH RECURSIVE cay AS (
  SELECT n.id, n.parent_id AS du_an FROM asset_nodes n JOIN asset_nodes p ON p.id = n.parent_id AND p.node_type = 'project' WHERE n.node_type <> 'project'
  UNION ALL
  SELECT n.id, c.du_an FROM asset_nodes n JOIN cay c ON n.parent_id = c.id WHERE n.node_type <> 'project'
), khoa AS (
  SELECT DISTINCT n.id, c.du_an, n.name,
         regexp_replace(regexp_replace(replace(regexp_replace(normalize(lower(btrim(t.ten)), NFD), '[\u0300-\u036f]', '', 'g'), 'đ', 'd'), '^the\s+', ''), '[^a-z0-9]', '', 'g') AS k
    FROM cay c JOIN asset_nodes n ON n.id = c.id
   CROSS JOIN LATERAL unnest(array_append(n.aliases, n.name)) AS t(ten)
   WHERE NOT COALESCE((n.meta ->> 'nghi')::boolean, false)
), vp AS (
  SELECT d.name AS du_an, a.name AS ten_1, b.name AS ten_2, string_agg(DISTINCT a.k, ', ') AS chung
    FROM khoa a JOIN khoa b ON a.du_an = b.du_an AND a.k = b.k AND a.id < b.id AND a.k <> ''
    JOIN asset_nodes d ON d.id = a.du_an
   GROUP BY d.id, d.name, a.id, a.name, b.id, b.name
)
SELECT 'L5' AS luat, count(*) AS so, (SELECT count(DISTINCT id) FROM khoa) AS da_xet,
       string_agg(du_an || ': ' || ten_1 || ' = ' || ten_2 || ' (' || chung || ')', E'\n' ORDER BY du_an, ten_1) AS danh_sach FROM vp;

\echo '== L6 toà treo thẳng dưới dự án đã có phân khu, theo view hiệu lực (02/12: 17 toà, 14 có căn)'
WITH toa AS (
  SELECT b.building_key, d.name AS du_an,
         d.node_type = 'project' AND EXISTS (SELECT 1 FROM asset_nodes c WHERE c.parent_id = d.id AND c.node_type <> 'project' AND NOT COALESCE((c.meta ->> 'nghi')::boolean, false)) AS vp,
         EXISTS (SELECT 1 FROM units u WHERE u.building_key = b.building_key AND u.status = 'active') AS co_can
    FROM buildings b JOIN v_toa_nut_vung v USING (building_key) JOIN asset_nodes d ON d.id = v.region_node_id
   WHERE b.status = 'active'
)
SELECT 'L6' AS luat, count(*) FILTER (WHERE vp) AS so, count(*) AS da_xet, 'có căn: ' || count(*) FILTER (WHERE vp AND co_can) AS phu,
       (SELECT string_agg(du_an || ': ' || n, ' · ' ORDER BY n DESC) FROM (SELECT du_an, count(*) AS n FROM toa WHERE vp GROUP BY 1) x) AS danh_sach FROM toa;

\echo '== L7 so = số nút bị trỏ sai loại hay đã nghỉ + số cặp (phân khu, dự án của tin) lệch nhau (02/12: 3 nút với 364 tin; 0; 7 tin). Tin = tin còn trong view sale_offers'
WITH RECURSIVE goc AS (
  SELECT id AS node_id, id AS cur, node_type, parent_id, 0 AS sau FROM asset_nodes
  UNION ALL SELECT g.node_id, n.id, n.node_type, n.parent_id, g.sau + 1 FROM goc g JOIN asset_nodes n ON n.id = g.parent_id WHERE g.node_type <> 'project' AND g.sau < 16
), du_an AS (SELECT node_id, cur AS root FROM goc WHERE node_type = 'project'),
pb AS MATERIALIZED (
  SELECT DISTINCT o.offer_id, f.field, f.value, CASE WHEN f.value ~ '^[0-9]{1,18}$' THEN f.value::bigint END AS node_id
    FROM sale_offers o CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
    JOIN field_assertions f ON f.subject_key = o.source || ':' || p.post_id AND f.field IN ('project_node_id', 'subzone_node_id') AND f.retracted_at IS NULL
   WHERE o.source IN ('S03', 'S05')
), op AS MATERIALIZED (SELECT offer_id, project_node_id FROM offer_project WHERE status = 'mot_du_an' AND source IN ('S03', 'S05')),
xet AS (
  SELECT pb.offer_id, coalesce(n.name, '(không có nút)') AS ten, pb.field || ':' || pb.value AS nut, pb.value || '|' || op.project_node_id AS cap,
         (n.id IS NULL OR (pb.field = 'project_node_id' AND n.node_type <> 'project') OR (pb.field = 'subzone_node_id' AND n.node_type <> 'subzone')) AS sai_loai,
         COALESCE((n.meta ->> 'nghi')::boolean, false) AS nghi,
         (pb.field = 'subzone_node_id' AND op.project_node_id IS NOT NULL AND d.root IS DISTINCT FROM op.project_node_id) AS lech
    FROM pb LEFT JOIN asset_nodes n ON n.id = pb.node_id LEFT JOIN du_an d ON d.node_id = pb.node_id LEFT JOIN op ON op.offer_id = pb.offer_id
)
SELECT 'L7' AS luat, count(DISTINCT nut) FILTER (WHERE sai_loai OR nghi) + count(DISTINCT cap) FILTER (WHERE lech AND NOT sai_loai AND NOT nghi) AS so, count(DISTINCT offer_id) AS da_xet,
       concat_ws(' · ', 'nút sai loại: ' || count(DISTINCT nut) FILTER (WHERE sai_loai), 'tin: ' || count(DISTINCT offer_id) FILTER (WHERE sai_loai),
                 'nút nghỉ: ' || count(DISTINCT nut) FILTER (WHERE nghi), 'tin: ' || count(DISTINCT offer_id) FILTER (WHERE nghi),
                 'cặp lệch dự án: ' || count(DISTINCT cap) FILTER (WHERE lech AND NOT sai_loai AND NOT nghi), 'tin: ' || count(DISTINCT offer_id) FILTER (WHERE lech AND NOT sai_loai AND NOT nghi)) AS phu,
       string_agg(DISTINCT ten || CASE WHEN sai_loai THEN ' (sai loại)' WHEN nghi THEN ' (đã nghỉ)' ELSE ' (khác dự án của tin)' END, '; ') FILTER (WHERE sai_loai OR nghi OR lech) AS danh_sach
  FROM xet;

\echo '== L8 so = số nút dự án ứng viên đang nhận tin mà không có thẻ luật còn hiệu lực (02/12: 0 tin; 170 nút ứng viên)'
WITH t AS (
  SELECT n.id, n.name, n.catalog_tier,
         EXISTS (SELECT 1 FROM project_links l JOIN project_link_rules r ON r.id = l.rule_id AND r.dao_at IS NULL WHERE l.asset_node_id = n.id AND l.status = 'noi') AS co_the, count(*) AS tin
    FROM offer_project p JOIN asset_nodes n ON n.id = p.project_node_id WHERE p.status = 'mot_du_an' GROUP BY n.id, n.name, n.catalog_tier
)
SELECT 'L8' AS luat, count(*) FILTER (WHERE catalog_tier = 'mot_loi_khai' AND NOT co_the) AS so, coalesce(sum(tin), 0) AS da_xet,
       concat_ws(' · ', 'tin: ' || coalesce(sum(tin) FILTER (WHERE catalog_tier = 'mot_loi_khai' AND NOT co_the), 0),
                 'nút ứng viên đã qua thẻ có tin: ' || count(*) FILTER (WHERE catalog_tier = 'mot_loi_khai' AND co_the),
                 'mọi nút ứng viên: ' || (SELECT count(*) FROM asset_nodes WHERE node_type = 'project' AND catalog_tier = 'mot_loi_khai'),
                 'trong đó chưa qua thẻ: ' || (SELECT count(*) FROM asset_nodes n WHERE n.node_type = 'project' AND n.catalog_tier = 'mot_loi_khai' AND NOT EXISTS (SELECT 1 FROM project_links l JOIN project_link_rules r ON r.id = l.rule_id AND r.dao_at IS NULL WHERE l.asset_node_id = n.id AND l.status = 'noi'))) AS phu,
       string_agg(name, '; ' ORDER BY name) FILTER (WHERE catalog_tier = 'mot_loi_khai' AND NOT co_the) AS danh_sach
  FROM t;
