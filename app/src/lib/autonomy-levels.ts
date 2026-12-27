/**
 * Thang tự chủ (luật 7 của AGENTS.md, ROADMAP §3 mục 61; NB2 xuat-xu-nhan-lop-cho): ô nào của lát nào đã được Mạnh ký lên nấc 2, tức máy được nộp
 * nhãn theo lô vào lớp chờ. Mỗi dòng là một chữ ký ở cổng, thêm bằng PR; không có cờ hay biến môi trường nào thay được. Rỗng: chưa ô nào được ký,
 * mọi lô thật bị từ chối.
 */
import type { LabelField } from "./labels-normalize"

export const LEVEL_2_CELLS: readonly { lat: string; field: LabelField }[] = []
