-- 188_xuat_xu_nhan.sql — NB2 (xuat-xu-nhan-lop-cho): mỗi nhãn đánh giá ghi ai lưu, nguồn nháp, model, nấc, giờ duyệt; nhãn máy nộp theo lô nằm ở bảng chờ.
-- Thiết kế: docs/superpowers/specs/2026-12-26-xuat-xu-nhan-lop-cho-design.md · luật 7 của AGENTS.md (thang nấc 0–4) · hồ sơ _acceptance/xuat-xu-nhan-lop-cho/.
-- KHÔNG sync cloud (labeler_id gắn với hồ sơ người dùng app, tầng A — như 054). Bảng vận hành đo chất lượng, ngoài RESO.
-- Nhãn đang có giữ nguyên, saved_by ra 'unknown'; ghi lại theo sổ là việc của pipeline/label-xuat-xu-ghi.mjs, không ở đây.
-- Áp lại được. Lùi: db/migrations/lui/lui-188.sql.

BEGIN;

CREATE TABLE IF NOT EXISTS eval_label_batches (
  batch_id        text PRIMARY KEY CONSTRAINT eval_label_batches_id_check CHECK (batch_id ~ '^[a-z0-9][a-z0-9-]{2,63}$'),
  lat             text NOT NULL,
  model           text NOT NULL CONSTRAINT eval_label_batches_model_check CHECK (btrim(model) <> ''),
  prompt_version  text NOT NULL CONSTRAINT eval_label_batches_prompt_check CHECK (btrim(prompt_version) <> ''),
  autonomy_level  smallint NOT NULL CONSTRAINT eval_label_batches_level_check CHECK (autonomy_level = 2),  -- lớp chờ chỉ có ở nấc 2
  content_sha256  text NOT NULL,                       -- băm nội dung đã chuẩn hoá: nộp lại y hệt thì không thêm dòng
  status          text NOT NULL DEFAULT 'pending' CONSTRAINT eval_label_batches_status_check CHECK (status IN ('pending', 'approved', 'returned', 'withdrawn')),
  submitted_at    timestamptz NOT NULL DEFAULT now(),
  decided_by      text,                                -- users.id của người chấp thuận hay trả
  decided_at      timestamptz,
  withdrawn_by    text,
  withdrawn_at    timestamptz,
  CONSTRAINT eval_label_batches_decided_check CHECK ((status = 'pending') = (decided_at IS NULL) AND (decided_at IS NULL) = (decided_by IS NULL)),
  CONSTRAINT eval_label_batches_withdrawn_check CHECK ((status = 'withdrawn') = (withdrawn_at IS NOT NULL) AND (withdrawn_at IS NULL) = (withdrawn_by IS NULL))
);

-- Bản chờ còn nguyên sau khi lô được chấp thuận, trả hay rút: nhãn đã rút dựng lại được từ đây.
CREATE TABLE IF NOT EXISTS eval_label_pending (
  batch_id    text NOT NULL REFERENCES eval_label_batches (batch_id),
  item_id     bigint NOT NULL REFERENCES eval_label_items (item_id) ON DELETE CASCADE,
  field       text NOT NULL,
  value       text,
  not_stated  boolean NOT NULL DEFAULT false,
  basis       text,
  PRIMARY KEY (batch_id, item_id, field),
  CONSTRAINT eval_label_pending_field_check CHECK (field IN (
    'listing_intent', 'kind', 'property_type', 'project', 'building', 'price_min_vnd', 'price_max_vnd', 'area_m2', 'bedrooms',
    'subzone', 'stack', 'floor', 'bathrooms', 'bedrooms_plus', 'multi_unit', 'seller_name', 'seller_phone',
    'unit_number', 'furnished', 'direction_faces', 'view', 'availability_date', 'price_basis', 'rent_includes')),
  CONSTRAINT eval_label_pending_basis_check CHECK (basis IS NULL OR basis IN ('chu_bai', 'ngu_canh_nhom', 'kien_thuc_nghe', 'anh', 'danh_muc_cdt')),
  CONSTRAINT eval_label_pending_value_check CHECK (not_stated = (value IS NULL))
);
CREATE INDEX IF NOT EXISTS eval_label_pending_item_idx ON eval_label_pending (item_id);

