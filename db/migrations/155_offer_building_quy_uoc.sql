-- 155_offer_building_quy_uoc.sql — GCQ2 ghi-suy-ra-tu-quy-uoc-nhom: view offer_building nhận toà suy ra từ quy ước nhóm (rule
-- quy-uoc-nhom-toa), xếp DƯỚI bốn rule ghép toà của PL20 — chữ bài thắng.
-- _acceptance/ghi-suy-ra-tu-quy-uoc-nhom/design.md §3 D3, D8 · contract AC-5, AC-6 (Mạnh duyệt 02/12) · số 155 do giám sát cấp 02/12.
-- Thân view chép từ 131 (§4), chỉ đổi điều kiện rule_id của CTE phat_bieu: dòng universal_property_id của rule quy-uoc-nhom-toa chỉ
-- được tính khi KHÔNG bài nào của tin có dòng universal_property_id sống của bốn rule ghep-toa-* (rào thứ hai; đường thứ nhất là
-- bước ghi lib/toa-quy-uoc-nhom.mjs không ghi, và rút, ở tin đã ghép toà). Đầu ra cùng cột, cùng thứ tự với 131; offer_unit (131,
-- 138) đọc view này không đổi.
-- Không đổi bảng, ràng buộc hay trigger: field_assertions đã nhận universal_property_id từ 117. RESO: UniversalPropertyId (ADR-0016).
-- KHÔNG sync cloud: field_assertions và offer_building chỉ ở máy thu (như 117, 131). Chạy lại an toàn (CREATE OR REPLACE).
-- Lùi: UPDATE field_assertions SET retracted_at = now(), retract_reason = 'lui-155' WHERE rule_id = 'quy-uoc-nhom-toa'
--      AND retracted_at IS NULL; rồi chạy lại khối «4. offer_building» của 131_ghep_truc_can_tren_tin.sql (thân cũ).

DO $$
BEGIN
  IF to_regclass('public.offer_building') IS NULL OR to_regclass('public.offer_unit') IS NULL THEN
    RAISE EXCEPTION '155: cần áp 117 và 131 trước';
  END IF;
END $$;

CREATE OR REPLACE VIEW offer_building AS
WITH RECURSIVE to_tien AS (
  SELECT id AS node_id, id AS cur_id, parent_id, 0 AS sau FROM asset_nodes
  UNION ALL
  SELECT t.node_id, n.id, n.parent_id, t.sau + 1
    FROM to_tien t JOIN asset_nodes n ON n.id = t.parent_id
   WHERE t.sau < 16
),
chuoi AS MATERIALIZED (SELECT node_id, array_agg(cur_id) AS ds FROM to_tien GROUP BY node_id),
toa_vung AS MATERIALIZED (SELECT building_key, region_node_id FROM v_toa_nut_vung),
phat_bieu AS (
  SELECT o.offer_id, p.post_id, f.field, f.value
    FROM sale_offers o
   CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
    JOIN field_assertions f ON f.subject_key = 'S03:' || p.post_id
     AND f.field IN ('universal_property_id', 'subzone_node_id')
     AND f.retracted_at IS NULL
     AND (f.rule_id IN ('ghep-toa-cot', 'ghep-toa-cot-chuan', 'ghep-toa-chu-model', 'ghep-toa-model')
          OR (f.rule_id = 'quy-uoc-nhom-toa' AND f.field = 'universal_property_id'
              -- rao-chu-bai-thang: tin đã có toà từ chữ bài (ghép toà) thì toà quy ước không được tính
              AND NOT EXISTS (
                SELECT 1 FROM unnest(o.post_ids) AS q(post_id)
                  JOIN field_assertions g ON g.subject_key = 'S03:' || q.post_id
                 WHERE g.field = 'universal_property_id' AND g.retracted_at IS NULL
                   AND g.rule_id IN ('ghep-toa-cot', 'ghep-toa-cot-chuan', 'ghep-toa-chu-model', 'ghep-toa-model'))
              -- /rao-chu-bai-thang
             ))
    LEFT JOIN buildings b ON f.field = 'universal_property_id' AND b.upi = f.value
   WHERE o.source = 'S03' AND (f.field <> 'universal_property_id' OR b.status = 'active')
),
gom AS MATERIALIZED (
  SELECT offer_id, count(DISTINCT post_id)::integer AS n_posts,
         array_agg(DISTINCT value) FILTER (WHERE field = 'universal_property_id') AS upis,
         array_agg(DISTINCT value::bigint) FILTER (WHERE field = 'subzone_node_id') AS vungs
    FROM phat_bieu GROUP BY offer_id
),
vung_sau AS (
  SELECT DISTINCT ON (g.offer_id) g.offer_id, c.node_id
    FROM gom g
   CROSS JOIN LATERAL unnest(g.vungs) AS u(id)
    JOIN chuoi c ON c.node_id = u.id
   WHERE g.vungs <@ c.ds
   ORDER BY g.offer_id, cardinality(c.ds) DESC, c.node_id
),
xet AS (
  SELECT g.offer_id, g.n_posts, g.upis, g.vungs, b.building_key, b.upi, s.node_id AS vung,
         COALESCE(cardinality(g.upis) = 1 AND (g.vungs IS NULL OR COALESCE(g.vungs <@ c.ds, false)), false) AS toa_hop_le
    FROM gom g
    LEFT JOIN buildings b ON cardinality(g.upis) = 1 AND b.upi = g.upis[1]
    LEFT JOIN toa_vung v ON v.building_key = b.building_key
    LEFT JOIN chuoi c ON c.node_id = v.region_node_id
    LEFT JOIN vung_sau s ON s.offer_id = g.offer_id
)
SELECT offer_id,
       CASE WHEN toa_hop_le OR (upis IS NULL AND vung IS NOT NULL) THEN 'gan' ELSE 'xung_dot' END AS status,
       CASE WHEN toa_hop_le THEN 'toa' WHEN upis IS NULL AND vung IS NOT NULL THEN 'vung' END AS muc,
       CASE WHEN toa_hop_le THEN building_key END AS building_key,
       CASE WHEN toa_hop_le THEN upi END AS upi,
       CASE WHEN NOT toa_hop_le AND upis IS NULL THEN vung END AS subzone_node_id,
       n_posts
  FROM xet;

COMMENT ON VIEW offer_building IS
  'PL20 + GCQ2 (155): toà, vùng của tin S03 từ phát biểu ghép toà; toà từ quy ước nhóm (quy-uoc-nhom-toa) chỉ khi tin không có toà ghép từ chữ bài; chỉ máy thu';
