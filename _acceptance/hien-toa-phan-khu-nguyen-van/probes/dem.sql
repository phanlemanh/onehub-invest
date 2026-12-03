-- dem.sql — PL37 E9: câu tính độc lập (không dùng mã app) cho từng tin S03 căn hộ: Trang tin sau hàng có dòng toà hay phân khu không
-- (sau), và trước hàng có dòng toà VT0 không (truoc). Luật design §2 + GS 02/12: tin gắn nút → tên Danh bạ khi Danh bạ có tên, không có
-- thì giữ giá trị theo tin đăng; tin chưa gắn → block_raw rồi building_name_post; phân khu theo tin đăng.
SELECT o.offer_id, o.kind,
       nullif(btrim(o.block_raw), '') IS NOT NULL AS truoc,
       coalesce(CASE WHEN l.muc IN ('toa', 'truc', 'can', 'phan_khu') AND nullif(btrim(rb.building_name), '') IS NOT NULL THEN rb.building_name
                     ELSE coalesce(nullif(btrim(o.block_raw), ''), nullif(btrim(o.building_name_post), '')) END,
                CASE WHEN l.muc IN ('toa', 'truc', 'can', 'phan_khu') AND nullif(btrim(n.name), '') IS NOT NULL THEN n.name
                     ELSE nullif(btrim(o.subdivision_name_post), '') END) IS NOT NULL AS sau
  FROM sale_offers o
  LEFT JOIN offer_registry_link l ON l.offer_id = o.offer_id
  LEFT JOIN registry_buildings rb ON rb.building_key = l.building_key
  LEFT JOIN asset_nodes n ON n.id = l.subzone_node_id
 WHERE o.source = 'S03' AND o.property_type = 'apartment';
