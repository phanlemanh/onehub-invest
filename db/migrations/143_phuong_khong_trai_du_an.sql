-- 143_phuong_khong_trai_du_an.sql — DV5 phuong-khong-trai-du-an: tin S03 có dự án mà khu vực G trên cột nằm ở tỉnh khác tỉnh
-- của dự án thì cột không giữ G (Mạnh duyệt Cổng Phạm vi 30/11, Hỏi-1..3 theo khuyến nghị; GS phán lối B 30/11).
-- docs/superpowers/specs/2026-11-30-phuong-khong-trai-du-an-design.md · _acceptance/phuong-khong-trai-du-an/
-- Luật (hàm mới, KHÔNG định nghĩa lại hàm resolve_offer_area_du_an của 099/102):
--   tin S03, đúng một dự án gốc (cùng định nghĩa view 105: bài của tin → phát biểu project_node_id sống → đi parent_id tới nút
--   'project' đầu tiên), dự án khai mã vùng, G khác trống và tỉnh của G không thuộc tập tỉnh dự án → «trái tỉnh»:
--   đúng một phường kế thừa → phường ấy (Hỏi-1); không thì dự án trọn một tỉnh → tỉnh ấy (Hỏi-2); còn lại → trống.
--   Nhãn {method registry_inherit, tier inferred, nguon du-an-trai-tinh, goc G, v <cột mới hay null>, ly_do trai-tinh-du-an}.
--   G trống không bao giờ trái tỉnh. Cùng tỉnh (kể cả khác phường dự án — Hỏi-3) → hàm này không chạm, luật 102 giữ.
--   Nhãn riêng (nguon khác 'du-an') để luật 102 không coi là của nó và không trả cột về G mỗi lượt.
--   Gỡ dự án hay dự án đổi tỉnh: G đọc từ goc của nhãn (so IS NOT DISTINCT FROM, kể cả v null) → cột về G, gỡ nhãn.
-- Chèn vào resolve_offer_fields (khuôn 099, thấy lời gọi thì bỏ qua): (a) lời gọi hàm mới đứng NGAY TRƯỚC lời gọi 099/102, để
-- 102 thấy cột đã xử; (b) bước dựng lại field_provenance giữ khoá area_id cả khi nguon là 'du-an-trai-tinh'.
-- Hiệu năng: tập dự án chỉ tính cho tin S03 có G, đi parent_id trên đúng các nút được trỏ tới — không gọi view 105 từng tin.
-- Áp lại được. Áp lại 099 hay 102 sau 143 không gỡ 143 (099 thấy lời gọi của nó thì bỏ qua; 102 chỉ định nghĩa hàm của nó).
-- Áp lên DB máy thu là bước triển khai riêng sau gộp (_acceptance/phuong-khong-trai-du-an/ap-may-thu/). Không DDL cloud.

