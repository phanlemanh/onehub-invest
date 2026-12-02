-- dem.sql — PL37 E9: câu đếm độc lập (không dùng mã app) số tin S03 căn hộ hiện toà hoặc phân khu sau hàng, theo luật của design §2:
-- tin gắn nút (offer_registry_link muc toa/truc/can/phan_khu) → tên Danh bạ khi có; tin chưa gắn → block_raw, rồi building_name_post;
-- phân khu theo tin đăng. Đếm tin có ít nhất một dòng. $1 = true để bỏ phần tên Danh bạ (đo riêng phần đọc từ bài).
SELECT o.kind,
       count(*) AS tong,
       count(*) FILTER (WHERE nullif(btrim(o.block_raw), '') IS NOT NULL) AS truoc,
       count(*) FILTER (WHERE CASE WHEN l.muc IN ('toa', 'truc', 'can', 'phan_khu') AND NOT $1
                                   THEN coalesce(nullif(btrim(rb.building_name), ''), nullif(btrim(n.name), '')) IS NOT NULL
                                   ELSE coalesce(nullif(btrim(o.block_raw), ''), nullif(btrim(o.building_name_post), ''),
                                                 nullif(btrim(o.subdivision_name_post), '')) IS NOT NULL END) AS sau,
       count(*) FILTER (WHERE l.muc IN ('toa', 'truc', 'can', 'phan_khu') AND NOT $1
                          AND nullif(btrim(o.block_raw), '') IS NOT NULL AND rb.building_name IS NULL AND n.name IS NULL) AS gan_mat_dong
  FROM sale_offers o
  LEFT JOIN offer_registry_link l ON l.offer_id = o.offer_id
  LEFT JOIN registry_buildings rb ON rb.building_key = l.building_key
  LEFT JOIN asset_nodes n ON n.id = l.subzone_node_id
 WHERE o.source = 'S03' AND o.property_type = 'apartment'
 GROUP BY o.kind ORDER BY o.kind;