CREATE TABLE IF NOT EXISTS eval_label_pending_reasons (
  batch_id  text NOT NULL REFERENCES eval_label_batches (batch_id),
  item_id   bigint NOT NULL REFERENCES eval_label_items (item_id) ON DELETE CASCADE,
  reason    text NOT NULL,
  PRIMARY KEY (batch_id, item_id)
);

ALTER TABLE eval_labels
  ADD COLUMN IF NOT EXISTS saved_by         text NOT NULL DEFAULT 'unknown',  -- ai lưu: human · machine · unknown
  ADD COLUMN IF NOT EXISTS draft_source     text,         -- khoá nháp người lưu đã thấy; rỗng = không thấy nháp
  ADD COLUMN IF NOT EXISTS model            text,
  ADD COLUMN IF NOT EXISTS prompt_version   text,
  ADD COLUMN IF NOT EXISTS autonomy_level   smallint,     -- nấc tự chủ 0–4
  ADD COLUMN IF NOT EXISTS reviewed_at      timestamptz,
  ADD COLUMN IF NOT EXISTS reviewed_by      text,
  ADD COLUMN IF NOT EXISTS batch_id         text,
  ADD COLUMN IF NOT EXISTS provenance_basis text;         -- at_save: ghi lúc lưu · ledger: ghi lại theo sổ

-- CHECK ra NULL thì PostgreSQL cho qua, nên mọi vế dưới đây chỉ dùng phép so ra đúng hoặc sai.
ALTER TABLE eval_labels
  DROP CONSTRAINT IF EXISTS eval_labels_saved_by_check,
  DROP CONSTRAINT IF EXISTS eval_labels_level_check,
  DROP CONSTRAINT IF EXISTS eval_labels_provenance_basis_check,
  DROP CONSTRAINT IF EXISTS eval_labels_reviewed_check,
  DROP CONSTRAINT IF EXISTS eval_labels_blind_check,
  DROP CONSTRAINT IF EXISTS eval_labels_batch_fk;
ALTER TABLE eval_labels
  ADD CONSTRAINT eval_labels_saved_by_check CHECK (saved_by IN ('human', 'machine', 'unknown')),
  ADD CONSTRAINT eval_labels_level_check CHECK (autonomy_level IS NULL OR autonomy_level BETWEEN 0 AND 4),
  ADD CONSTRAINT eval_labels_provenance_basis_check CHECK (provenance_basis IS NULL OR provenance_basis IN ('at_save', 'ledger')),
  -- Người hay máy lưu đều phải có người duyệt và giờ duyệt; ngoại lệ duy nhất: nhãn máy ghi lại theo sổ mà sổ không có giờ.
  ADD CONSTRAINT eval_labels_reviewed_check CHECK (saved_by = 'unknown' OR (reviewed_by IS NOT NULL
    AND (reviewed_at IS NOT NULL OR (saved_by = 'machine' AND provenance_basis IS NOT DISTINCT FROM 'ledger')))),
  -- Nấc 0 là người gắn không thấy nháp.
  ADD CONSTRAINT eval_labels_blind_check CHECK (autonomy_level IS DISTINCT FROM 0 OR (draft_source IS NULL AND model IS NULL)),
  ADD CONSTRAINT eval_labels_batch_fk FOREIGN KEY (batch_id) REFERENCES eval_label_batches (batch_id);
CREATE INDEX IF NOT EXISTS eval_labels_batch_idx ON eval_labels (batch_id) WHERE batch_id IS NOT NULL;

COMMIT;
