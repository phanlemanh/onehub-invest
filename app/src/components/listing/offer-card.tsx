import Link from "next/link"
import { cn } from "cn"

import { Badge } from "@/components/reui/badge"
import { chuDienTichSuyRa, chuKhoangGiaM2, fmtCompact, fmtInt, khoangGiaM2TuDai } from "@/lib/format"
import { marketShortName, type PublicOffer } from "@/lib/offers-filters"
import { KIND, LABELS_VI, PROPERTY_TYPE } from "@/lib/vocab.generated"
import { LISTING_LINK, ListingCardFrame } from "./listing-card"
import { bedroomsVi } from "./listing-labels"
import { OfferContact } from "./offer-contact"
import { OfferDealBlock } from "./offer-deal"
import { OfferLabelHelp } from "./offer-label-help"

/** Thông số theo loại hình; trường thiếu thì bỏ, không in chữ «chưa có». */
export function offerSpecs(o: PublicOffer): string[] {
  const pn = bedroomsVi(o.bedrooms)
  const wc = o.bathrooms === null ? null : `${o.bathrooms} WC`
  const tang = o.stories === null ? null : `${o.stories} tầng`
  const matTien = o.frontageLength === null ? null : `Mặt tiền ${fmtCompact(o.frontageLength)} m`
  const rieng =
    o.propertyType === PROPERTY_TYPE.apartment ? [pn, wc]
    : o.propertyType === PROPERTY_TYPE.house ? [tang, pn]
    : o.propertyType === PROPERTY_TYPE.land ? [matTien]
    : [pn]
  return [
    LABELS_VI.property_type[o.propertyType as keyof typeof LABELS_VI.property_type] ?? o.propertyType,
    dienTichVi(o),
    ...rieng,
  ].filter((s): s is string => Boolean(s))
}

/** Diện tích trên thẻ: m² thật; tin S03 thiếu m² có dải thì «≈ a–b m² · suy ra» (GC3), không có cả hai thì «— m²» như cũ. */
export function dienTichVi(o: PublicOffer): string {
  return o.areaM2 === null && o.areaBand ? chuDienTichSuyRa(o.areaBand) : `${fmtInt(o.areaM2)} m²`
}

/** Giá/m² của tin bán: số thật; tin dải thì Khoảng giá/m² suy ra (giá ÷ hai đầu dải). Tin thuê không có. */
export function giaM2Vi(o: PublicOffer): string | null {
  if (o.kind !== KIND.sale) return null
  if (o.pricePerm2 !== null) return `${fmtCompact(o.pricePerm2)}/m²`
  return o.areaM2 === null && o.areaBand ? chuKhoangGiaM2(khoangGiaM2TuDai(o.priceVnd, o.areaBand)) : null
}

/** Tuổi tin tính từ lần đầu hệ thống thấy, nên chữ nói «thấy», không nói «đăng». */
export function firstSeenVi(days: number): string {
  return `Thấy từ ${days === 0 ? "hôm nay" : days === 1 ? "hôm qua" : `${fmtInt(days)} ngày trước`}`
}

/** Tiêu đề của tin dựng từ thông số, không dùng tên người đăng: «Căn hộ 75 m² · 3 PN». */
export function offerTitle(o: PublicOffer): string {
  return offerSpecs(o).slice(0, 3).join(" · ")
}

/** Giá của tin theo loại tin; thuê thì theo tháng. */
export function offerPrice(o: PublicOffer): string {
  return `${fmtCompact(o.priceVnd)}${o.kind === KIND.rent_lt ? "/tháng" : ""}`
}

/**
 * Thẻ tin bán, tin thuê dài hạn: khung thẻ chung, hàng cuối là người đăng và nút lấy số. Chưa có ô ảnh (hàng anh-tin-cong-khai).
 * Liên kết ở giá phủ cả thân thẻ; liên kết phường, nhãn, Xem số nằm trên nó vì mỗi thứ có việc riêng.
 */
export function OfferCard({ offer: o, wardHref }: { offer: PublicOffer; wardHref: string | null }) {
  return (
    <ListingCardFrame
      data-listing-id={o.offerId}
      price={
        <Link
          prefetch={false}
          href={`/listing/${o.offerId}`}
          aria-label={`${offerPrice(o)}, xem tin ${offerTitle(o)}`}
          className="focus-visible:ring-ring rounded-sm outline-none after:absolute after:inset-0 hover:underline focus-visible:ring-2"
        >
          {offerPrice(o)}
        </Link>
      }
      priceNote={giaM2Vi(o)}
      meta={firstSeenVi(o.firstSeenDays)}
      // Tin giá tốt: khối nhãn + lý do (CG7). Tin khác giữ đúng nhãn nguồn của TR1 (giai-thich-nhan-chua-xac-minh GT-AC-3 đo dòng này).
      name={o.deal ? <OfferDealBlock offer={o} /> : o.unverified ? <div className="relative z-10 w-fit"><OfferLabelHelp what="offer"><Badge variant="warning-light">Chưa xác minh</Badge></OfferLabelHelp></div> : null}
      specs={offerSpecs(o)}
      place={
        // VT0: dòng vị trí xuống tối đa hai dòng — một dòng cắt mất tên thị trường ở thẻ có cả dự án lẫn đường (E7 vòng 1).
        <p className="line-clamp-2">
          {o.projectName && o.projectHref ? (
            <>
              <Link prefetch={false} href={o.projectHref} className={cn(LISTING_LINK, "relative z-10")}>
                {o.projectName}
              </Link>
              {" · "}
            </>
          ) : o.projectName ? (
            `${o.projectName} · `
          ) : (
            ""
          )}
          {wardHref ? (
            <Link prefetch={false} href={wardHref} className={cn(LISTING_LINK, "relative z-10")}>
              {o.ward.name}
            </Link>
          ) : (
            o.ward.name
          )}
          {o.marketName ? `, ${marketShortName(o.marketName)}` : ""}
          {o.street ? ` · ${o.street}` : ""}
        </p>
      }
      footer={
        <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3">
          <p className="min-w-0 grow basis-32 truncate text-sm">
            {o.sellerName ? (
              <>
                <span className="text-muted-foreground">Đăng bởi </span>
                <span className="font-medium">{o.sellerName}</span>
              </>
            ) : (
              <span className="text-muted-foreground">{o.sellerManyNames ? "Tài khoản nhiều tên" : "Chưa có tên"}</span>
            )}
          </p>
          <div className="relative z-10 ml-auto max-w-full">
            <OfferContact offerId={o.offerId} hasPhone={o.hasPhone} inferred={o.phoneInferred} />
          </div>
        </div>
      }
    />
  )
}
