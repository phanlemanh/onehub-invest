import type { ReactNode } from "react"
import Link from "next/link"

import { Frame, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import {
  countDealOffers,
  getOfferDealProjects,
  getOfferWards,
  getProjectNames,
  getPublicOffers,
  hasDealRanks,
  hasPublicOffers,
  OFFER_PROJECT_FALLBACK,
  type ListingKind,
  type OfferDealProject,
  type OfferFilters,
} from "@/lib/offers-public"
import { slugifyName } from "@/lib/queries"
import { OffersExplorer } from "./offers-explorer"

/** Vùng tin bán, tin thuê dài hạn — tải trong `RegionError > Suspense` để PageHeader và ô thời hạn đứng trước. */
export async function OffersRegion({
  marketId,
  marketName,
  marketPath,
  kind,
  filters,
  toolbarStart = null,
}: {
  marketId: string
  marketName: string
  marketPath: string
  kind: ListingKind
  filters: OfferFilters
  /** Ô đứng đầu hàng công cụ (thời hạn thuê). */
  toolbarStart?: ReactNode
}) {
  // Bảng hạng vắng (lược đồ chưa áp 104) thì không có công tắc «Chỉ căn giá tốt», trang chạy như trước (ST-offers-no-rank).
  const ranks = await hasDealRanks()
  const deal = ranks && filters.deal
  const [{ rows, total, withPhone }, wards, coTin, dealCount, dealProjects] = await Promise.all([
    getPublicOffers(marketId, filters, ranks),
    getOfferWards(marketId, filters.kind),
    hasPublicOffers(marketId, filters.kind),
    ranks ? countDealOffers(marketId, filters) : Promise.resolve(null),
    // Lựa chọn «Dự án» chỉ có trong chế độ giá tốt (CG14 AC-1); chế độ thường không quét bảng hạng thêm lượt nào.
    deal ? getOfferDealProjects(marketId, filters.kind) : Promise.resolve([] as OfferDealProject[]),
  ])
  // Mã trên URL không có trong danh sách lựa chọn: lấy tên nút, không tên thì «dự án đã chọn» (AC-5); số 0 vì không có căn.
  const thieu = deal ? filters.projects.filter((id) => !dealProjects.some((p) => p.id === id)) : []
  const tenThieu = thieu.length ? await getProjectNames(thieu) : {}
  const projects = [...dealProjects, ...thieu.map((id) => ({ id, name: tenThieu[id] ?? OFFER_PROJECT_FALLBACK, n: 0 }))]
  // Thị trường chưa có tin nào (không phải do bộ lọc) — khác «bộ lọc ra 0» (copy-vi.md).
  if (!coTin) {
    return (
      <div className="flex flex-col gap-4">
        {toolbarStart && <div>{toolbarStart}</div>}
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>Đang thu thập tin rao ở {marketName}</EmptyTitle>
            <EmptyDescription>Chưa có tin đủ giá, diện tích và khu vực ở thị trường này; số liệu khu vực vẫn xem được ở Insight.</EmptyDescription>
          </EmptyHeader>
          <Button variant="outline" size="sm" nativeButton={false} render={<Link prefetch={false} href={marketPath} />}>
            Xem Insight {marketName}
          </Button>
        </Empty>
      </div>
    )
  }
  const wardHrefs = Object.fromEntries(wards.map((w) => [w.id, `${marketPath}/${slugifyName(w.name)}`]))
  return (
    <OffersExplorer
      key={kind}
      rows={rows}
      total={total}
      withPhone={withPhone}
      dealCount={dealCount}
      filters={{ ...filters, deal, hideSuspect: ranks && filters.hideSuspect }}
      projects={projects}
      wards={wards}
      wardHrefs={wardHrefs}
      marketName={marketName}
      toolbarStart={toolbarStart}
    />
  )
}

/** Skeleton đúng bố cục: hàng công cụ · dòng đếm · lưới thẻ không ảnh. */
export function OffersRegionSkeleton({ toolbarStart = null }: { toolbarStart?: ReactNode } = {}) {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Đang tải tin">
      <div className="flex flex-wrap items-center gap-2">
        {toolbarStart}
        <Skeleton className="h-8 flex-1" />
        <Skeleton className="h-8 w-44" />
      </div>
      <Skeleton className="h-4 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Frame key={i}>
            <FramePanel className="flex flex-col gap-3">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-8 w-full" />
            </FramePanel>
          </Frame>
        ))}
      </div>
    </div>
  )
}
