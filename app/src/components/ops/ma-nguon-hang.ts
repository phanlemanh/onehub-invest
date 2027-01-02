// ma-nguon-hang.ts — TV19 (_acceptance/ops-cloud-nhan-nguon-bang-ma): hàng cho các bảng Ops gọi nguồn bằng mã S0x. Next gửi tên trường của hàng xuống trình duyệt
// cùng dữ liệu, nên hàng của tầng đọc DB được đổi khoá ở máy chủ, trước khi vào thành phần client. Mỗi hàm liệt kê từng trường và dựng đối tượng mới: rải cả hàng
// cũ vào thì khoá cũ đi theo. Tệp này chỉ máy chủ gọi; thành phần client lấy kiểu từ đây bằng `import type`.
import type { SourceFeedHealth } from "@/lib/ops-queries"
import type { CloudFlowDay as CloudFlowDayDb, FlowDay as FlowDayDb, ZaloAllowlistEntry, ZaloGroupRow } from "@/lib/collections-queries"
import type { AirdnaComparison, AirdnaMarketRow, TruthfulCoverageRow as CoverageRowDb } from "@/lib/queries"

/** Một ngày của «Luồng 7 ngày» ở máy thu. */
export type FlowDay = { day: string; s01Seen: number; s01Snapshots: number; s03Posts: number; s03Offers: number; s03ActiveOffers: number }
/** Một ngày của «Luồng 7 ngày» trên máy chủ: null là bản tin không có số, màn hiện «—». */
export type CloudFlowDay = { day: string; s01Seen: number; s03Posts: number | null; s03Offers: number | null; s03ActiveOffers: number | null }
export type S03GroupRow = ZaloGroupRow
export type S03AllowlistEntry = ZaloAllowlistEntry

/** Hàng «Sức khoẻ nguồn»: ghi chú của sổ nguồn và tên bộ nạp cuối là chữ nội bộ, có thể mang tên nguồn thật, và không màn nào hiện chúng. */
export const feedRows = (rows: readonly SourceFeedHealth[]): SourceFeedHealth[] =>
  rows.map((r) => ({ ...r, note: null, lastRunSource: null }))

export const flowRows = (rows: readonly FlowDayDb[]): FlowDay[] =>
  rows.map((r) => ({ day: r.day, s01Seen: r.airbnbListingsSeen, s01Snapshots: r.airbnbSnapshots, s03Posts: r.zaloPosts, s03Offers: r.zaloOffers, s03ActiveOffers: r.s03ActiveOffers }))

export const cloudFlowRows = (rows: readonly CloudFlowDayDb[]): CloudFlowDay[] =>
  rows.map((r) => ({ day: r.day, s01Seen: r.airbnbListingsSeen, s03Posts: r.zaloPosts, s03Offers: r.zaloOffers, s03ActiveOffers: r.s03ActiveOffers }))

export type CoverageRow = {
  areaId: string
  name: string
  ourListings: number
  s02Active: number
  s02Period: string | null
  s02Universe: number
  historyMonths: number
  capturedAt: string | null
  ratio: number | null
  nMarkets: number
}
export const coverageRows = (rows: readonly CoverageRowDb[]): CoverageRow[] =>
  rows.map((r) => ({
    areaId: r.areaId,
    name: r.name,
    ourListings: r.ourListings,
    s02Active: r.airdnaActive,
    s02Period: r.airdnaPeriod,
    s02Universe: r.airdnaUniverse,
    historyMonths: r.historyMonths,
    capturedAt: r.capturedAt,
    ratio: r.ratio,
    nMarkets: r.nMarkets,
  }))

/** Thẻ hiệu chuẩn một khu vực: chỉ các trường thẻ hiện. */
export type S02Comparison = {
  marketScore: { total: number; seasonality: number; revenueGrowth: number; regulation: number; rentalDemand: number } | null
  metrics: { metric: string; ourValue: number | null; ourUnit: string; s02Value: number | null; s02Unit: string; ratio: number | null }[]
  capturedAt: string | null
  representative: { ofMarkets: number }
  sampleListings: number | null
}
export const comparisonRow = (c: AirdnaComparison): S02Comparison => ({
  marketScore: c.marketScore,
  metrics: c.metrics.map((m) => ({ metric: m.metric, ourValue: m.ourValue, ourUnit: m.ourUnit, s02Value: m.airdnaValue, s02Unit: m.airdnaUnit, ratio: m.ratio })),
  capturedAt: c.capturedAt,
  representative: { ofMarkets: c.representative.ofMarkets },
  sampleListings: c.sampleListings,
})

export type S02MarketRow = { s02Id: string; name: string; score: number | null; ourAreaId: string | null; ourListings: number | null }
export const s02MarketRows = (rows: readonly AirdnaMarketRow[]): S02MarketRow[] =>
  rows.map((r) => ({ s02Id: r.airdnaId, name: r.name, score: r.score, ourAreaId: r.ourAreaId, ourListings: r.ourListings }))
