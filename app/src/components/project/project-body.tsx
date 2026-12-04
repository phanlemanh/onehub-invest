import type { ReactNode } from "react"

import { PageHeader, type Crumb } from "@/components/page/page-header"
import { StatTiles } from "@/components/page/stat-tiles"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { fmtCompact, fmtInt, fmtVnDate } from "@/lib/format"
import { PROJECT_BADGE_LABEL, PROJECT_MISSING, type ProjectView } from "./project-types"

/** Khoảng giá chủ đầu tư: «4,09 – 7,92 tỷ»; một giá thì một số. */
export function cdtPriceText(p: ProjectView["cdtPrice"]): string {
  if (!p) return PROJECT_MISSING
  return p.min === p.max ? fmtCompact(p.min) : `${fmtCompact(p.min)} – ${fmtCompact(p.max)}`
}

/** Bốn ô số của đầu trang; ô thiếu ghi «Chưa có thông tin» ở dòng chân. */
export function projectTiles(p: ProjectView) {
  const tin = p.offerCount.sale + p.offerCount.rent
  return [
    { title: "Tin đang rao", value: fmtInt(tin), footer: `${fmtInt(p.offerCount.sale)} bán · ${fmtInt(p.offerCount.rent)} cho thuê` },
    { title: "Toà", value: p.buildings.length ? fmtInt(p.buildings.length) : "—", footer: p.buildings.length ? "Theo danh bạ" : PROJECT_MISSING },
    {
      title: "Căn chủ đầu tư còn",
      value: p.inventory ? fmtInt(p.inventory.available) : "—",
      footer: p.inventory ? `Trên ${fmtInt(p.inventory.total)} căn trong quỹ` : PROJECT_MISSING,
    },
    { title: "Giá chủ đầu tư", value: p.cdtPrice ? cdtPriceText(p.cdtPrice) : "—", footer: p.cdtPrice ? "Giá căn, đồng" : PROJECT_MISSING },
  ]
}

/** Các dòng Thông tin dự án, luôn đủ năm dòng; thiếu thì «Chưa có thông tin». */
export function projectFacts(p: ProjectView): { label: string; value: string; missing: boolean }[] {
  const rows: [string, string | null][] = [
    ["Chủ đầu tư", p.investor],
    ["Pháp lý", p.legalStatus],
    ["Quy mô", p.projectScale],
    ["Tình trạng", p.developmentStatusText],
    ["Phân khu", p.subzones.length ? p.subzones.join(", ") : null],
  ]
  return rows.map(([label, value]) => ({ label, value: value ?? PROJECT_MISSING, missing: value === null }))
}

/** Thân trang một dự án (DA13): đầu trang → bốn ô số → Thông tin dự án → Toà → vùng tin (truyền vào). */
export function ProjectBody({ project: p, offers }: { project: ProjectView; offers: ReactNode }) {
  const crumbs: Crumb[] = [
    { label: "Việt Nam", href: "/vn" },
    { label: p.market.name, href: p.market.path },
    { label: "Dự án" },
  ]
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={crumbs}
        title={p.name}
        stats={[]}
        description={`${p.ward.name}, ${p.market.name}`}
        actions={p.statusBadge ? (
          <Badge variant={p.statusBadge === "dang_mo_ban" ? "success-light" : "secondary"}>{PROJECT_BADGE_LABEL[p.statusBadge]}</Badge>
        ) : undefined}
      />
      <StatTiles items={projectTiles(p)} />
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
        <Frame spacing="default" className="min-w-0">
          <FrameHeader>
            <FrameTitle role="heading" aria-level={2}>Thông tin dự án</FrameTitle>
          </FrameHeader>
          <FramePanel className="flex flex-col gap-4">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              {projectFacts(p).map((f) => (
                <div key={f.label} className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-muted-foreground text-xs">{f.label}</dt>
                  <dd className={f.missing ? "text-muted-foreground break-words" : "break-words"}>{f.value}</dd>
                </div>
              ))}
            </dl>
            {p.catalogAsOf && (p.cdtPrice || p.inventory) && (
              <p className="text-muted-foreground text-xs">Giá và quỹ căn theo danh mục chủ đầu tư, cập nhật {fmtVnDate(p.catalogAsOf)}.</p>
            )}
          </FramePanel>
        </Frame>
        <Frame spacing="default" className="min-w-0">
          <FrameHeader>
            <FrameTitle role="heading" aria-level={2}>Toà</FrameTitle>
          </FrameHeader>
          <FramePanel>
            {p.buildings.length ? (
              <ul className="flex flex-wrap gap-2" aria-label={`${fmtInt(p.buildings.length)} toà`}>
                {p.buildings.map((b) => (
                  <li key={b}>
                    <Badge variant="outline">{b}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>Chưa có danh sách toà của dự án này</EmptyTitle>
                  <EmptyDescription>Toà hiện ở đây khi danh mục chủ đầu tư có toà.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </FramePanel>
        </Frame>
      </div>
      {offers}
    </div>
  )
}
