-- lui-188.sql — lùi 188_xuat_xu_nhan.sql (NB2 xuat-xu-nhan-lop-cho): bỏ ba bảng của lô và chín cột xuất xứ. Giá trị nhãn, căn cứ, người gắn, giờ lưu giữ nguyên.
-- MẤT: xuất xứ đã ghi lúc lưu của mọi nhãn mới, không lấy lại được (nhãn cũ thì ghi lại được từ tệp rút gọn). Sao lưu trước khi chạy.
-- Dừng, không đổi gì, khi còn lô chờ hay còn nhãn sinh từ lô: trả hay rút các lô ấy trước. Chạy lại được.

BEGIN;

DO $$
DECLARE cho bigint := 0; tu_lo bigint := 0;
BEGIN
  IF to_regclass('eval_label_batches') IS NULL THEN RETURN; END IF;
  LOCK TABLE eval_label_batches, eval_labels IN ACCESS EXCLUSIVE MODE;
  SELECT count(*) INTO cho FROM eval_label_batches WHERE status = 'pending';
  SELECT count(*) INTO tu_lo FROM eval_labels WHERE batch_id IS NOT NULL;
  IF cho > 0 OR tu_lo > 0 THEN
    RAISE EXCEPTION 'lui-188: còn % lô chờ, % dòng nhãn sinh từ lô — trả hay rút trước khi lùi', cho, tu_lo;
  END IF;
END $$;

ALTER TABLE eval_labels
  DROP CONSTRAINT IF EXISTS eval_labels_batch_fk,
  DROP CONSTRAINT IF EXISTS eval_labels_blind_check,
  DROP CONSTRAINT IF EXISTS eval_labels_reviewed_check,
  DROP CONSTRAINT IF EXISTS eval_labels_provenance_basis_check,
  DROP CONSTRAINT IF EXISTS eval_labels_level_check,
  DROP CONSTRAINT IF EXISTS eval_labels_saved_by_check;
DROP INDEX IF EXISTS eval_labels_batch_idx;
ALTER TABLE eval_labels
  DROP COLUMN IF EXISTS saved_by, DROP COLUMN IF EXISTS draft_source, DROP COLUMN IF EXISTS model, DROP COLUMN IF EXISTS prompt_version,
  DROP COLUMN IF EXISTS autonomy_level, DROP COLUMN IF EXISTS reviewed_at, DROP COLUMN IF EXISTS reviewed_by, DROP COLUMN IF EXISTS batch_id,
  DROP COLUMN IF EXISTS provenance_basis;
DROP TABLE IF EXISTS eval_label_pending_reasons;
DROP TABLE IF EXISTS eval_label_pending;
DROP TABLE IF EXISTS eval_label_batches;

COMMIT;
