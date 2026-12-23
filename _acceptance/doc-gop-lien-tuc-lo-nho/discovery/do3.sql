-- chạy: psql -v agent_s05=<agent_id của S05> -v bang_bai_s03=<bảng stg bài S03> -f tệp này
BEGIN READ ONLY; SET LOCAL statement_timeout='90s';
\echo ngay|vao 22h-07h|tong|phan_tram
WITH b AS (SELECT post_id, min(captured_at) AT TIME ZONE 'Asia/Ho_Chi_Minh' v FROM :bang_bai_s03 WHERE (agent_id IS NULL OR agent_id<>:'agent_s05') AND captured_at>=now()-interval '8 days' GROUP BY 1)
SELECT v::date, count(*) FILTER (WHERE extract(hour FROM v)>=22 OR extract(hour FROM v)<7), count(*), round(100.0*count(*) FILTER (WHERE extract(hour FROM v)>=22 OR extract(hour FROM v)<7)/count(*),1) FROM b GROUP BY 1 ORDER BY 1;
\echo muoi_lam_phut_dinh (max|p90) bai vao moi 15 phut trong 07-22h
WITH b AS (SELECT post_id, min(captured_at) v FROM :bang_bai_s03 WHERE (agent_id IS NULL OR agent_id<>:'agent_s05') AND captured_at>=now()-interval '8 days' GROUP BY 1), k AS (SELECT floor(extract(epoch FROM v)/900) k, count(*) n FROM b GROUP BY 1) SELECT max(n), percentile_cont(0.9) WITHIN GROUP (ORDER BY n) FROM k;
ROLLBACK;
