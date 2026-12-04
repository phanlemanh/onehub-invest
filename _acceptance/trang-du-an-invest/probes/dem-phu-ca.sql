-- DA13 bảng phủ ca: chạy chỉ đọc trên DB máy thu (PGOPTIONS='-c default_transaction_read_only=on'). 2026-12-04.
WITH p AS (SELECT id, name, catalog_tier, area_ids FROM asset_nodes WHERE node_type='project'),
lk AS (
  SELECT l.asset_node_id id, l.source, l.source_project_id ma,
    (l.rule_id IS NOT NULL AND r.dao_at IS NULL) qua_the, l.can_cu
  FROM project_links l LEFT JOIN project_link_rules r ON r.id=l.rule_id WHERE l.status='noi'
  UNION ALL SELECT asset_node_id, 'S08', project_id, false, 'noi-tay' FROM s08_project_links WHERE status='noi'
),
cay AS (  -- nút gốc dự án + con cháu (phân khu)
  WITH RECURSIVE c AS (SELECT id goc, id FROM p UNION ALL SELECT c.goc, n.id FROM asset_nodes n JOIN c ON n.parent_id=c.id) SELECT * FROM c
),
toa AS (SELECT c.goc id, count(DISTINCT b.building_key) n FROM cay c JOIN v_toa_nut_vung v ON v.region_node_id=c.id JOIN buildings b ON b.building_key=v.building_key AND b.status='active' GROUP BY 1),
tin AS (SELECT project_node_id id, count(DISTINCT offer_id) n FROM offer_project WHERE status='mot_du_an' GROUP BY 1),
tin_cloud AS (SELECT project_node_id id, count(DISTINCT offer_id) n FROM offer_registry_link WHERE project_node_id IS NOT NULL GROUP BY 1),
s08 AS (SELECT lk.id, count(*) n, count(i.apartment_price) gia FROM lk JOIN stg_s08_inventory i ON i.project_id=lk.ma WHERE lk.source='S08' GROUP BY 1),
s09 AS (SELECT lk.id, count(*) n, count(q.gia_ban_min) gia FROM lk JOIN v_s09_db_quy_can q ON q.du_an_id::text=lk.ma WHERE lk.source='S09' GROUP BY 1),
s10 AS (SELECT asset_node_id id, count(*) n, count(list_price_vnd) gia FROM s10_quy_can_du_an WHERE asset_node_id IS NOT NULL GROUP BY 1),
s16 AS (SELECT c.goc id, count(*) gia FROM cay c JOIN v_toa_nut_vung v ON v.region_node_id=c.id JOIN units u ON u.building_key=v.building_key JOIN v_s16_gia_cdt g ON g.unit_key=u.unit_key GROUP BY 1),
s08p AS (SELECT DISTINCT ON (lk.id) lk.id, sp.investor, sp.project_type, sp.ownership_type_raw, sp.total_area_raw, sp.progress_raw
         FROM lk JOIN stg_s08_project sp ON sp.project_id=lk.ma WHERE lk.source='S08' ORDER BY lk.id, sp.fetched_at DESC),
f AS (
SELECT p.id, p.catalog_tier,
  EXISTS (SELECT 1 FROM lk WHERE lk.id=p.id AND lk.source<>'S06' AND (lk.qua_the OR lk.can_cu='noi-tay')) a_dm,
  EXISTS (SELECT 1 FROM lk WHERE lk.id=p.id AND lk.source='S06' AND lk.qua_the) a_s06,
  EXISTS (SELECT 1 FROM unnest(p.area_ids) a JOIN areas ar ON ar.id=a WHERE ar.region_type='submarket') xa,
  coalesce(tin.n,0) tin, coalesce(tin_cloud.n,0) tin_cloud,
  coalesce(s08.n,0)+coalesce(s09.n,0)+coalesce(s10.n,0) quy, coalesce(s08.gia,0)+coalesce(s09.gia,0)+coalesce(s10.gia,0)+coalesce(s16.gia,0) gia_cdt,
  coalesce(toa.n,0) toa, s08p.investor IS NOT NULL AND s08p.investor<>'' cdt, s08p.ownership_type_raw IS NOT NULL AND s08p.ownership_type_raw<>'' phap_ly,
  s08p.total_area_raw IS NOT NULL AND s08p.total_area_raw<>'' quy_mo, s08p.progress_raw IS NOT NULL AND s08p.progress_raw<>'' tien_do
FROM p LEFT JOIN tin USING (id) LEFT JOIN tin_cloud USING (id) LEFT JOIN s08 USING (id) LEFT JOIN s09 USING (id) LEFT JOIN s10 USING (id)
  LEFT JOIN s16 USING (id) LEFT JOIN toa USING (id) LEFT JOIN s08p USING (id))
SELECT bien, count(*) du_an,
  count(*) FILTER (WHERE tin>0) co_tin, sum(tin) tong_tin, count(*) FILTER (WHERE tin_cloud>0) co_tin_cloud,
  count(*) FILTER (WHERE quy>0) co_quy, count(*) FILTER (WHERE gia_cdt>0) co_gia_cdt, count(*) FILTER (WHERE toa>0) co_toa,
  count(*) FILTER (WHERE cdt) co_cdt, count(*) FILTER (WHERE phap_ly) co_phap_ly, count(*) FILTER (WHERE quy_mo) co_quy_mo, count(*) FILTER (WHERE tien_do) co_tien_do
FROM (
  SELECT 'tat_ca' bien, * FROM f
  UNION ALL SELECT 'chat: dm_qua_the+xa+(tin|quy)', * FROM f WHERE a_dm AND xa AND (tin>0 OR quy>0)
  UNION ALL SELECT 'rong: (dm|s06)_qua_the+xa+(tin|quy)', * FROM f WHERE (a_dm OR a_s06) AND xa AND (tin>0 OR quy>0)
  UNION ALL SELECT 'rong+xac_minh', * FROM f WHERE (a_dm OR a_s06 OR catalog_tier='xac_minh') AND xa AND (tin>0 OR quy>0)
  UNION ALL SELECT 'loai: khong_xa', * FROM f WHERE (a_dm OR a_s06) AND NOT xa
  UNION ALL SELECT 'loai: khong_tin_khong_quy', * FROM f WHERE (a_dm OR a_s06) AND xa AND tin=0 AND quy=0
  UNION ALL SELECT 'loai: chua_qua_the', * FROM f WHERE NOT (a_dm OR a_s06)
) x GROUP BY bien ORDER BY bien;
