-- dem-noi-s06.sql — hồ sơ noi-du-an-s06 (DA7) AC-7 / E7: đếm ĐỘC LẬP với mã của vòng (không dùng câu đọc của noi-du-an-s06.mjs).
-- Một dòng mỗi mã dự án S06 có từ 10 tin căn hộ đang rao, kèm trạng thái nối hiện có, hạng nút và dấu «người đã quyết trên tờ chưa
-- đảo». do-noi-s06.mjs đọc tệp này: số dòng = số mã ≥10 tin; mã chua_noi không người quyết, lý do không mở đầu «nguoi:» = hàng của
-- tờ quyết. Chỉ đọc.
WITH tin AS (
  SELECT c.payload ->> 'projectid' AS ma, count(*) AS so_tin
    FROM sale_offer_records r
    JOIN stg_chotot_ads c ON c.list_id::text = r.originating_system_key
   WHERE r.source = 'S06'
     AND r.property_type = 'apartment'
     AND r.retired_at IS NULL
     AND r.superseded_by IS NULL
     AND coalesce(c.payload ->> 'projectid', '') <> ''
   GROUP BY 1
  HAVING count(*) >= 10
)
SELECT t.ma,
       t.so_tin::int AS so_tin,
       pl.status,
       pl.ly_do,
       pl.asset_node_id::int AS node_id,
       n.catalog_tier,
       coalesce(lr.can_cu = 'S06-nguoi-duyet' AND lr.dao_at IS NULL, false) AS nguoi_quyet
  FROM tin t
  LEFT JOIN project_links pl ON pl.source = 'S06' AND pl.source_project_id = t.ma
  LEFT JOIN asset_nodes n ON n.id = pl.asset_node_id
  LEFT JOIN project_link_rules lr ON lr.id = pl.rule_id
 ORDER BY t.ma;
