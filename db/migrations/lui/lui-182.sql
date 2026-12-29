-- lui-182.sql — lùi 182_so_luot_chay_theo_lich.sql (BT6 so-luot-chay-moi-job) về lược đồ 178, giữ mọi dòng. Chỉ chạy trên DB máy thu hay DB thử.
-- Hai ô schedule, ends_run được cất ở job_step_lich_182 để áp lại 182 trả đúng chỗ. Hai lịch có dòng trùng khoá cũ thì dừng, không đổi gì.
-- Lùi DB cùng lúc với lùi mã: bộ nạp của BT5 chạy trên lược đồ 182 thì thoát 1 và không ghi gì.

BEGIN;

DO $$
DECLARE n bigint;
BEGIN
  SELECT (SELECT count(*) - count(DISTINCT (job, line_hash, repeat_no)) FROM job_step_runs)
       + (SELECT count(*) - count(DISTINCT (job, line_hash, repeat_no)) FROM job_step_rejects) INTO n;
  IF n > 0 THEN RAISE EXCEPTION 'không lùi được: % dòng trùng khoá cũ', n; END IF;
END $$;

CREATE TABLE job_step_lich_182 (
  table_name  text NOT NULL,
  id          bigint NOT NULL,
  schedule    text NOT NULL,
  ends_run    boolean,
  PRIMARY KEY (table_name, id)
);
INSERT INTO job_step_lich_182 SELECT 'job_step_runs', id, schedule, ends_run FROM job_step_runs;
INSERT INTO job_step_lich_182 SELECT 'job_step_rejects', id, schedule, NULL FROM job_step_rejects;

DROP VIEW job_runs;
-- Bỏ cột kéo theo khoá có cột ấy.
ALTER TABLE job_step_runs DROP COLUMN schedule, DROP COLUMN ends_run;
ALTER TABLE job_step_rejects DROP COLUMN schedule;
ALTER TABLE job_step_runs ADD CONSTRAINT job_step_runs_line_key UNIQUE (job, line_hash, repeat_no);
ALTER TABLE job_step_rejects ADD CONSTRAINT job_step_rejects_line_key UNIQUE (job, line_hash, repeat_no);

-- Nguyên văn view của 178.
CREATE OR REPLACE VIEW job_runs AS
WITH luot AS (
  SELECT job, run_key,
         (array_agg(source_code ORDER BY id))[1]                              AS source_code,
         min(started_at)                                                      AS started_at,
         max(ended_at)                                                        AS ended_at,
         count(DISTINCT step_no)::integer                                     AS steps_seen,
         (array_agg(steps_expected ORDER BY id))[1]                           AS steps_expected,
         (array_agg(step ORDER BY id) FILTER (WHERE exit_code <> 0))[1]       AS failed_step,
         (array_agg(exit_code ORDER BY id) FILTER (WHERE exit_code <> 0))[1]  AS failed_exit_code,
         (array_agg(step ORDER BY id DESC))[1]                                AS last_step,
         max(id)                                                              AS last_id
    FROM job_step_runs
   GROUP BY job, run_key
), xep AS (
  SELECT luot.*, last_id = max(last_id) OVER (PARTITION BY job) AS moi_nhat FROM luot
)
SELECT job, source_code, run_key, started_at, ended_at, steps_seen, steps_expected,
       CASE WHEN failed_step IS NOT NULL THEN 'failed'
            WHEN steps_seen >= steps_expected THEN 'ok'
            WHEN NOT moi_nhat OR ended_at < now() - interval '2 hours' THEN 'incomplete'
            ELSE 'open' END AS status,
       failed_step, failed_exit_code, last_step
  FROM xep;

COMMIT;
