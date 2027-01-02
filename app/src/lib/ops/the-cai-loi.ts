/**
 * Thẻ cài lỗi của lô bổ sung tin (NB5, thiết kế mục 5): lấy một đề xuất đúng, đổi số đi một, giữ nguyên câu trích, đổi cùng số ấy trong câu căn cứ. Người
 * soát đọc câu trích thì thấy sai. Loại «câu trích bỏ sót chỗ bài nói khác» đi với NB7.
 */
import { randomInt } from "node:crypto"

export type SeedSource = { value: string; quote: string; basis: string }
export type SeededRow = { shownValue: string; quote: string; basis: string }

/** Rỗng khi không đổi được gọn: giá trị không phải số, hay câu căn cứ không mang đúng một lần số ấy. */
export function seedRow(row: SeedSource): SeededRow | null {
  if (!/^[1-9]\d?$/.test(row.value)) return null
  const so = Number(row.value)
  const moi = String(so === 1 || randomInt(2) === 1 ? so + 1 : so - 1)
  const phan = row.basis.split(new RegExp(`(?<!\\d)${so}(?!\\d)`))
  return phan.length === 2 && row.quote.trim() !== "" ? { shownValue: moi, quote: row.quote, basis: phan.join(moi) } : null
}
