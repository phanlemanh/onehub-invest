-- dem-du-an-dat.sql — DA13 E17 (AC-12): tập dự án đạt trang, đếm ĐỘC LẬP từ đặc tả (thiết kế §4, biến thể Rộng chốt Hỏi-2),
-- không đọc view project_public_profiles, view offer_registry_link (148) hay mã app. Chạy chỉ đọc trên DB máy thu (bản chép M5):
--   PGOPTIONS='-c default_transaction_read_only=on' psql "$DATABASE_URL" -f dem-du-an-dat.sql
-- Ba vế, viết lại bằng EXISTS thay cho chuỗi CTE của view:
--   (a) nút có liên kết `noi` qua nguồn danh mục: dòng project_links mang thẻ luật chưa đảo (mọi nguồn, kể cả S06) mà không phải
--       căn cứ `ung-vien`, hoặc căn cứ `noi-tay`; hay dòng `noi` của s08_project_links;
--   (b) một khu trong area_ids của nút là phường/xã (`submarket`);
--   (c) có tin sống gắn dự án (offer_project `mot_du_an`, tin bán hoặc thuê dài hạn, nguồn khác S02, S08) hoặc có quỹ căn CĐT
--       (dòng quỹ S08 của mã S08 đã nối, hay dòng quỹ S09 của mã S09 đã nối).
-- Mỗi dòng một nút đạt, kèm cờ từng căn cứ của vế (a) để in số dự án theo nguồn cạnh Coverage.
WITH du_an AS (
  SELECT n.id, n.area_ids FROM asset_nodes n WHERE n.node_type = 'project'
),
the_luat AS (  -- dòng nối của project_links còn hiệu lực theo thẻ luật hay duyệt tay
  SELECT l.asset_node_id AS id, l.source,
         (l.can_cu = 'noi-tay') AS tay,
         (l.rule_id IS NOT NULL
          AND coalesce(l.can_cu, '') <> 'ung-vien'
          AND EXISTS (SELECT 1 FROM project_link_rules r WHERE r.id = l.rule_id AND r.dao_at IS NULL)) AS luat
    FROM project_links l
   WHERE l.status = 'noi'
),
ma_s08 AS (  -- mọi mã S08 đã nối của nút (để tìm quỹ)
  SELECT asset_node_id AS id, source_project_id AS ma FROM project_links WHERE status = 'noi' AND source = 'S08'
  UNION SELECT asset_node_id, project_id FROM s08_project_links WHERE status = 'noi'
),
ma_s09 AS (
  SELECT asset_node_id AS id, source_project_id AS ma FROM project_links WHERE status = 'noi' AND source = 'S09'
),
co AS (
  SELECT d.id,
         EXISTS (SELECT 1 FROM the_luat t WHERE t.id = d.id AND t.luat AND t.source = 'S08') AS s08_the_luat,
         EXISTS (SELECT 1 FROM the_luat t WHERE t.id = d.id AND t.luat AND t.source = 'S09') AS s09_the_luat,
         EXISTS (SELECT 1 FROM the_luat t WHERE t.id = d.id AND t.luat AND t.source = 'S06') AS s06_the_luat,
         EXISTS (SELECT 1 FROM the_luat t WHERE t.id = d.id AND t.luat AND t.source NOT IN ('S06', 'S08', 'S09')) AS khac_the_luat,
         EXISTS (SELECT 1 FROM the_luat t WHERE t.id = d.id AND t.tay) AS noi_tay,
         EXISTS (SELECT 1 FROM s08_project_links s WHERE s.asset_node_id = d.id AND s.status = 'noi') AS s08_links,
         EXISTS (SELECT 1 FROM areas a WHERE a.id = ANY (d.area_ids) AND a.region_type = 'submarket') AS co_xa,
         EXISTS (SELECT 1 FROM offer_project op JOIN sale_offers s ON s.offer_id = op.offer_id
                  WHERE op.project_node_id = d.id AND op.status = 'mot_du_an'
                    AND s.kind IN ('sale', 'rent_lt') AND s.source NOT IN ('S02', 'S08')) AS co_tin,
         (EXISTS (SELECT 1 FROM ma_s08 m JOIN stg_s08_inventory i ON i.project_id = m.ma WHERE m.id = d.id)
          OR EXISTS (SELECT 1 FROM ma_s09 m JOIN v_s09_db_quy_can q ON q.du_an_id::text = m.ma WHERE m.id = d.id)) AS co_quy
    FROM du_an d
)
SELECT id AS project_node_id, s08_the_luat, s09_the_luat, s06_the_luat, khac_the_luat, noi_tay, s08_links, co_tin, co_quy
  FROM co
 WHERE (s08_the_luat OR s09_the_luat OR s06_the_luat OR khac_the_luat OR noi_tay OR s08_links)
   AND co_xa
   AND (co_tin OR co_quy)
 ORDER BY id;
