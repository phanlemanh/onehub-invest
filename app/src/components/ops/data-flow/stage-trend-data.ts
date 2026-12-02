import type { FlowDay, FlowWindow } from "@/lib/data-flow-queries"
import { vnDayKey } from "@/lib/format"

import { readOf } from "./flow-branches"

/** Bốn chặng của «Chặng theo ngày» — các chặng lồng nhau, mỗi chặng đếm riêng. */
/** Chặng cuối là Gắn căn theo nghĩa mới (khớp danh bạ, `unitLinked`) — gan-can-dinh-danh-duy-nhat. */
export type StageKey = "received" | "readable" | "offers" | "unitLinked"
export const STAGE_KEYS: readonly StageKey[] = ["received", "readable", "offers", "unitLinked"]

/** Một điểm của trục: khoá ngày giờ VN ("2026-10-24") và số bốn chặng của mọi nguồn trong ngày. */
/** `basketAd` (GT8): bài rổ hàng + quảng cáo của ngày — không phải một chặng, không cộng vào «Đọc được»; null khi khối chưa có khoá. */
export type DayPoint = { key: string; basketAd: number | null } & Record<StageKey, number>

/** Số ngày của biểu đồ theo cửa sổ trang. Chuỗi ngày của getDataFlow chỉ quét 30 ngày, nên «Tất cả» vẽ 30. */
export function chartDaysOf(window: FlowWindow): number {
  return window === "7d" ? 7 : 30
}

/**
 * Trục ngày của «Chặng theo ngày» (Ngoài-8 của DF0): đúng `windowDays` ngày giờ VN liên tiếp kết thúc ở ngày VN của
 * `nowMs` (mốc request). Ngày không có số là điểm 0 ở cả bốn chặng; số của ngày ngoài cửa sổ bị bỏ — không để ngày
 * cũ hơn lấp chỗ, vì đó chính là cách biểu đồ che việc nguồn đã im.
 */
export function dailySeries(days: FlowDay[], nowMs: number, windowDays: number): DayPoint[] {
  // Lùi từng 24 giờ từ mốc rồi lấy ngày giờ VN — giờ VN không đổi theo mùa nên mỗi bước là đúng một ngày lịch.
  const points = new Map<string, DayPoint>()
  for (let i = windowDays - 1; i >= 0; i--) {
    const key = vnDayKey(nowMs - i * 86400000)
    points.set(key, { key, received: 0, readable: 0, offers: 0, unitLinked: 0, basketAd: null })
  }
  for (const d of days) {
    const p = points.get(d.day)
    if (!p) continue
    for (const s of STAGE_KEYS) p[s] += d[s]
    if (typeof d.basket === "number" && typeof d.ad === "number") p.basketAd = (p.basketAd ?? 0) + d.basket + d.ad
  }
  return [...points.values()]
}

/** DF6 (`bai-nhan-tru-bai-chi-anh`): «Đọc được» theo ngày = đọc thành tin rao + đọc thành Yêu cầu khi khối đã tách nhánh bài
 * (Mạnh chốt ở Cổng Phạm vi 09/11); chưa tách → như trước. Chặng khác giữ nguyên. */
export function readDays(days: FlowDay[], branched: boolean): FlowDay[] {
  return branched ? days.map((d) => ({ ...d, readable: readOf(d) })) : days
}
