-- 160_offer_unit_gom_mot_lan.sql — offer-unit-gom-mot-lan: bước gom của view offer_unit chỉ chạy một lần.
-- Từ ON26, câu 600 (pipeline/sql/600_data_flow.sql) đọc offer_unit hai lần; planner ước CTE gom ra 1 dòng nên chạy lại nó
-- 3.698 lần trong mỗi lần đọc. Thêm MATERIALIZED cho gom: tính một lần rồi dùng lại. Kết quả view không đổi; thân view chép
-- nguyên từ 138, chỉ khác chữ MATERIALIZED (so văn bản: _acceptance/offer-unit-gom-mot-lan/probes/db-ap.mjs, ca van-ban).
-- KHÔNG sync cloud: view chỉ ở máy thu. Số 160 do giám sát cấp; áp sau 138. Chạy lại an toàn.
--
-- Lùi 160: áp lại khối CREATE OR REPLACE VIEW offer_unit của 138_offer_unit_can_tu_phat_bieu.sql.

DO $$
BEGIN
  IF to_regclass('public.offer_unit') IS NULL THEN
    RAISE EXCEPTION '160: cần áp 138 trước';
  END IF;
  IF pg_get_viewdef('public.offer_unit'::regclass) NOT LIKE '%can_pb%' THEN
    RAISE EXCEPTION '160: cần áp 138 trước';
  END IF;
END $$;

CREATE OR REPLACE VIEW offer_unit AS
WITH toa AS MATERIALIZED (
  SELECT offer_id, building_key FROM offer_building WHERE status = 'gan' AND muc = 'toa'
),
pb AS (
  SELECT t.offer_id, t.building_key, s.building_key AS toa_cua_truc, s.stack_key,
         NULLIF(split_part(f.value, ':', 2), '*') AS tang,
         CASE WHEN split_part(f.value, ':', 2) <> '*' THEN f.evidence ->> 'unit' END AS can_pb
    FROM toa t
    JOIN sale_offers o USING (offer_id)
   CROSS JOIN LATERAL unnest(o.post_ids) AS p(post_id)
    JOIN field_assertions f ON f.subject_key = 'S03:' || p.post_id
     AND f.field = 'universal_property_sub_id'
     AND f.retracted_at IS NULL
     AND f.rule_id IN ('ghep-can-truc', 'ghep-can-ma', 'ghep-can-truc-tang')
    JOIN stacks s ON s.stack_key = split_part(f.value, ':', 1) AND s.status = 'active'
),
gom AS MATERIALIZED (
  SELECT offer_id, array_agg(DISTINCT stack_key) AS truc,
         bool_and(toa_cua_truc = building_key) AS cung_toa,
         array_agg(DISTINCT tang) FILTER (WHERE tang IS NOT NULL) AS tang,
         array_agg(DISTINCT can_pb) FILTER (WHERE can_pb IS NOT NULL) AS can_pb
    FROM pb GROUP BY offer_id
),
xet AS (
  SELECT t.offer_id, t.building_key, g.truc, g.cung_toa, g.tang,
         CASE WHEN g.offer_id IS NOT NULL AND g.cung_toa AND cardinality(g.truc) = 1 AND cardinality(g.tang) = 1 THEN
           CASE WHEN cardinality(g.can_pb) > 1 THEN NULL
                WHEN cardinality(g.can_pb) = 1 THEN (
                  SELECT u.unit_key FROM units u WHERE u.unit_key = g.can_pb[1] AND u.status = 'active')
                ELSE (
                  SELECT min(u.unit_key) FROM units u
                   WHERE u.stack_key = g.truc[1] AND regexp_replace(u.floor, '^0+(?=[0-9])', '') = g.tang[1] AND u.status = 'active'
                  HAVING count(*) = 1) END END AS can
    FROM toa t LEFT JOIN gom g USING (offer_id)
)
SELECT offer_id,
       CASE WHEN truc IS NOT NULL AND (NOT cung_toa OR cardinality(truc) > 1) THEN 'xung_dot' ELSE 'gan' END AS status,
       CASE WHEN truc IS NULL OR NOT cung_toa OR cardinality(truc) > 1 THEN 'toa'
            WHEN can IS NOT NULL THEN 'can' ELSE 'truc' END AS muc,
       building_key,
       CASE WHEN truc IS NOT NULL AND cung_toa AND cardinality(truc) = 1 THEN truc[1] END AS stack_key,
       CASE WHEN can IS NOT NULL THEN tang[1] END AS floor,
       can AS unit_key
  FROM xet;
