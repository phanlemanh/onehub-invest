BEGIN READ ONLY;
SET LOCAL statement_timeout = '600s';
WITH t AS MATERIALIZED (
SELECT o.offer_id, o.post_ids, o.seller_phone_hash h, ob.muc, ob.building_key
  FROM sale_offers o JOIN offer_project p USING (offer_id) JOIN asset_nodes n ON n.id = p.project_node_id
  LEFT JOIN offer_building ob USING (offer_id)
 WHERE o.source = 'S03' AND o.property_type = 'apartment' AND n.slug = 'vinhomes-grand-park'),
a AS MATERIALIZED (
SELECT DISTINCT t.offer_id, mf->>'sha256' sha
  FROM t CROSS JOIN LATERAL unnest(t.post_ids) pid JOIN stg_zalo_posts z ON z.post_id = pid
  CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(z.media_files)='array' THEN z.media_files ELSE '[]'::jsonb END) mf
 WHERE mf->>'sha256' IS NOT NULL AND (mf->>'error') IS NULL),
at AS MATERIALIZED (SELECT a.*, t.muc, t.building_key FROM a JOIN t USING (offer_id)),
s AS MATERIALIZED (SELECT sha, count(DISTINCT building_key) nt, min(building_key) bk, count(DISTINCT offer_id) ntin FROM at WHERE muc='toa' GROUP BY sha),
x AS (SELECT at.offer_id, count(DISTINCT s.bk) FILTER (WHERE s.nt=1) mot, bool_or(s.nt>1) nhieu
        FROM at JOIN s USING (sha) WHERE at.muc IS DISTINCT FROM 'toa' GROUP BY at.offer_id),
y AS (SELECT a1.offer_id, a1.building_key toa_that, count(DISTINCT a2.building_key) n, min(a2.building_key) toa_anh
        FROM at a1 JOIN at a2 ON a2.sha = a1.sha AND a2.offer_id <> a1.offer_id AND a2.muc='toa'
       WHERE a1.muc='toa' GROUP BY 1,2),
ng AS (SELECT h, building_key, count(*) c FROM t WHERE muc='toa' AND h IS NOT NULL GROUP BY 1,2),
yn AS (SELECT t.offer_id, t.building_key toa_that,
              (SELECT array_agg(DISTINCT n.building_key) FROM ng n WHERE n.h=t.h AND (n.building_key<>t.building_key OR n.c>1)) ds
         FROM t WHERE t.muc='toa' AND t.h IS NOT NULL),
xn AS (SELECT t.offer_id, (SELECT array_agg(DISTINCT n.building_key) FROM ng n WHERE n.h=t.h) ds
         FROM t WHERE t.muc IS DISTINCT FROM 'toa' AND t.h IS NOT NULL),
ht AS (SELECT f.field, count(DISTINCT t.offer_id) tin, count(DISTINCT t.offer_id) FILTER (WHERE t.muc IS DISTINCT FROM 'toa') chua_toa
         FROM t CROSS JOIN LATERAL unnest(t.post_ids) pid
         JOIN field_assertions f ON f.subject_key = 'S03:'||pid AND f.retracted_at IS NULL
        WHERE f.field IN ('direction_faces','floor_band','floor_raw','unit_number') GROUP BY f.field)
SELECT jsonb_pretty(jsonb_build_object(
 'nen', (SELECT jsonb_build_object('tong',count(*),'toa',count(*) FILTER (WHERE muc='toa'),'vung',count(*) FILTER (WHERE muc='vung')) FROM t),
 'anh_phu', (SELECT jsonb_build_object('tin_co_anh',count(DISTINCT offer_id),'chua_toa_co_anh',count(DISTINCT offer_id) FILTER (WHERE muc IS DISTINCT FROM 'toa')) FROM at),
 'anh_sha', (SELECT jsonb_build_object('sha_toa',count(*),'sha_nhieu_toa',count(*) FILTER (WHERE nt>1),'sha_nhieu_tin',count(*) FILTER (WHERE ntin>1)) FROM s),
 'anh_ung_vien', (SELECT jsonb_build_object('trung_bat_ky',count(*),'dung_mot_toa',count(*) FILTER (WHERE mot=1 AND NOT nhieu),'lech',count(*) FILTER (WHERE mot>1 OR nhieu)) FROM x),
 'anh_kiem_cheo', (SELECT jsonb_build_object('mot_toa',count(*) FILTER (WHERE n=1),'dung',count(*) FILTER (WHERE n=1 AND toa_anh=toa_that),'nhieu_toa',count(*) FILTER (WHERE n>1)) FROM y),
 'nguoi_kiem_cheo', (SELECT jsonb_build_object('mot_toa',count(*) FILTER (WHERE cardinality(ds)=1),'dung',count(*) FILTER (WHERE cardinality(ds)=1 AND ds[1]=toa_that)) FROM yn),
 'nguoi_ung_vien', (SELECT jsonb_build_object('co_sdt',count(*),'mot_toa',count(*) FILTER (WHERE cardinality(ds)=1),'nhieu_toa',count(*) FILTER (WHERE cardinality(ds)>1)) FROM xn),
 'huong_tang', (SELECT jsonb_object_agg(field, jsonb_build_object('tin',tin,'chua_toa',chua_toa)) FROM ht)));
ROLLBACK;
