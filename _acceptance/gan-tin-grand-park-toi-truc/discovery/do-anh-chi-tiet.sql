BEGIN READ ONLY; SET LOCAL statement_timeout='600s';
WITH t AS MATERIALIZED (SELECT o.offer_id,o.post_ids,o.seller_phone_hash h,o.bedrooms,o.kind,o.area_m2,ob.muc,ob.status,ob.building_key bk,ob.subzone_node_id sz
 FROM sale_offers o JOIN offer_project p USING(offer_id) JOIN asset_nodes n ON n.id=p.project_node_id LEFT JOIN offer_building ob USING(offer_id)
 WHERE o.source='S03' AND o.property_type='apartment' AND n.slug=:'slug_du_an'),
z AS MATERIALIZED (SELECT DISTINCT ON (post_id) post_id, media, media_files, sender_id, conversation_id, captured_at FROM :bang_bai WHERE post_id IN (SELECT unnest(post_ids) FROM t) ORDER BY post_id, captured_at DESC),
tb AS MATERIALIZED (SELECT t.offer_id,z.* FROM t CROSS JOIN LATERAL unnest(t.post_ids) pid JOIN z ON z.post_id=pid),
pq AS (SELECT offer_id, bool_or(jsonb_typeof(media)='array' AND jsonb_array_length(media)>0) co_media, bool_or(jsonb_typeof(media_files)='array' AND EXISTS(SELECT 1 FROM jsonb_array_elements(media_files) m WHERE m->>'sha256' IS NOT NULL)) co_tep FROM tb GROUP BY 1),
a AS MATERIALIZED (SELECT DISTINCT tb.offer_id, m->>'sha256' sha FROM tb CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(media_files)='array' THEN media_files ELSE '[]'::jsonb END) m WHERE m->>'sha256' IS NOT NULL AND m->>'error' IS NULL),
pb AS (SELECT sha, count(DISTINCT offer_id) n FROM a GROUP BY 1),
s AS (SELECT a.sha, count(DISTINCT t.bk) nt, min(t.bk) bk FROM a JOIN t USING(offer_id) WHERE t.muc='toa' GROUP BY 1),
uv AS (SELECT a.offer_id, count(DISTINCT s.bk) FILTER (WHERE nt=1) kb, min(s.bk) FILTER (WHERE nt=1) bk, bool_or(nt>1) xau, count(*) n_anh FROM a JOIN s USING(sha) JOIN t USING(offer_id) WHERE t.muc IS DISTINCT FROM 'toa' GROUP BY 1),
uvv AS (SELECT uv.*, t.status, t.muc, t.sz, t.kind FROM uv JOIN t USING(offer_id) WHERE kb=1 AND NOT xau)
SELECT jsonb_pretty(jsonb_build_object(
 'tong',(SELECT count(*) FROM t),'toa',(SELECT count(*) FROM t WHERE muc='toa'),
 'phu_anh',(SELECT jsonb_object_agg(k,n) FROM (SELECT (CASE WHEN co_tep THEN 'co_tep' WHEN co_media THEN 'co_media_chua_tai' ELSE 'khong_media' END)||'|'||(CASE WHEN muc='toa' THEN 'toa' ELSE 'chua_toa' END) k,count(*) n FROM t LEFT JOIN pq USING(offer_id) GROUP BY 1) q),
 'anh_moi_tin_p50',(SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY c) FROM (SELECT count(*) c FROM a GROUP BY offer_id) q),
 'sha_dung_chung',(SELECT jsonb_build_object('1',count(*) FILTER(WHERE n=1),'2',count(*) FILTER(WHERE n=2),'3_5',count(*) FILTER(WHERE n BETWEEN 3 AND 5),'tren5',count(*) FILTER(WHERE n>5)) FROM pb),
 'ung_vien',(SELECT jsonb_build_object('tong',count(*),'chua_gan',count(*) FILTER(WHERE status IS NULL),'vung',count(*) FILTER(WHERE muc='vung'),'xung_dot',count(*) FILTER(WHERE status='xung_dot'),'ban',count(*) FILTER(WHERE kind='sale')) FROM uvv),
 'toa_truc_kiem_cheo_mot_anh',(SELECT jsonb_build_object('tin',count(*),'dung',count(*) FILTER(WHERE ok)) FROM (SELECT a1.offer_id, bool_and(t2.bk=t1.bk) ok FROM a a1 JOIN t t1 ON t1.offer_id=a1.offer_id AND t1.muc='toa' JOIN a a2 ON a2.sha=a1.sha AND a2.offer_id<>a1.offer_id JOIN t t2 ON t2.offer_id=a2.offer_id AND t2.muc='toa' GROUP BY 1) q),
 'kiem_cheo_khac_chu',(SELECT jsonb_build_object('tin',count(*),'dung',count(*) FILTER(WHERE ok)) FROM (SELECT a1.offer_id, bool_and(t2.bk=t1.bk) ok FROM a a1 JOIN t t1 ON t1.offer_id=a1.offer_id AND t1.muc='toa' JOIN a a2 ON a2.sha=a1.sha AND a2.offer_id<>a1.offer_id JOIN t t2 ON t2.offer_id=a2.offer_id AND t2.muc='toa' AND t2.h IS DISTINCT FROM t1.h GROUP BY 1) q),
 'cung_nguoi_cung_pn_mot_toa',(SELECT jsonb_build_object('tin_chua',count(*)) FROM t x WHERE x.muc IS DISTINCT FROM 'toa' AND x.h IS NOT NULL AND (SELECT count(DISTINCT bk) FROM t y WHERE y.muc='toa' AND y.h=x.h AND y.bedrooms=x.bedrooms AND y.kind=x.kind)=1)
));
ROLLBACK;