CREATE OR REPLACE FUNCTION resolve_offer_area_trai_tinh(p_offer_ids text[])
RETURNS integer LANGUAGE sql AS $$
  WITH RECURSIVE o AS (
    SELECT r.offer_id, r.source, r.post_ids, r.originating_system_key, r.area_id AS cot, r.field_provenance -> 'area_id' AS fp,
           coalesce(r.field_provenance -> 'area_id' ->> 'nguon' = 'du-an-trai-tinh', false) AS la_nhan
      FROM sale_offer_records r
     WHERE r.source = 'S03' AND (p_offer_ids IS NULL OR r.offer_id = ANY (p_offer_ids))
  ), g AS (
    SELECT o.*, CASE WHEN o.la_nhan AND o.fp ->> 'v' IS NOT DISTINCT FROM o.cot THEN o.fp ->> 'goc' ELSE o.cot END AS goc
      FROM o
  ), pn AS (
    -- nút dự án được trỏ tới từ bài của tin có G (khuôn view 105)
    SELECT DISTINCT g.offer_id, fa.value::bigint AS node_id
      FROM g CROSS JOIN LATERAL unnest(g.post_ids) AS p(post_id)
      JOIN field_assertions fa ON fa.subject_key = g.source || ':' || p.post_id AND fa.field = 'project_node_id'
                              AND fa.retracted_at IS NULL AND fa.value ~ '^[0-9]+$'
     WHERE g.goc IS NOT NULL
  ), len AS (
    SELECT pn.offer_id, n.id, n.node_type, n.parent_id, 0 AS sau
      FROM pn JOIN asset_nodes n ON n.id = pn.node_id
    UNION ALL
    SELECT l.offer_id, n.id, n.node_type, n.parent_id, l.sau + 1
      FROM len l JOIN asset_nodes n ON n.id = l.parent_id
     WHERE l.node_type <> 'project' AND l.sau < 16
  ), du_an AS (
    SELECT offer_id, min(id) AS root_id FROM len WHERE node_type = 'project'
     GROUP BY offer_id HAVING count(DISTINCT id) = 1
  ), tinh_du_an AS (
    SELECT d.offer_id, array_agg(DISTINCT CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END) AS ps
      FROM du_an d JOIN asset_nodes n ON n.id = d.root_id
      JOIN areas a ON a.id = ANY (n.area_ids)
     WHERE CASE WHEN a.region_type = 'market' THEN a.id ELSE a.parent_id END IS NOT NULL
     GROUP BY d.offer_id
  ), x AS (
    SELECT g.offer_id, g.la_nhan, g.goc, g.source, g.originating_system_key, g.post_ids, t.ps,
           (t.ps IS NOT NULL
            AND CASE WHEN ar.region_type = 'market' THEN ar.id ELSE ar.parent_id END IS NOT NULL
            AND NOT (CASE WHEN ar.region_type = 'market' THEN ar.id ELSE ar.parent_id END = ANY (t.ps))) AS trai
      FROM g
      LEFT JOIN areas ar ON ar.id = g.goc
      LEFT JOIN tinh_du_an t ON t.offer_id = g.offer_id
  ), k AS (
    -- phường kế thừa (luật 102) chỉ cho tin trái tỉnh
    SELECT x.offer_id, array_agg(DISTINCT fa.value ORDER BY fa.value) AS ws
      FROM x CROSS JOIN LATERAL unnest(offer_subject_keys(x.source, x.originating_system_key, x.post_ids)) AS s(subject_key)
      JOIN field_assertions fa ON fa.subject_key = s.subject_key AND fa.retracted_at IS NULL
                              AND fa.resource_name = 'Property' AND fa.field = 'area_id'
                              AND fa.evidence_tier = 'inferred' AND fa.method = 'registry_inherit'
      JOIN areas aw ON aw.id = fa.value AND aw.region_type = 'submarket'
     WHERE x.trai
     GROUP BY x.offer_id
  ), muc AS (
    SELECT x.offer_id, x.la_nhan,
           CASE WHEN NOT x.trai THEN x.goc
                WHEN cardinality(k.ws) = 1 THEN k.ws[1]
                WHEN cardinality(x.ps) = 1 THEN x.ps[1] END AS cot_moi,
           x.trai
      FROM x LEFT JOIN k ON k.offer_id = x.offer_id
     WHERE x.trai OR x.la_nhan
  ), nhan AS (
    SELECT m.*, CASE WHEN m.trai
                     THEN jsonb_build_object('method', 'registry_inherit', 'tier', 'inferred', 'nguon', 'du-an-trai-tinh',
                                             'goc', g.goc, 'v', m.cot_moi, 'ly_do', 'trai-tinh-du-an') END AS nhan_moi
      FROM muc m JOIN g ON g.offer_id = m.offer_id
  ), upd AS (
    UPDATE sale_offer_records r SET
           area_id = m.cot_moi,
           field_provenance = CASE WHEN m.nhan_moi IS NOT NULL
                                   THEN coalesce(r.field_provenance, '{}'::jsonb) || jsonb_build_object('area_id', m.nhan_moi)
                                   ELSE r.field_provenance - 'area_id' END
      FROM nhan m
     WHERE r.offer_id = m.offer_id
       AND (r.area_id IS DISTINCT FROM m.cot_moi
            OR (m.nhan_moi IS NOT NULL AND r.field_provenance -> 'area_id' IS DISTINCT FROM m.nhan_moi)
            OR (m.nhan_moi IS NULL AND m.la_nhan))
    RETURNING 1
  )
  SELECT count(*)::int FROM upd
$$;

-- Chèn vào định nghĩa đang chạy của resolve_offer_fields (khuôn 099).
DO $do$
DECLARE
  ham   regprocedure := to_regprocedure('resolve_offer_fields(text[])');
  moc_goi constant text := $m$n_changed := n_changed + resolve_offer_area_du_an(p_offer_ids);$m$;
  moc_nhan constant text := $m$->> 'nguon' IS DISTINCT FROM 'du-an' THEN '{}'::jsonb$m$;
  dinh_nghia text;
  so_lan int;
BEGIN
  IF ham IS NULL THEN
    RAISE EXCEPTION 'MOC-143: không có hàm resolve_offer_fields(text[])';
  END IF;
  dinh_nghia := pg_get_functiondef(ham);
  IF position('resolve_offer_area_trai_tinh' IN dinh_nghia) > 0 THEN
    RETURN;   -- đã áp
  END IF;
  FOREACH so_lan IN ARRAY ARRAY[
      (length(dinh_nghia) - length(replace(dinh_nghia, moc_goi, ''))) / length(moc_goi),
      (length(dinh_nghia) - length(replace(dinh_nghia, moc_nhan, ''))) / length(moc_nhan)] LOOP
    IF so_lan <> 1 THEN
      RAISE EXCEPTION 'MOC-143: định nghĩa resolve_offer_fields không còn đúng một lần mỗi mốc (lời gọi 099, nhãn du-an của 099), phải sửa tay 143';
    END IF;
  END LOOP;
  dinh_nghia := replace(dinh_nghia, moc_nhan,
    $m$->> 'nguon' IS DISTINCT FROM 'du-an' AND max(o.fp_area::text)::jsonb ->> 'nguon' IS DISTINCT FROM 'du-an-trai-tinh' THEN '{}'::jsonb$m$);
  dinh_nghia := replace(dinh_nghia, moc_goi,
    $m$n_changed := n_changed + resolve_offer_area_trai_tinh(p_offer_ids);   -- 143: khu vực trái tỉnh dự án (DV5), trước 102
  $m$ || moc_goi);
  EXECUTE dinh_nghia;
END $do$;
