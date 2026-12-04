/**
 * BẢN BẤM ĐƯỢC cho bước thiết kế giao diện (S1-D) của DA13 — KHÔNG phải dữ liệu thật của trang.
 * Hồ sơ dự án lấy theo số đếm 04/12 trên DB máy thu (thông tin dự án là công khai, ROADMAP §3 mục 38); tin rao là tin GIẢ dựng
 * cho bố cục, không có người bán thật. S3 thay tệp này bằng loader `lib/projects-public.ts`, rồi xoá.
 */
import type { PublicOffer } from "@/lib/offers-public"
import { KIND } from "@/lib/vocab.generated"
import type { ProjectView } from "./project-types"

export const PROTO_PROJECTS: Record<string, ProjectView> = {
  "vinhomes-smart-city": {
    slug: "vinhomes-smart-city",
    name: "Vinhomes Smart City",
    ward: { id: "vn-hanoi-tay-mo", name: "Tây Mỗ" },
    market: { id: "vn-hanoi", name: "Thành phố Hà Nội", path: "/vn/hanoi" },
    statusBadge: null,
    investor: "VINHOMES",
    legalStatus: "50 năm",
    projectScale: null,
    developmentStatusText: "Đã hoàn thiện",
    subzones: [],
    buildings: ["GS1", "GS2", "GS3", "GS5", "GS6", "S1.01", "S1.02", "S1.03", "S1.05", "S1.06", "S2.01", "S2.02", "S2.03", "S2.05",
      "S3.01", "S3.02", "S3.03", "S4.01", "S4.02", "S4.03", "SA1", "SA2", "SA3", "SA5", "TC1", "TC2", "TC3", "TK1", "TK2"],
    offerCount: { sale: 180, rent: 377 },
    cdtPrice: { min: 38_378_782_125, max: 54_750_651_304 },
    inventory: { total: 4, available: 0 },
    catalogAsOf: "2026-11-28T23:30:01Z",
  },
  "mizuki-park": {
    slug: "mizuki-park",
    name: "Mizuki Park",
    ward: { id: "vn-hcmc-binh-hung", name: "Bình Hưng" },
    market: { id: "vn-hcmc", name: "Thành phố Hồ Chí Minh", path: "/vn/hcmc" },
    statusBadge: "dang_mo_ban",
    investor: null,
    legalStatus: "Lâu dài",
    projectScale: "26 hecta",
    developmentStatusText: null,
    subzones: [],
    buildings: [],
    offerCount: { sale: 254, rent: 0 },
    cdtPrice: { min: 4_089_341_000, max: 7_915_415_000 },
    inventory: { total: 30, available: 30 },
    catalogAsOf: "2026-11-28T23:30:01Z",
  },
}

/** Tin giả cho bố cục lưới. */
export function protoOffers(p: ProjectView, kind: "sale" | "rent", page: number): PublicOffer[] {
  const total = p.offerCount[kind]
  const start = (page - 1) * 24
  const n = Math.max(0, Math.min(24, total - start))
  return Array.from({ length: n }, (_, i) => {
    const k = start + i
    const area = 45 + ((k * 7) % 60)
    const price = kind === "sale" ? Math.round(area * (52 + (k % 9)) * 1_000_000) : (9 + (k % 12)) * 1_000_000
    return {
      offerId: `offer_proto_${p.slug}_${kind}_${k}`,
      kind: kind === "sale" ? KIND.sale : KIND.rent_lt,
      propertyType: "apartment",
      priceVnd: price,
      areaM2: area,
      pricePerm2: kind === "sale" ? Math.round(price / area) : null,
      bedrooms: 1 + (k % 3),
      bathrooms: 1 + (k % 2),
      stories: null,
      frontageLength: null,
      ward: p.ward,
      street: null,
      sellerName: null,
      sellerManyNames: false,
      hasPhone: false,
      phoneInferred: false,
      unverified: false,
      updatedAt: "2026-12-04T00:00:00Z",
      firstSeenDays: k % 20,
      projectName: p.name,
      marketName: p.market.name,
    }
  })
}
