/**
 * Thang tự chủ (luật 7 của AGENTS.md, ROADMAP §3 mục 61; NB2 xuat-xu-nhan-lop-cho): ô nào của lát nào đã được Mạnh ký lên nấc 2, tức máy được nộp
 * nhãn theo lô vào lớp chờ. Mỗi dòng là một chữ ký ở cổng, thêm bằng PR; không có cờ hay biến môi trường nào thay được. Rỗng: chưa ô nào được ký,
 * mọi lô thật bị từ chối.
 */
import type { LabelField } from "./labels-normalize"
import type { ENRICH_FIELD } from "./vocab.generated"

export const LEVEL_2_CELLS: readonly { lat: string; field: LabelField }[] = []

/**
 * Sổ nấc của Hàng duyệt (NB5 chap-thuan-lo-bo-sung-tin): ô nào được soát mẫu rồi chấp thuận cả lô. Mạnh ký ở Cổng Phạm vi 02/01/2027, Hỏi-1. Khác
 * `LEVEL_2_CELLS`: sổ trên mở quyền nộp nhãn, sổ này mở quyền chấp thuận đề xuất bổ sung tin. Có lần rút lô «do sai» sau `signedAt` thì ô đóng, mở lại
 * bằng một chữ ký mới, tức một `signedAt` mới.
 */
export type ReviewCell = { field: typeof ENRICH_FIELD.bathrooms | typeof ENRICH_FIELD.bedrooms; signedAt: string; needsMeasurement: boolean }
export const REVIEW_LEVEL_2_CELLS: readonly ReviewCell[] = [
  { field: "bathrooms", signedAt: "2027-01-02T04:57:26+07:00", needsMeasurement: true },
  { field: "bedrooms", signedAt: "2027-01-02T04:57:26+07:00", needsMeasurement: false },
]

/** Số đo trên bài người ghi «không nêu»: đọc đủ mấy bài, mấy bài model vẫn ra số. Tệp `ops/bathrooms-measurement.json`, lệnh đo của NB1 sinh ra. */
export type ReviewMeasurement = { field: string; run_id: string; prompt_version: string; read: number; wrong: number; failed: number }
export type CellClosedReason = "chua-ky" | "chua-do" | "do-khong-dat" | "khac-phien-ban" | "rut-do-sai"
/** Dưới chừng này bài đọc đủ thì số đo không kết luận gì. */
const MIN_MEASURED = 30

/** Ô có được mở lô của phiên bản đọc này không. Sai không quá 1 trên 12 thì số đo đạt. */
export function cellOpen(
  cell: ReviewCell | undefined, measurement: ReviewMeasurement | null, promptVersion: string, lastWrongWithdrawalAt: Date | null,
): { open: true } | { open: false; reason: CellClosedReason } {
  const dong = (reason: CellClosedReason) => ({ open: false as const, reason })
  if (!cell) return dong("chua-ky")
  if (lastWrongWithdrawalAt && lastWrongWithdrawalAt.getTime() >= Date.parse(cell.signedAt)) return dong("rut-do-sai")
  if (!cell.needsMeasurement) return { open: true }
  if (!measurement || measurement.field !== cell.field || measurement.read < MIN_MEASURED) return dong("chua-do")
  if (measurement.prompt_version !== promptVersion) return dong("khac-phien-ban")
  return measurement.wrong * 12 <= measurement.read ? { open: true } : dong("do-khong-dat")
}
