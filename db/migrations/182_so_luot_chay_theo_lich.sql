-- 182_so_luot_chay_theo_lich.sql — BT6 (so-luot-chay-moi-job): sổ lượt chạy của BT5 (178) nhận nhiều lịch chạy.
-- Thiết kế: docs/superpowers/specs/2026-12-23-so-luot-chay-moi-job-design.md §4 · hồ sơ _acceptance/so-luot-chay-moi-job/.
-- KHÔNG sync cloud: chỉ ở máy thu. Dữ liệu vận hành, không có trường RESO tương ứng.
-- schedule: tên ngắn của lịch (pipeline/so-luot-chay/job.mjs, job-theo-lich.mjs). Hai lịch in cùng một tên tác vụ thì lượt vẫn tách.
-- ends_run: tại bước này dãy bước của lượt đúng bằng một dạng hợp lệ. Trống ở dòng BT5 nạp; lượt ấy giữ luật đếm bước cũ.
-- Áp lại được. Sau 182 không áp lại 178 được nữa: view đã có thêm cột. Lùi: db/migrations/lui/lui-182.sql, không mất dòng nào.

BEGIN;

ALTER TABLE job_step_runs ADD COLUMN IF NOT EXISTS schedule text;
ALTER TABLE job_step_runs ADD COLUMN IF NOT EXISTS ends_run boolean;
ALTER TABLE job_step_rejects ADD COLUMN IF NOT EXISTS schedule text;

-- Đã từng lùi: tệp lùi cất hai ô này ở job_step_lich_182, trả lại đúng dòng rồi bỏ bảng cất.
DO $$
BEGIN
  IF to_regclass('job_step_lich_182') IS NULL THEN RETURN; END IF;
  UPDATE job_step_runs r SET schedule = l.schedule, ends_run = l.ends_run
    FROM job_step_lich_182 l WHERE l.table_name = 'job_step_runs' AND l.id = r.id AND r.schedule IS NULL;
  UPDATE job_step_rejects r SET schedule = l.schedule
    FROM job_step_lich_182 l WHERE l.table_name = 'job_step_rejects' AND l.id = r.id AND r.schedule IS NULL;
  DROP TABLE job_step_lich_182;
END $$;

-- Dòng BT5 nạp đều của tác vụ S06 hằng ngày (nhận theo băm tên tác vụ). Dòng khác mà không có lịch thì dừng, không đoán.
UPDATE job_step_runs SET schedule = 's06-ngay'
 WHERE schedule IS NULL AND encode(sha256(convert_to(job, 'UTF8')), 'hex') = '6ecd45201c823483f6b3420128b8a12f72074edaa92408fb61c0a29c79ac83ae';
UPDATE job_step_rejects SET schedule = 's06-ngay'
 WHERE schedule IS NULL AND encode(sha256(convert_to(job, 'UTF8')), 'hex') = '6ecd45201c823483f6b3420128b8a12f72074edaa92408fb61c0a29c79ac83ae';
DO $$
DECLARE n bigint;
BEGIN
  SELECT (SELECT count(*) FROM job_step_runs WHERE schedule IS NULL) + (SELECT count(*) FROM job_step_rejects WHERE schedule IS NULL) INTO n;
  IF n > 0 THEN RAISE EXCEPTION '182: % dòng không rõ lịch', n; END IF;
END $$;

ALTER TABLE job_step_runs ALTER COLUMN schedule SET NOT NULL;
ALTER TABLE job_step_rejects ALTER COLUMN schedule SET NOT NULL;

ALTER TABLE job_step_runs DROP CONSTRAINT IF EXISTS job_step_runs_line_key;
ALTER TABLE job_step_runs ADD CONSTRAINT job_step_runs_line_key UNIQUE (schedule, job, line_hash, repeat_no);
ALTER TABLE job_step_rejects DROP CONSTRAINT IF EXISTS job_step_rejects_line_key;
ALTER TABLE job_step_rejects ADD CONSTRAINT job_step_rejects_line_key UNIQUE (schedule, job, line_hash, repeat_no);

-- Như view của 178, thêm: gom theo lịch, và lượt kết ở một dạng ngắn hợp lệ. Dạng ngắn còn có thể chạy tiếp nên là open tới khi có
-- lượt mới hơn hoặc quá hai giờ, rồi mới ok. ends_run trống coi là sai.
CREATE OR REPLACE VIEW job_runs AS
WITH luot AS (
  SELECT schedule, job, run_key,
         (array_agg(source_code ORDER BY id))[1]                              AS source_code,
         min(started_at)                                                      AS started_at,
         max(ended_at)                                                        AS ended_at,
         count(DISTINCT step_no)::integer                                     AS steps_seen,
         (array_agg(steps_expected ORDER BY id))[1]                           AS steps_expected,
         (array_agg(step ORDER BY id) FILTER (WHERE exit_code <> 0))[1]       AS failed_step,
         (array_agg(exit_code ORDER BY id) FILTER (WHERE exit_code <> 0))[1]  AS failed_exit_code,
         (array_agg(step ORDER BY id DESC))[1]                                AS last_step,
         (array_agg(ends_run ORDER BY id DESC))[1]                            AS ends_run,
         max(id)                                                              AS last_id
    FROM job_step_runs
   GROUP BY schedule, job, run_key
), xep AS (
  SELECT luot.*, last_id = max(last_id) OVER (PARTITION BY schedule, job) AS moi_nhat FROM luot
)
SELECT job, source_code, run_key, started_at, ended_at, steps_seen, steps_expected,
       CASE WHEN failed_step IS NOT NULL THEN 'failed'
            WHEN steps_seen >= steps_expected THEN 'ok'
            WHEN moi_nhat AND (ended_at IS NULL OR ended_at >= now() - interval '2 hours') THEN 'open'
            WHEN ends_run THEN 'ok'
            ELSE 'incomplete' END AS status,
       failed_step, failed_exit_code, last_step, schedule
  FROM xep;

COMMIT;
