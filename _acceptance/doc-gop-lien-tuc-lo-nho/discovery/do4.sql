-- chạy: psql -f tệp này (chỉ đọc)
BEGIN READ ONLY; SET LOCAL statement_timeout='120s';
\echo A tin S03 song moi 7 ngay du dieu kien hien (tru khung ngay): tong | co nhan doc gop | dung duoc TRUOC nhan (first fact < nhan) | chua co nhan
WITH o AS MATERIALIZED (SELECT offer_id, post_ids, field_provenance fp, block_raw FROM sale_offers WHERE source='S03' AND first_seen>=now()-interval '8 days' AND first_seen<now()-interval '1 day'
  AND kind IN ('sale','rent_lt') AND property_type IS NOT NULL AND property_type<>'unknown' AND price_vnd>0 AND area_m2>0 AND area_id IS NOT NULL),
m AS (SELECT o.offer_id, (SELECT min(labeled_at) FROM silver_labels s WHERE s.source_code='S03' AND s.post_id=ANY(o.post_ids) AND s.prompt_version='dg3-s03-v3' AND s.json_ok) nhan,
  (SELECT min(f.created_at) FROM field_assertions f WHERE f.retracted_at IS NULL AND f.subject_key=ANY(ARRAY(SELECT 'S03:'||x FROM unnest(o.post_ids) x))) fa FROM o)
SELECT count(*), count(nhan), count(*) FILTER (WHERE fa<nhan), count(*) FILTER (WHERE nhan IS NULL), round((percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM nhan-fa)/60) FILTER (WHERE fa<nhan))::numeric,0) FROM m;
\echo B luat dua phuong len tin hien duoc (rule_id|so tin)
SELECT coalesce(fp->'area_id'->>'rule_id','(khong ghi luat)'), count(*) FROM (SELECT field_provenance fp FROM sale_offers WHERE source='S03' AND first_seen>=now()-interval '8 days' AND first_seen<now()-interval '1 day' AND kind IN ('sale','rent_lt') AND property_type IS NOT NULL AND property_type<>'unknown' AND price_vnd>0 AND area_m2>0 AND area_id IS NOT NULL) z GROUP BY 1 ORDER BY 2 DESC LIMIT 14;
\echo C phat bieu S03 tao 7 ngay, theo truong va luat co goc doc gop
SELECT field, rule_id, method, count(*) FROM field_assertions WHERE subject_key LIKE 'S03:%' AND retracted_at IS NULL AND created_at>=now()-interval '7 days' GROUP BY 1,2,3 ORDER BY 4 DESC LIMIT 40;
ROLLBACK;
