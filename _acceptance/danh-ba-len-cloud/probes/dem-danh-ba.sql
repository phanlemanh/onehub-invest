-- dem-danh-ba.sql — DN4 E10, E11: câu đếm ĐỘC LẬP số dòng danh bạ được lên cloud, một dòng (bang, n) mỗi bảng.
-- Viết lại luật từ hợp đồng (AC-1, AC-9), KHÔNG đọc v_toa_l4 hay câu đọc của pipeline/sync-cloud.mjs: nếu hai bên cùng sai một
-- chỗ thì phép so lệch 0 vô nghĩa, nên luật L4 ở đây viết bằng GROUP BY … HAVING thay cho EXISTS của view.
-- Luật: toà L4 = toà active có ít nhất một căn active mà thuộc tính property_sub_type thắng là 'house'. Vật của toà L4 (toà, trục,
-- căn, bí danh của chúng) không lên; bí danh người (object_key bắt đầu pty_) không lên.
-- Chạy: psql -X -A -F ' ' -t -v ON_ERROR_STOP=1 -f dem-danh-ba.sql (trên máy thu: READ ONLY; trên cloud chỉ các dòng bảng).
-- registry_catalog_counts gom theo nút nên số dòng phụ thuộc phép nối; câu này đếm TỔNG n theo nguồn thẳng từ dòng nguồn (rcc_n_<nguồn>),
-- bên so cộng n của payload theo nguồn. project_attributes chờ DA15 ở main.

BEGIN TRANSACTION READ ONLY;

WITH dn4_l4 AS (
SELECT u.building_key
  FROM units u
  JOIN buildings b ON b.building_key = u.building_key AND b.status = 'active'
  LEFT JOIN v_unit_thuoc_tinh t ON t.unit_key = u.unit_key
 WHERE u.status = 'active'
 GROUP BY u.building_key
HAVING count(*) FILTER (WHERE t.property_sub_type = 'house') > 0
), dn4_vat_l4 AS (
SELECT building_key AS object_key FROM dn4_l4
UNION ALL
SELECT s.stack_key FROM stacks s WHERE s.building_key IN (SELECT building_key FROM dn4_l4)
UNION ALL
SELECT u.unit_key FROM units u WHERE u.building_key IN (SELECT building_key FROM dn4_l4)
)
SELECT 'buildings' AS bang, count(*) AS n FROM buildings WHERE building_key NOT IN (SELECT building_key FROM dn4_l4)
UNION ALL
SELECT 'stacks', count(*) FROM stacks WHERE building_key NOT IN (SELECT building_key FROM dn4_l4)
UNION ALL
SELECT 'units', count(*) FROM units WHERE building_key NOT IN (SELECT building_key FROM dn4_l4)
UNION ALL
SELECT 'registry_aliases', count(*) FROM registry_aliases
 WHERE object_key !~ '^pty_' AND object_key NOT IN (SELECT object_key FROM dn4_vat_l4)
UNION ALL
SELECT 'project_links', count(*) FROM project_links
UNION ALL
SELECT 's08_project_links', count(*) FROM s08_project_links
UNION ALL
SELECT 's10_project_links', count(*) FROM s10_project_links
UNION ALL
SELECT 'project_link_rules', count(*) FROM project_link_rules
UNION ALL
SELECT 'toa_nut_vung', count(*) FROM v_toa_nut_vung WHERE building_key NOT IN (SELECT building_key FROM dn4_l4)
UNION ALL
SELECT 'registry_buildings', count(*) FROM registry_buildings WHERE building_key NOT IN (SELECT building_key FROM dn4_l4)
UNION ALL
SELECT 'l4_toa', count(*) FROM dn4_l4
UNION ALL
SELECT 'l4_can', count(*) FROM units WHERE building_key IN (SELECT building_key FROM dn4_l4)
UNION ALL
SELECT 'l4_bi_danh', count(*) FROM registry_aliases
 WHERE object_key !~ '^pty_' AND object_key IN (SELECT object_key FROM dn4_vat_l4)
UNION ALL
SELECT 'bi_danh_nguoi', count(*) FROM registry_aliases WHERE object_key ~ '^pty_'
UNION ALL
SELECT 'rcc_n_S08', count(DISTINCT project_id) FROM stg_s08_project
UNION ALL
SELECT 'rcc_n_S09', count(*) FROM v_s09_du_an_moi
UNION ALL
SELECT 'rcc_n_S09-quy-du-an', count(DISTINCT du_an_id) FROM v_s09_db_quy_can
UNION ALL
SELECT 'rcc_n_S09-quy-can', count(*) FROM v_s09_db_quy_can
UNION ALL
SELECT 'rcc_n_S09-quy-co-gia', count(*) FROM v_s09_db_quy_can WHERE gia_ban_min IS NOT NULL OR gia_ban_max IS NOT NULL;

ROLLBACK;
