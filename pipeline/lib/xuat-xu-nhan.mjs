// xuat-xu-nhan.mjs — NB2 xuat-xu-nhan-lop-cho: xếp xuất xứ một dòng nhãn (eval_labels) từ hai cột saved_by, draft_source.
// Một nơi cho mọi lệnh đọc nhãn; các lệnh chỉ in và ghi vào tệp đóng băng, không loại nhãn nào.

/** Yếu tới mạnh: nhãn không rõ ai lưu · máy nộp theo lô · người lưu khi thấy nháp · người lưu khi không thấy nháp. */
export const XUAT_XU = Object.freeze(["unknown", "machine_batch", "human_after_draft", "human_blind"]);

/** @param {{ saved_by?: string|null, draft_source?: string|null }} dong */
export function xuatXu({ saved_by, draft_source } = {}) {
  if (saved_by === "machine") return "machine_batch";
  if (saved_by === "human") return draft_source ? "human_after_draft" : "human_blind";
  return "unknown";
}

/** Nhiều dòng của một thẻ: lấy xuất xứ yếu nhất. Không dòng nào → unknown. */
export const yeuNhat = (ds) => XUAT_XU.find((x) => ds.includes(x)) ?? "unknown";

/** Ba cột đọc qua to_jsonb để DB chưa áp migration 188 cho ra rỗng, không lỗi thiếu cột. `l` là bí danh của eval_labels. */
export const COT_XUAT_XU = "to_jsonb(l) ->> 'saved_by' AS saved_by, to_jsonb(l) ->> 'draft_source' AS draft_source, to_jsonb(l) ->> 'model' AS model";
