-- 186_luot_ngan_hien_xong_ngay.sql — BT33 `luot-ngan-hien-xong-ngay`: lượt đã kết ở một dạng ngắn hiện ok ngay, không đợi lượt sau hay hai giờ.
-- Chỉ đổi thứ tự xét trạng thái trong view job_runs của 182: ends_run đứng TRƯỚC open. Không đổi cột, bảng, dòng nào. Áp lại được.
-- Cần bộ nạp sổ cùng vòng chạy ít nhất một lần TRƯỚC khi áp: bản cũ bật ends_run ở bước bốn của Đồng bộ máy chủ khi lượt còn chạy.
-- Lùi: db/migrations/lui/lui-186.sql (view trước, mã sau).

BEGIN;

-- ends_run: bộ nạp chỉ bật khi lượt không còn chạy tiếp được. ends_run trống coi là sai.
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
            WHEN ends_run THEN 'ok'
            WHEN moi_nhat AND (ended_at IS NULL OR ended_at >= now() - interval '2 hours') THEN 'open'
            ELSE 'incomplete' END AS status,
       failed_step, failed_exit_code, last_step, schedule
  FROM xep;

COMMIT;
