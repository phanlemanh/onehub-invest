// bang-cam-cloud.mjs — bảng nhãn đánh giá chỉ ở máy thu, không bao giờ vào danh sách đẩy cloud (NB2 AC-9): dòng nhãn mang mã người gắn và
// lớp chờ là việc của máy thu. Ba bảng lô bổ sung tin (NB5, 195) cùng chế độ: mang câu trích bài gốc và mã người duyệt. Khai ngoài sync-cloud.mjs vì phép đo đã ký ghim nguyên BANG_CAM_FILL. Không import gì.
export const BANG_NHAN_MAY_THU = Object.freeze(["eval_labels", "eval_label_batches", "eval_label_pending", "eval_label_pending_reasons",
  "enrichment_shadow_reads", "enrichment_batches", "enrichment_batch_rows"]);
