-- 148_gan_tin_len_cloud.sql — VT1 gan-tin-len-cloud: hai view chỉ đọc để sync-cloud chở nơi gắn danh bạ của tin lên cloud.
-- docs/superpowers/specs/2026-12-01-gan-tin-len-cloud-design.md · _acceptance/gan-tin-len-cloud/ (Cổng Phạm vi Mạnh duyệt 01/12)
-- RESO DD 2.1 (audit 30/11 mục 3d): tin (Property) và toà (Building) gặp nhau qua UniversalPropertyId; căn là
-- UniversalPropertySubId + UnitFloorLocation trên tin; dự án, phân khu là nút họ Vùng (asset_nodes, đã lên cloud).
--   offer_registry_link — một dòng mỗi tin sống có nơi gắn hay xung đột ở ba view gắn (offer_project, offer_building, offer_unit):
--     muc = mức sâu nhất đã chốt (du_an · phan_khu · toa · truc · can), NULL khi chỉ có xung đột; cột của mức chưa tới là NULL;
--     xung_dot + xung_dot_muc (du_an · toa · truc) theo Hỏi-3 Cổng Phạm vi (chở cờ, không chở phần gắn của mức xung đột).
--     UPI chỉ lấy từ toà active (offer_building đã lọc), nên mọi UPI có dòng ở registry_buildings.
--   registry_buildings — một dòng mỗi toà active: UPI, nút vùng theo v_toa_nut_vung, tên toà theo thứ tự nguồn S09 → S08 → S16 → S03
--     (cùng THU_TU_TEN của data-api/src/routes/properties.ts), cùng nguồn thì bí danh cũ nhất (first_seen, id).
-- Không sync cloud nguyên view: sync-cloud chép thành BẢNG cùng tên trên cloud (docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql,
-- áp theo _acceptance/gan-tin-len-cloud/ap.md). Tên toà đi qua bộ che tên nguồn HT26 như mọi ô của bảng FILL.
-- Áp lại được (CREATE OR REPLACE VIEW). Lùi: DROP VIEW IF EXISTS offer_registry_link, registry_buildings;

CREATE OR REPLACE VIEW offer_registry_link AS
WITH op AS MATERIALIZED (SELECT offer_id, project_node_id, status, evidence FROM offer_project),
     ob AS MATERIALIZED (SELECT offer_id, status, muc, building_key, upi, subzone_node_id FROM offer_building),
     ou AS MATERIALIZED (SELECT offer_id, status, muc, stack_key, floor, unit_key FROM offer_unit),
     ids AS (SELECT offer_id FROM op UNION SELECT offer_id FROM ob UNION SELECT offer_id FROM ou)
SELECT i.offer_id,
       CASE WHEN ou.status = 'gan' AND ou.muc = 'can' THEN 'can'
            WHEN ou.status = 'gan' AND ou.muc = 'truc' THEN 'truc'
            WHEN ob.status = 'gan' AND ob.muc = 'toa' THEN 'toa'
            WHEN ob.status = 'gan' AND ob.muc = 'vung' THEN 'phan_khu'
            WHEN op.status = 'mot_du_an' THEN 'du_an' END AS muc,
       CASE WHEN op.status = 'mot_du_an' THEN op.project_node_id END AS project_node_id,
       CASE WHEN op.status = 'mot_du_an' THEN op.evidence END AS project_evidence,
       CASE WHEN ob.status = 'gan' AND ob.muc = 'vung' THEN ob.subzone_node_id END AS subzone_node_id,
       CASE WHEN ob.status = 'gan' AND ob.muc = 'toa' THEN ob.upi END AS universal_property_id,
       CASE WHEN ob.status = 'gan' AND ob.muc = 'toa' THEN ob.building_key END AS building_key,
       CASE WHEN ou.status = 'gan' AND ou.muc IN ('truc', 'can') THEN ou.stack_key END AS stack_key,
       CASE WHEN ou.status = 'gan' AND ou.muc = 'can' THEN ou.floor END AS unit_floor_location,
       CASE WHEN ou.status = 'gan' AND ou.muc = 'can' THEN ou.unit_key END AS unit_key,
       CASE WHEN ou.status = 'gan' AND ou.muc = 'can' THEN u.sub_id
            WHEN ou.status = 'gan' AND ou.muc = 'truc' THEN ou.stack_key END AS universal_property_sub_id,
       (op.status = 'xung_dot' OR ob.status = 'xung_dot' OR ou.status = 'xung_dot') IS TRUE AS xung_dot,
       CASE WHEN ou.status = 'xung_dot' THEN 'truc' WHEN ob.status = 'xung_dot' THEN 'toa'
            WHEN op.status = 'xung_dot' THEN 'du_an' END AS xung_dot_muc
  FROM ids i
  JOIN sale_offers s ON s.offer_id = i.offer_id
  LEFT JOIN op ON op.offer_id = i.offer_id
  LEFT JOIN ob ON ob.offer_id = i.offer_id
  LEFT JOIN ou ON ou.offer_id = i.offer_id
  LEFT JOIN units u ON u.unit_key = ou.unit_key
;

CREATE OR REPLACE VIEW registry_buildings AS
SELECT b.building_key, b.upi AS universal_property_id, v.region_node_id, t.value AS building_name, b.iso_region, b.catalog_tier
  FROM buildings b
  LEFT JOIN v_toa_nut_vung v ON v.building_key = b.building_key
  LEFT JOIN LATERAL (
    SELECT a.value FROM registry_aliases a
     WHERE a.object_key = b.building_key AND a.kind = 'ten' AND a.retired_at IS NULL
       AND a.source = ANY (ARRAY['S09', 'S08', 'S16', 'S03'])
     ORDER BY array_position(ARRAY['S09', 'S08', 'S16', 'S03'], a.source), a.first_seen, a.id
     LIMIT 1) t ON true
 WHERE b.status = 'active'
;

COMMENT ON VIEW offer_registry_link IS
  'VT1: nơi gắn danh bạ đã phân xử của mỗi tin sống (UPI, SubId, mức gắn, cờ xung đột); chỉ đọc, sync-cloud chép thành bảng trên cloud';
COMMENT ON VIEW registry_buildings IS
  'VT1: toà active của danh bạ (khoá, UPI, nút vùng, tên toà theo S09 → S08 → S16 → S03); chỉ đọc, sync-cloud chép thành bảng trên cloud';
