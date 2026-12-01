-- dem.sql — số đếm của hồ sơ DV5 (chỉ đọc): trái tỉnh, tin S03 có khu vực, ô Định vị S03, nhãn trái tỉnh theo dạng cột.
-- Trái tỉnh: tin S03 (view sale_offers) có một dự án (view 105) mà tỉnh của cột ngoài tập tỉnh dự án — cùng định nghĩa với
-- probes/dem-phu-ca.sql dòng khac_tinh, không lọc offer_status.
SELECT
  count(*) FILTER (WHERE t.tinh_g IS NOT NULL AND t.ps IS NOT NULL AND NOT (t.tinh_g = ANY (t.ps))) AS trai_tinh,
  count(*) FILTER (WHERE t.cot IS NOT NULL)                                                        AS co_khu_vuc,
  count(*) FILTER (WHERE t.mot_du_an)                                                              AS dinh_vi,
  count(*)                                                                                         AS tin_s03,
  count(*) FILTER (WHERE t.ly_do AND t.loai = 'submarket')                                        AS doi_phuong,
  count(*) FILTER (WHERE t.ly_do AND t.loai = 'market')                                           AS ve_tinh,
  count(*) FILTER (WHERE t.ly_do AND t.cot IS NULL)                                               AS de_trong
FROM (
  SELECT o.area_id AS cot, a.region_type AS loai, p.offer_id IS NOT NULL AS mot_du_an,
         CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END AS tinh_g,
         coalesce(o.field_provenance -> 'area_id' ->> 'ly_do' = 'trai-tinh-du-an', false) AS ly_do,
         (SELECT array_agg(DISTINCT CASE WHEN x.region_type = 'market' THEN x.id ELSE x.parent_id END)
            FROM areas x WHERE x.id = ANY (n.area_ids)
             AND CASE WHEN x.region_type = 'market' THEN x.id ELSE x.parent_id END IS NOT NULL) AS ps
    FROM sale_offers o
    LEFT JOIN offer_project p ON p.offer_id = o.offer_id AND p.status = 'mot_du_an'
    LEFT JOIN asset_nodes n ON n.id = p.project_node_id
    LEFT JOIN areas a ON a.id = o.area_id
   WHERE o.source = 'S03'
) t;
