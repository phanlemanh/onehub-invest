-- chạy: psql -v agent_s05=<agent_id của S05> -v bang_bai_s03=<bảng stg bài S03> -f tệp này
BEGIN READ ONLY;
SET LOCAL statement_timeout='90s';
\echo A_do_tre_theo_ngay_vao_may (ngay|bai|da_doc|p50_phut|p90_phut)
WITH b AS MATERIALIZED (SELECT post_id, min(captured_at) vao FROM :bang_bai_s03 WHERE (agent_id IS NULL OR agent_id<>:'agent_s05') AND captured_at >= now()-interval '9 days' GROUP BY 1),
d AS MATERIALIZED (SELECT post_id, min(labeled_at) xong FROM silver_labels WHERE source_code='S03' AND prompt_version='dg3-s03-v3' AND probabilities->>'nguon'='doc-gop' AND json_ok AND labeled_at >= now()-interval '9 days' GROUP BY 1)
SELECT (vao AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, count(*), count(xong),
 round((percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM xong-vao)/60) FILTER (WHERE xong>=vao))::numeric,0),
 round((percentile_cont(0.9) WITHIN GROUP (ORDER BY extract(epoch FROM xong-vao)/60) FILTER (WHERE xong>=vao))::numeric,0),
 count(*) FILTER (WHERE xong<vao)
FROM b LEFT JOIN d USING(post_id) GROUP BY 1 ORDER BY 1;
\echo B_chi_phi_nhan (ngay_chi|loi_goi|usd|usd_moi|giay_p50|giay_p90)
SELECT (labeled_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, count(*), round(sum(cost_usd)::numeric,2), round(avg(cost_usd)::numeric,5),
 round((percentile_cont(0.5) WITHIN GROUP (ORDER BY latency_ms)/1000)::numeric,1), round((percentile_cont(0.9) WITHIN GROUP (ORDER BY latency_ms)/1000)::numeric,1)
FROM silver_labels WHERE source_code='S03' AND prompt_version='dg3-s03-v3' AND probabilities->>'nguon'='doc-gop' AND labeled_at >= now()-interval '9 days' GROUP BY 1 ORDER BY 1;
\echo C_run (run_id|loi|bat_dau|ket|usd)
SELECT run_id, count(*), min(labeled_at)::timestamptz(0), max(labeled_at)::timestamptz(0), round(sum(cost_usd)::numeric,2) FROM silver_labels WHERE source_code='S03' AND prompt_version='dg3-s03-v3' AND labeled_at >= now()-interval '9 days' GROUP BY 1 ORDER BY 3;
\echo D_dinh_gio_vao_may (bai_moi_gio: max, p90; va 5 phut)
WITH b AS (SELECT post_id, min(captured_at) vao FROM :bang_bai_s03 WHERE (agent_id IS NULL OR agent_id<>:'agent_s05') AND captured_at >= now()-interval '8 days' GROUP BY 1), h AS (SELECT date_trunc('hour',vao) g,count(*) n FROM b GROUP BY 1)
SELECT max(n), percentile_cont(0.9) WITHIN GROUP (ORDER BY n), percentile_cont(0.5) WITHIN GROUP (ORDER BY n), count(*) FROM h;
\echo E_gio_vn_vao_may (gio|bai TB ngay)
WITH b AS (SELECT post_id, min(captured_at) vao FROM :bang_bai_s03 WHERE (agent_id IS NULL OR agent_id<>:'agent_s05') AND captured_at >= now()-interval '8 days' GROUP BY 1)
SELECT extract(hour FROM vao AT TIME ZONE 'Asia/Ho_Chi_Minh')::int, round(count(*)/8.0) FROM b GROUP BY 1 ORDER BY 1;
\echo F_tre_dang_vao_may_phut (p50|p90)
SELECT round((percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM captured_at-posted_at)/60))::numeric,1), round((percentile_cont(0.9) WITHIN GROUP (ORDER BY extract(epoch FROM captured_at-posted_at)/60))::numeric,1), count(*) FILTER (WHERE posted_at IS NULL) FROM :bang_bai_s03 WHERE (agent_id IS NULL OR agent_id<>:'agent_s05') AND captured_at >= now()-interval '7 days';
ROLLBACK;
