/** Luật soát mẫu của lô bổ sung tin (NB5 chap-thuan-lo-bo-sung-tin, thiết kế mục 5). Hàm thuần; máy chủ quyết, màn chỉ mượn số để ghi lời. */

/** Số dòng thật của một mẫu đủ căn cứ cho cả lô. Ít hơn thì chỉ dòng vừa soát được ghi. */
export const SAMPLE_SIZE = 75
/** Số dòng mỗi trang trên màn. */
export const PAGE_SIZE = 30

/** Số dòng cố ý sai trộn vào một mẫu: 9%, ít nhất một. */
export const seededCount = (sample: number): number => Math.max(1, Math.round(0.09 * sample))

/** Số thẻ cài phải bắt khi lô còn dòng chưa ai xem. */
export const seededNeeded = (wrong: number): number => (wrong === 2 ? 6 : 5)

export type Verdict = "pass" | "again" | "returned"

/**
 * Kết quả một vòng soát. `full`: mọi dòng sẽ ghi đều đã có người xem, nên dòng sai đã bị loại từng cái và chỉ còn phải xét người soát có bắt được thẻ
 * cài không. Ngoài ca ấy, ngưỡng ghép số dòng sai với số thẻ cài bắt được để độ đúng tối thiểu của phần chưa xem vẫn từ 90%.
 */
export function batchVerdict(v: { full: boolean; wrong: number; seeded: number; caught: number; round: number }): Verdict {
  if (!v.full && v.wrong >= 3) return "returned"
  const du = v.full ? v.caught >= 0.7 * v.seeded : v.caught >= seededNeeded(v.wrong)
  if (du) return "pass"
  return v.round === 1 && !v.full ? "again" : "returned"
}
