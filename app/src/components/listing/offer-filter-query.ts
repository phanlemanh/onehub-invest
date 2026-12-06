/**
 * Bộ lọc tin rao — phần thuần: cây `FilterQuery` của @reui/filters ↔ query string. Lọc chạy ở máy chủ (hàng chục nghìn
 * tin), nên URL là trạng thái đã áp; giá trên chip tính bằng tỷ đồng với tin bán, triệu đồng với tin thuê, trên URL bằng đồng.
 */
import {
  createFilterQuery,
  createFilterRule,
  flattenFilterConditions,
} from "@/components/reui/filters/filters-query"
import type { FilterNode, FilterQuery } from "@/components/reui/filters/filters-types"
import type { OfferFilters } from "@/lib/offers-filters"
import { KIND } from "@/lib/vocab.generated"

export const OFFER_FIELD = {
  ward: "ward",
  type: "type",
  price: "price",
  area: "area",
  bedrooms: "bedrooms",
  /** Dự án (CG14): chỉ có chip khi «Chỉ căn giá tốt» bật. */
  project: "project",
} as const

/** Đơn vị giá nhập theo loại tin: gần 99% tin bán từ một tỷ trở lên (đo 02/11), thuê thì tính theo triệu. */
export function priceUnit(kind: OfferFilters["kind"]) {
  return kind === KIND.sale ? { scale: 1_000_000_000, label: "tỷ" } : { scale: 1_000_000, label: "triệu" }
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v)

function rangeRule(id: string, min: number | null, max: number | null): FilterNode | null {
  if (min !== null && max !== null) return createFilterRule({ id: `offer-${id}`, path: [id], operator: "between", value: [min, max] })
  if (min !== null) return createFilterRule({ id: `offer-${id}`, path: [id], operator: "gte", value: min })
  if (max !== null) return createFilterRule({ id: `offer-${id}`, path: [id], operator: "lte", value: max })
  return null
}

/** Cây chip từ bộ lọc đang áp trên URL; id cố định theo trường để không lệch hydrate. */
export function queryFromOfferFilters(f: OfferFilters): FilterQuery {
  const { scale } = priceUnit(f.kind)
  const toUnit = (v: number | null) => (v === null ? null : v / scale)
  const rules = [
    f.wards.length ? createFilterRule({ id: "offer-ward", path: [OFFER_FIELD.ward], operator: "is_any_of", value: f.wards }) : null,
    f.types.length ? createFilterRule({ id: "offer-type", path: [OFFER_FIELD.type], operator: "is_any_of", value: f.types }) : null,
    rangeRule(OFFER_FIELD.price, toUnit(f.priceMin), toUnit(f.priceMax)),
    rangeRule(OFFER_FIELD.area, f.areaMin, f.areaMax),
    f.bedroomsMin !== null ? createFilterRule({ id: "offer-bedrooms", path: [OFFER_FIELD.bedrooms], operator: "gte", value: f.bedroomsMin }) : null,
    // Chế độ thường không có trường «Dự án»: tham số nằm yên trên URL, không thành chip (AC-4).
    f.deal && f.projects.length
      ? createFilterRule({ id: "offer-project", path: [OFFER_FIELD.project], operator: "is_any_of", value: f.projects })
      : null,
  ].filter((r): r is FilterNode => r !== null)
  return createFilterQuery(rules, "and")
}

/**
 * Tham số URL từ cây chip. Điều kiện đang soạn dở bị `flattenFilterConditions` bỏ qua nên không đổi URL; tham số không
 * thuộc chip (loại tin, sắp xếp, chỉ tin có số) do bên gọi giữ.
 */
export function paramsFromOfferQuery(query: FilterQuery, kind: OfferFilters["kind"]): Record<string, string> {
  const out: Record<string, string> = {}
  const ranged = (c: { operator: string; values: unknown[] }, lo: string, hi: string, scale: number) => {
    const a = c.values[0]
    const b = c.values[1]
    if (c.operator === "gte" && isNum(a)) out[lo] = String(Math.round(a * scale))
    else if (c.operator === "lte" && isNum(a)) out[hi] = String(Math.round(a * scale))
    else if (c.operator === "between") {
      if (isNum(a)) out[lo] = String(Math.round(a * scale))
      if (isNum(b)) out[hi] = String(Math.round(b * scale))
    }
  }
  for (const c of flattenFilterConditions(query)) {
    if (c.field === OFFER_FIELD.ward && c.values.length) out.ward = c.values.join(",")
    else if (c.field === OFFER_FIELD.type && c.values.length) out.type = c.values.join(",")
    else if (c.field === OFFER_FIELD.price) ranged(c, "price_min", "price_max", priceUnit(kind).scale)
    else if (c.field === OFFER_FIELD.area) ranged(c, "area_min", "area_max", 1)
    else if (c.field === OFFER_FIELD.bedrooms && isNum(c.values[0])) out.bedrooms = String(c.values[0])
    else if (c.field === OFFER_FIELD.project && c.values.length) out.project = c.values.join(",")
  }
  return out
}

/**
 * Bật, tắt «Chỉ căn giá tốt» và «Ẩn tin cần xác minh» trên query (CG7): luôn về trang 1; tắt chế độ giá tốt thì bỏ cả ẩn tin
 * và kiểu sắp «Giá tốt nhất» (kiểu sắp khác giữ nguyên). `project` giữ nguyên khi tắt: bật lại thì lọc dự án áp lại (CG14 AC-4).
 */
export function toggleDealQuery(q: URLSearchParams, key: "deal" | "hide_suspect", on: boolean): URLSearchParams {
  const r = new URLSearchParams(q)
  r.delete("page")
  if (on) r.set(key, "1")
  else if (key === "deal") for (const k of ["deal", "hide_suspect"]) r.delete(k)
  else r.delete(key)
  if (!r.has("deal") && r.get("sort") === "best-deal") r.delete("sort")
  return r
}

/** Tham số do cây chip quản lý. `project` chỉ thuộc chip khi «Chỉ căn giá tốt» bật; chế độ thường không đụng tới nó (AC-4). */
export function offerFilterKeys(deal: boolean): string[] {
  const keys = ["ward", "type", "price_min", "price_max", "area_min", "area_max", "bedrooms"]
  return deal ? [...keys, "project"] : keys
}

/**
 * Áp cây chip lên query hiện tại: thay đúng các tham số chip quản lý, về trang 1 (đổi dự án cũng vậy). Trả `null` khi tham số
 * chip không đổi, để thanh lọc không đẩy URL thừa.
 */
export function applyOfferQuery(
  q: URLSearchParams,
  query: FilterQuery,
  kind: OfferFilters["kind"],
  deal: boolean,
): URLSearchParams | null {
  const keys = offerFilterKeys(deal)
  const applied = paramsFromOfferQuery(query, kind)
  if (!deal) delete applied.project
  const current = Object.fromEntries(keys.flatMap((k) => (q.get(k) ? [[k, q.get(k) as string]] : [])))
  if (JSON.stringify(Object.entries(applied).sort()) === JSON.stringify(Object.entries(current).sort())) return null
  const r = new URLSearchParams(q)
  for (const k of keys) r.delete(k)
  for (const [k, v] of Object.entries(applied)) r.set(k, v)
  r.delete("page")
  return r
}
