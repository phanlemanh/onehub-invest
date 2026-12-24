-- 185_hang_viec.sql — BT7 (hang-viec-chay-bong-s06): hàng việc chạy bóng. Mỗi đợt snapshot một quyết định, kèm dãy bước sẽ chạy; không bước nào được chạy.
-- Thiết kế: docs/superpowers/specs/2026-12-24-hang-viec-chay-bong-s06-design.md §4 · ADR-0020 điều 1 và 3 · hồ sơ _acceptance/hang-viec-chay-bong-s06/.
-- KHÔNG sync cloud: chỉ ở máy thu; tên snapshot mang tên nguồn thật (tầng A). Dữ liệu vận hành, không có trường RESO tương ứng.
-- Quyết định đã ghi thì không sửa, không xoá, không thêm bước. Ngoại lệ duy nhất: điền kết quả đối chiếu, một lần, ở dòng quyết định chạy.
-- Áp lại được. Không chạm bảng nào có sẵn, không cần 183, 184. Lùi: db/migrations/lui/lui-185.sql (bỏ cả hai bảng cùng dữ liệu).

BEGIN;

CREATE TABLE IF NOT EXISTS work_batches (
  id               bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  chain            text NOT NULL,                      -- tên chuỗi, bằng tên lịch của lệnh cũ (pipeline/hang-viec/chuoi.mjs)
  source_code      text NOT NULL CONSTRAINT work_batches_source_check CHECK (source_code ~ '^S[0-9]{2}$'),
  batch_key        text NOT NULL,                      -- giờ bắt đầu lượt thu nguyên văn trong manifest; tên snapshot khi manifest hỏng; giờ đặt khi là mốc
  started_at       timestamptz,
  snapshots        text[] NOT NULL DEFAULT '{}',
  regions          text[] NOT NULL DEFAULT '{}',       -- danh sách vùng đang chạy lúc quyết
  missing_regions  text[] NOT NULL DEFAULT '{}',       -- vùng thường có dữ liệu mà đợt này không có snapshot
  decision         text NOT NULL CONSTRAINT work_batches_decision_check CHECK (decision IN ('run', 'skip', 'marker')),
  reason           text,                               -- vì sao bỏ qua; ở dòng mốc là lý do đặt mốc
  rule_version     integer NOT NULL,
  eligible_at      timestamptz,                        -- giờ sớm nhất đủ điều kiện quyết, tính từ manifest
  decided_at       timestamptz NOT NULL DEFAULT now(),
  result           text,
  mismatch_reason  text CONSTRAINT work_batches_mismatch_reason_check
                     CHECK (mismatch_reason IN ('nap-hong', 'nap-lai-ban-cu', 'vung-moi', 'ngoai-lich', 'khong-ro')),
  trace            jsonb,                              -- dấu vết của kết quả đối chiếu
  compared_at      timestamptz,
  CONSTRAINT work_batches_batch_key UNIQUE (chain, batch_key),
  CONSTRAINT work_batches_reason_check CHECK (CASE decision
    WHEN 'run' THEN reason IS NULL
    WHEN 'skip' THEN COALESCE(reason IN ('khong-phai-luot-hang-ngay', 'manifest-hong'), false)
    ELSE COALESCE(btrim(reason) <> '', false) END),
  CONSTRAINT work_batches_run_times_check CHECK (decision <> 'run' OR (started_at IS NOT NULL AND eligible_at IS NOT NULL)),
  CONSTRAINT work_batches_result_check CHECK (CASE
    WHEN result IS NULL THEN mismatch_reason IS NULL AND trace IS NULL AND compared_at IS NULL
    WHEN result = 'match' THEN decision = 'run' AND mismatch_reason IS NULL AND compared_at IS NOT NULL
    WHEN result = 'mismatch' THEN decision = 'run' AND mismatch_reason IS NOT NULL AND compared_at IS NOT NULL
    ELSE false END)
);

CREATE TABLE IF NOT EXISTS work_items (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  batch_id     bigint NOT NULL REFERENCES work_batches (id),
  step_no      integer NOT NULL CONSTRAINT work_items_step_no_check CHECK (step_no > 0),
  step         text NOT NULL,                          -- 'nap' hoặc tên bước chế biến ở pipeline/so-luot-chay/job.mjs
  snapshot_id  text,                                   -- trống ở bước chế biến
  mode         text NOT NULL DEFAULT 'shadow' CONSTRAINT work_items_mode_check CHECK (mode = 'shadow'),  -- BT8 mới mở giá trị khác
  CONSTRAINT work_items_step_key UNIQUE (batch_id, step_no)
);

CREATE OR REPLACE FUNCTION work_decision_reject() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION '185: quyết định đã ghi, không sửa không xoá';
END $$;

-- Chỉ cho điền bốn ô đối chiếu, một lần, ở dòng quyết định chạy. So cả dòng nên cột thêm sau này cũng được giữ.
CREATE OR REPLACE FUNCTION work_decision_fill_once() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE o CONSTANT text[] := ARRAY['result', 'mismatch_reason', 'trace', 'compared_at'];
BEGIN
  IF OLD.decision = 'run' AND OLD.result IS NULL AND NEW.result IS NOT NULL AND to_jsonb(NEW) - o = to_jsonb(OLD) - o THEN RETURN NEW; END IF;
  RAISE EXCEPTION '185: quyết định đã ghi, không sửa không xoá';
END $$;

-- Bước chỉ thêm được trong chính giao dịch ghi đợt của nó. Đợt không có thì để khoá ngoại báo.
CREATE OR REPLACE FUNCTION work_decision_same_tx() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM work_batches b WHERE b.id = NEW.batch_id AND b.xmin <> pg_current_xact_id()::xid) THEN
    RAISE EXCEPTION '185: quyết định đã ghi, không sửa không xoá';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE TRIGGER work_batches_fill_once BEFORE UPDATE ON work_batches FOR EACH ROW EXECUTE FUNCTION work_decision_fill_once();
CREATE OR REPLACE TRIGGER work_batches_no_delete BEFORE DELETE OR TRUNCATE ON work_batches FOR EACH STATEMENT EXECUTE FUNCTION work_decision_reject();
CREATE OR REPLACE TRIGGER work_items_same_tx BEFORE INSERT ON work_items FOR EACH ROW EXECUTE FUNCTION work_decision_same_tx();
CREATE OR REPLACE TRIGGER work_items_no_change BEFORE UPDATE OR DELETE ON work_items FOR EACH ROW EXECUTE FUNCTION work_decision_reject();
CREATE OR REPLACE TRIGGER work_items_no_truncate BEFORE TRUNCATE ON work_items FOR EACH STATEMENT EXECUTE FUNCTION work_decision_reject();

COMMIT;
