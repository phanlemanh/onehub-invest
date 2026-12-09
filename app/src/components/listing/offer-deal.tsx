import Link from "next/link"

import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { fmtCompact, fmtInt, fmtPct } from "@/lib/format"
import {
  OFFER_DEAL_CONFIDENCE,
  OFFER_SIMILAR_MAX,
  offerDealConfidenceText,
  type OfferDeal,
  type OfferDealConfidence,
  type OfferRank,
  type PublicOffer,
} from "@/lib/offers-filters"
import { KIND } from "@/lib/vocab.generated"
import { firstSeenVi } from "./offer-card"
import { OfferLabelHelp } from "./offer-label-help"

/**
 * Căn giá tốt trên Invest (hồ sơ can-gia-tot-tren-invest): nhãn, lý do và nhóm «+N tin tương tự» dùng chung thẻ và Trang tin.
 * Một thẻ chỉ có một Badge «Chưa xác minh»: tin giá tốt của nguồn nhóm cộng đồng gộp hai lý do vào cùng lời giải thích.
 */

/**
 * Độ tin cậy của phép so (CG14 AC-6): theo số căn của nhóm so — ≥ 50 «cao», 20–49 «trung bình», 10–19 «thấp»; dưới 10 (hay số
 * lạ) không có mức. Ngưỡng đọc từ `OFFER_DEAL_CONFIDENCE`, sắp từ cao xuống.
 */
export function dealConfidence(n: number): OfferDealConfidence | null {
  if (!Number.isFinite(n)) return null
  return OFFER_DEAL_CONFIDENCE.find((m) => n >= m.min)?.label ?? null
}

/** «So với 14 căn ở Vinhomes Ocean Park 1 · thấp hơn trung vị 12,0%», nối «· {offerDealConfidenceText(mức)}» khi n có mức. */
export function dealReason(d: OfferDeal): string {
  const goc = `So với ${fmtInt(d.n)} căn ở ${d.projectName} · thấp hơn trung vị ${fmtPct(d.belowMedianPct / 100)}`
  const muc = dealConfidence(d.n)
  return muc ? `${goc} · ${offerDealConfidenceText(muc)}` : goc
}

/**
 * Câu hạng giá trên Trang tin (HG1): «So với 513 căn ở Vinhomes Ocean Park 1 · cao hơn trung vị 12,4%», «… · ngang trung vị».
 * Chữ trung tính cho mọi chiều — không Badge, không màu trạng thái.
 */
export function rankReason(r: OfferRank): string {
  const chieu = r.pct > 0 ? `thấp hơn trung vị ${fmtPct(r.pct / 100)}` : r.pct < 0 ? `cao hơn trung vị ${fmtPct(-r.pct / 100)}` : "ngang trung vị"
  return `So với ${fmtInt(r.n)} căn ở ${r.groupName} · ${chieu}`
}

/** Hàng nhãn của một tin: Giá tốt, Chưa xác minh, Cần xác minh; tin không giá tốt giữ nhãn nguồn như trước. */
export function OfferBadges({ offer: o }: { offer: PublicOffer }) {
  const d = o.deal ?? null
  if (!d) {
    if (!o.unverified) return null
    return (
      <OfferLabelHelp what="offer">
        <Badge variant="warning-light">Chưa xác minh</Badge>
      </OfferLabelHelp>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <OfferLabelHelp what="deal">
        <Badge variant="success-light">Giá tốt</Badge>
      </OfferLabelHelp>
      <OfferLabelHelp what={o.unverified ? "dealUnverifiedGroup" : "dealUnverified"}>
        <Badge variant="warning-light">Chưa xác minh</Badge>
      </OfferLabelHelp>
      {d.suspect && (
        <OfferLabelHelp what="suspect">
          <Badge variant="destructive-light">Cần xác minh</Badge>
        </OfferLabelHelp>
      )}
    </div>
  )
}

/** Giá ngắn của một tin trong nhóm: thuê thì theo tháng. */
const priceOf = (v: number, kind: string) => `${fmtCompact(v)}${kind === KIND.rent_lt ? "/tháng" : ""}`

/** «+N tin tương tự»: các tin khác cùng người bán, cùng dự án, cùng cỡ — mỗi dòng là liên kết Trang tin. */
export function OfferSimilar({ deal: d, kind }: { deal: OfferDeal; kind: string }) {
  if (d.similarCount <= 0) return null
  const more = d.similarCount - d.similar.length
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="link" size="sm" />}>+{fmtInt(d.similarCount)} tin tương tự</PopoverTrigger>
      <PopoverContent>
        <PopoverHeader>
          <PopoverTitle>Cùng người bán, cùng dự án, cùng cỡ</PopoverTitle>
        </PopoverHeader>
        <ul className="flex flex-col gap-2">
          {d.similar.slice(0, OFFER_SIMILAR_MAX).map((s) => (
            <li key={s.offerId} className="flex items-baseline justify-between gap-3 text-sm">
              <Link prefetch={false} href={`/listing/${s.offerId}`} className="text-foreground font-medium tabular-nums underline-offset-4 hover:underline">
                {priceOf(s.priceVnd, kind)} · {fmtInt(s.areaM2)} m²
              </Link>
              <span className="text-muted-foreground text-xs tabular-nums">{firstSeenVi(s.firstSeenDays)}</span>
            </li>
          ))}
        </ul>
        {more > 0 && <p className="text-muted-foreground text-sm">và {fmtInt(more)} tin khác</p>}
      </PopoverContent>
    </Popover>
  )
}

/** Khối nhãn + lý do trên thẻ và Trang tin. */
export function OfferDealBlock({ offer: o }: { offer: PublicOffer }) {
  const d = o.deal ?? null
  const badges = <OfferBadges offer={o} />
  if (!d) return o.unverified ? <div className="relative z-10 w-fit">{badges}</div> : null
  return (
    <div className="relative z-10 flex flex-col gap-1">
      {badges}
      <p className="text-muted-foreground text-sm">{dealReason(d)}</p>
      <div className="w-fit">
        <OfferSimilar deal={d} kind={o.kind} />
      </div>
    </div>
  )
}
