import type { Milestone } from "@/lib/data-flow-queries"
import { fmtInt, vnDayKey, vnDayStart } from "@/lib/format"

/** Sáu số mốc S03 (SM1, ON26 thêm Khớp trục và Gắn căn), nhãn theo `CONTEXT.md` mục «Số mốc S03». */
export type MilestoneKey = "project_linked" | "building_linked" | "stack_linked" | "unit_linked" | "project_ranked" | "building_ranked"

export const MILESTONES: readonly { key: MilestoneKey; label: string }[] = [
  { key: "project_linked", label: "Có dự án" },
  { key: "building_linked", label: "Khớp toà" },
  { key: "stack_linked", label: "Khớp trục" },
  { key: "unit_linked", label: "Gắn căn" },
  { key: "project_ranked", label: "Có hạng cấp dự án" },
  { key: "building_ranked", label: "Có hạng cấp phân khu, toà" },
]

export type MilestonePoint = { day: string; value: number | null }

export type MilestoneTile = {
  key: MilestoneKey
  label: string
  /** null khi dòng mới nhất chưa có khoá (bản tin hay dòng số mốc trước ON26) — ô in «—», không 0. */
  value: number | null
  /** Phần trên tin đang rao; null khi mẫu số bằng 0. */
  share: number | null
  /** Số ngày mới nhất trừ số của đúng ngày liền trước; null khi thiếu ngày đó. */
  delta: number | null
  stalled: boolean
  /** Đủ `windowDays` ngày liên tiếp, ngày máy không chạy là null để đường đứt đoạn. */
  series: MilestonePoint[]
}

/** "2026-11-18" lùi `n` ngày lịch. */
const dayBefore = (day: string, n: number) => vnDayKey(vnDayStart(day).getTime() - n * 86400000)

/**
 * Ô số mốc từ chuỗi ngày. «Hôm nay» là ngày mới nhất có số. Đứng yên = ba ngày ĐÃ CHỐT liền nhau trước ngày đó có cùng một số, tức hai
 * ngày liền không đổi; ngày mới nhất chưa chốt nên không tính, vì sáng sớm trước lượt đêm số nào cũng bằng hôm trước.
 */
export function milestoneTiles(rows: Milestone[], windowDays: number): MilestoneTile[] {
  if (rows.length === 0) return []
  const byDay = new Map(rows.map((r) => [r.ngay, r]))
  const latest = [...byDay.keys()].sort().at(-1) as string
  const today = byDay.get(latest) as Milestone
  const at = (n: number) => byDay.get(dayBefore(latest, n))
  // ON26: khoá có thể vắng ở dòng cũ (số mốc thêm sau) — đọc thành null, không trừ ra NaN, không coi là 0.
  const so = (m: Milestone | undefined, key: MilestoneKey): number | null => (typeof m?.[key] === "number" ? (m[key] as number) : null)
  return MILESTONES.map(({ key, label }) => {
    const [d1, d2, d3] = [at(1), at(2), at(3)].map((m) => so(m, key))
    const value = so(today, key)
    return {
      key,
      label,
      value,
      share: value !== null && today.offers_total > 0 ? value / today.offers_total : null,
      delta: value !== null && d1 !== null ? value - d1 : null,
      stalled: d1 !== null && d2 !== null && d3 !== null && d1 === d2 && d2 === d3,
      series: Array.from({ length: windowDays }, (_, i) => ({ day: dayBefore(latest, windowDays - 1 - i), value: so(byDay.get(dayBefore(latest, windowDays - 1 - i)), key) })),
    }
  })
}

/** Dòng phụ dưới số của ô. */
export function deltaLabel(delta: number | null): string {
  if (delta === null) return "Chưa có số hôm trước"
  if (delta === 0) return "Không đổi so với hôm trước"
  return `${delta > 0 ? "+" : "−"}${fmtInt(Math.abs(delta))} so với hôm trước`
}

/** Khoảng số của đường trong cửa sổ đang xem: mỗi ô tự co trục nên độ dốc không so được giữa các ô. */
export function rangeLabel(series: MilestonePoint[]): string {
  const values = series.flatMap((p) => (p.value === null ? [] : [p.value]))
  if (values.length === 0) return "Chưa có số"
  const [low, high] = [Math.min(...values), Math.max(...values)]
  return low === high ? `Cả khoảng: ${fmtInt(low)}` : `Thấp nhất ${fmtInt(low)} · cao nhất ${fmtInt(high)}`
}
