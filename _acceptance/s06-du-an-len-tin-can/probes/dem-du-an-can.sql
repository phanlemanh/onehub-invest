-- dem-du-an-can.sql — hồ sơ s06-du-an-len-tin-can (DS2) AC-5: câu đếm ĐỘC LẬP, viết từ luật §3.1 của design.md, không gọi mã của bộ.
-- Khác cách của pipeline/lib/du-an-can.mjs ở hai chỗ: đi cây TỪ TRÊN XUỐNG (mỗi nút không phải dự án nhận dự án gần nhất phía trên
-- nó), và đọc thẳng bảng thô (sale_offer_records, stg_chotot_ads, registry_aliases) thay vì view sale_offers, s06_offer_project.
-- Chỉ đúng cho ô TRỐNG (bản chép trước lượt bật: thước kiểm 0 căn có project_node trước khi bật). Chỉ đọc.
WITH RECURSIVE xuong AS (
  SELECT id AS nut, id AS du_an FROM asset_nodes WHERE node_type = 'project'
  UNION ALL
  SELECT n.id, x.du_an FROM xuong x JOIN asset_nodes n ON n.parent_id = x.nut AND n.node_type <> 'project'
),
tin AS (
  SELECT po.property_id, x.du_an
    FROM property_offers po
    JOIN properties p ON p.id = po.property_id AND p.project_node IS NULL
    JOIN sale_offer_records r ON r.offer_id = po.offer_id
     AND r.retired_at IS NULL AND r.superseded_by IS NULL AND r.offer_status = 'active'
    LEFT JOIN stg_chotot_ads s ON r.source = 'S06' AND r.property_type = 'apartment' AND s.list_id::text = r.originating_system_key
    LEFT JOIN registry_aliases a ON a.source = 'S06' AND a.kind = 'ma_nguon' AND a.retired_at IS NULL
     AND a.object_key LIKE 'node:%' AND a.value = 'du_an/' || (s.payload ->> 'projectid')
    LEFT JOIN xuong x ON x.nut::text = substring(a.object_key FROM 6)
),
can AS (SELECT property_id, count(DISTINCT du_an) AS n FROM tin GROUP BY property_id),
s06 AS (
  SELECT count(*) AS tat_ca, count(*) FILTER (WHERE op.status = 'mot_du_an') AS co_du_an
    FROM sale_offers o LEFT JOIN offer_project op ON op.offer_id = o.offer_id
   WHERE o.source = 'S06' AND o.property_type = 'apartment' AND o.offer_status = 'active'
)
SELECT (SELECT count(*) FROM can WHERE n = 1)::int AS can_du_an,
       (SELECT count(*) FROM can WHERE n >= 2)::int AS xung_dot,
       (SELECT tat_ca FROM s06)::int AS tin_s06_can_ho,
       (SELECT co_du_an FROM s06)::int AS tin_s06_co_du_an;
