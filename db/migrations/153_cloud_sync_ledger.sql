-- 153_cloud_sync_ledger.sql — HT10 cloud-sync-tang-dan-va-tran: sổ băm của sync-cloud, CHỈ ở máy thu (không vào FILL, không lên cloud).
-- Mỗi dòng ghi «cloud đang giữ dòng có khoá `pk` của bảng `tbl` (tên cloud) với băm `h`» — băm của dòng THÔ đọc từ máy thu (trước
-- che), bỏ các cột giờ chung (COT_GIO_CHUNG). Lượt tăng dần so dòng đọc được với sổ để chỉ gửi dòng mới, dòng đổi và khoá vắng; sổ
-- chỉ được ghi SAU khi tráo COMMIT. Thiết kế: docs/superpowers/specs/2026-12-01-cloud-sync-tang-dan-va-tran-design.md §1.
-- `cloud_sync_ledger_meta`: khoá `tu_dien` (băm từ điển che: source_registry + biến thể; khác → lượt trọn), `hong` (lý do sổ hỏng,
-- vắng = tốt), `tron_ngay` (ngày giờ VN của lượt trọn đối soát gần nhất, YYYY-MM-DD).
-- Lùi: DROP TABLE IF EXISTS cloud_sync_ledger, cloud_sync_ledger_meta; — không bảng nào tham chiếu; sync-cloud thiếu bảng thì chạy
-- kiểu trọn như trước HT10. Idempotent.

CREATE TABLE IF NOT EXISTS cloud_sync_ledger (
  tbl     text  NOT NULL,
  pk      text  NOT NULL,
  h       bytea NOT NULL,
  run_id  text  NOT NULL,
  PRIMARY KEY (tbl, pk)
);

CREATE TABLE IF NOT EXISTS cloud_sync_ledger_meta (
  k  text PRIMARY KEY,
  v  text
);

COMMENT ON TABLE cloud_sync_ledger IS
  'HT10: sổ băm của sync-cloud — dòng cloud đang giữ (bảng cloud, khoá, băm dòng thô bỏ cột giờ chung, lượt ghi). Chỉ ở máy thu.';
COMMENT ON TABLE cloud_sync_ledger_meta IS
  'HT10: trạng thái sổ băm — tu_dien (băm từ điển che), hong (lý do sổ hỏng), tron_ngay (ngày lượt trọn đối soát gần nhất, giờ VN).';
