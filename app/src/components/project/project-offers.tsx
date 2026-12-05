import Link from "next/link"

import { OfferCard } from "@/components/listing/offer-card"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { fmtInt } from "@/lib/format"
import type { PublicOffer } from "@/lib/offers-public"
import { getProjectOffers, PROJECT_OFFERS_PAGE } from "@/lib/projects-public"
import { slugifyName } from "@/lib/queries"
import { ProjectKindToggle, type ProjectOfferKind } from "./project-kind-toggle"

export { PROJECT_OFFERS_PAGE }

const KIND_VI: Record<ProjectOfferKind, string> = { sale: "bán", rent: "cho thuê" }

/** Đầu vùng tin: tiêu đề + Bán | Cho thuê — đứng cả lúc tải, trống, lỗi. */
export function ProjectOffersHead({ kind, counts }: { kind: ProjectOfferKind; counts: Record<ProjectOfferKind, number> }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-sm font-semibold tracking-tight">Tin đang rao</h2>
      <ProjectKindToggle kind={kind} counts={counts} />
    </div>
  )
}

/** Lưới tin của dự án, 24 tin mỗi trang; trống thì gợi ý loại kia. */
export function ProjectOffers({
  projectName,
  basePath,
  kind,
  counts,
  rows,
  page,
  wardHrefOf,
}: {
  projectName: string
  basePath: string
  kind: ProjectOfferKind
  counts: Record<ProjectOfferKind, number>
  rows: PublicOffer[]
  page: number
  wardHrefOf: (o: PublicOffer) => string | null
}) {
  const total = counts[kind]
  const other: ProjectOfferKind = kind === "sale" ? "rent" : "sale"
  const pages = Math.max(1, Math.ceil(total / PROJECT_OFFERS_PAGE))
  const href = (k: ProjectOfferKind, p = 1) => {
    const q = new URLSearchParams()
    if (k === "rent") q.set("kind", "rent")
    if (p > 1) q.set("page", String(p))
    const s = q.toString()
    return `${basePath}${s ? `?${s}` : ""}#tin`
  }
  if (total === 0) {
    return (
      <Empty className="border">
        <EmptyHeader>
          <EmptyTitle>Chưa có tin {KIND_VI[kind]} ở {projectName}</EmptyTitle>
          <EmptyDescription>
            {counts[other] > 0 ? `Dự án đang có ${fmtInt(counts[other])} tin ${KIND_VI[other]}.` : "Tin mới hiện ở đây khi có người đăng."}
          </EmptyDescription>
        </EmptyHeader>
        {counts[other] > 0 && (
          <EmptyContent>
            <Button variant="outline" nativeButton={false} render={<Link prefetch={false} href={href(other)} />}>
              Xem tin {KIND_VI[other]}
            </Button>
          </EmptyContent>
        )}
      </Empty>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <p className="text-muted-foreground text-sm tabular-nums">
        {fmtInt(total)} tin {KIND_VI[kind]}
        {pages > 1 && ` · trang ${fmtInt(page)}/${fmtInt(pages)}`}
      </p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((o) => (
          <OfferCard key={o.offerId} offer={o} wardHref={wardHrefOf(o)} />
        ))}
      </div>
      {pages > 1 && (
        <nav aria-label="Phân trang tin" className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} nativeButton={false} render={<Link prefetch={false} href={href(kind, page - 1)} />}>
            Trang trước
          </Button>
          <Button variant="outline" size="sm" disabled={page >= pages} nativeButton={false} render={<Link prefetch={false} href={href(kind, page + 1)} />}>
            Trang sau
          </Button>
        </nav>
      )}
    </div>
  )
}

/** Vùng tin dựng phía máy chủ: đọc một trang tin của dự án rồi dựng lưới. Trang bọc Suspense (Skeleton) và RegionError (Thử lại). */
export async function ProjectOffersRegion({
  projectNodeId,
  marketPath,
  ...rest
}: Omit<Parameters<typeof ProjectOffers>[0], "rows" | "wardHrefOf"> & { projectNodeId: string; marketPath: string }) {
  const rows = rest.counts[rest.kind] > 0 ? await getProjectOffers(projectNodeId, rest.kind, rest.page) : []
  return <ProjectOffers {...rest} rows={rows} wardHrefOf={(o) => (o.ward.name ? `${marketPath}/${slugifyName(o.ward.name)}` : null)} />
}

/** Skeleton đúng bố cục lưới tin. */
export function ProjectOffersSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Đang tải tin">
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
