-- 178_so_luot_chay.sql — BT5 (so-luot-chay-s06): sổ lượt chạy của job, mỗi bước của mỗi lượt một dòng, nạp từ dòng `JOB STEP` trong log.
-- Thiết kế: docs/superpowers/specs/2026-12-21-so-luot-chay-s06-design.md §3.1 · hồ sơ _acceptance/so-luot-chay-s06/.
-- KHÔNG sync cloud: chỉ ở máy thu; tên job là tên nội bộ (BT6b hiện mã nguồn thay cho tên). Dữ liệu vận hành, không có trường RESO tương ứng.
-- Khoá chống trùng là NỘI DUNG dòng và lần xuất hiện thứ mấy, không phải vị trí trong tệp: cắt hay thay log không sinh dòng trùng.
-- Dòng cũ (trước ZC29) không có giờ: cả hai ô giờ trống, không bao giờ trống một nửa. Áp lại được.

CREATE TABLE IF NOT EXISTS job_step_runs (
  id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,   -- thứ tự nạp, cũng là thứ tự trong log
  job               text NOT NULL,
  source_code       text CONSTRAINT job_step_runs_source_check CHECK (source_code ~ '^S[0-9]{2}$'),
  step              text NOT NULL,
  step_no           integer,                                          -- trống khi bước chưa khai ở pipeline/so-luot-chay/job.mjs
  steps_expected    integer NOT NULL,                                 -- số bước của chuỗi lúc nạp
  exit_code         integer NOT NULL,
  duration_seconds  integer NOT NULL,
  fast_run          boolean NOT NULL,
  started_at        timestamptz,
  ended_at          timestamptz,
  run_key           text NOT NULL,
  log_file          text NOT NULL,                                    -- tên tệp, không kèm đường dẫn
  log_offset        bigint NOT NULL,                                  -- vị trí byte lúc nạp, chỉ để lần lại
  line_hash         text NOT NULL,
  repeat_no         integer NOT NULL,
  loaded_at         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT job_step_runs_line_key UNIQUE (job, line_hash, repeat_no),
  CONSTRAINT job_step_runs_times_check CHECK ((started_at IS NULL) = (ended_at IS NULL))
);

-- Dòng ghim không đọc được: giữ mỗi dòng một lần, để lỗi cũ không bị báo lại mỗi 15 phút.
CREATE TABLE IF NOT EXISTS job_step_rejects (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  job            text NOT NULL,
  log_file       text NOT NULL,
  line_head      text NOT NULL,                                       -- 120 ký tự đầu
  line_hash      text NOT NULL,
  repeat_no      integer NOT NULL,
  first_seen_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT job_step_rejects_line_key UNIQUE (job, line_hash, repeat_no)
);

-- Một dòng mỗi lượt. Bước hỏng là bước hỏng ĐẦU TIÊN (cùng luật với JOB_RC của tệp bọc). Số bước đòi hỏi lấy ở dòng đầu của lượt.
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
