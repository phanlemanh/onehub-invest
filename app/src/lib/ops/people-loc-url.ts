/**
 * Tham số URL của danh sách môi giới (`danh-sach-moi-gioi`, NG3) — đọc và dựng, hàm thuần, không import pg để bộ lọc chạy ở
 * trình duyệt dùng chung. Câu đọc DB và phép kiểm khu, dự án có thật ở `people-loc.ts`.
 *
 * Luật: giá trị lạ bỏ lọc ấy (không lỗi, không danh sách rỗng); đổi một lọc thì về trang 1; trang 1 và lọc tắt không ghi lên URL.
 */

export type LienHeLoc = "verified" | "inferred" | "none"

export type LocMoiGioi = {
  source: string | null
  q: string
  page: number
  /** Mã phường, mã thị trường, hoặc `unknown` (chưa biết khu). Có thật hay không do `chuanHoaLoc` kiểm trên DB. */
  area: string | null
  /** Mã nút dự án (số). */
  project: string | null
  activity: boolean
  contact: LienHeLoc | null
  brokers: boolean
  /** `true` = hiện cả người 0 tin (`?empty=show`); mặc định ẩn. */
  empty: boolean
  /** Người đang mở ở sheet xem nhanh. */
  person: string | null
}

export const KHU_CHUA_BIET = "unknown"

// Cùng khuôn `parseSource`, `parsePage` và khoá người của `people.ts` (tệp đó import pool nên trình duyệt không nạp được).
const MA_NGUON = /^S0[1-9]$/
const KHOA_NGUOI = /^pty_[0-9A-HJKMNP-TV-Z]{26}$/
const MA_KHU = /^[a-z0-9-]{2,80}$/
const MA_DU_AN = /^[1-9]\d{0,17}$/
const LIEN_HE: Record<string, LienHeLoc> = { verified: "verified", inferred: "inferred", none: "none" }

export const LOC_TRONG: LocMoiGioi = {
  source: null,
  q: "",
  page: 1,
  area: null,
  project: null,
  activity: false,
  contact: null,
  brokers: false,
  empty: false,
  person: null,
}

/** Tham số trang nhận từ Next: khoá lặp (`?q=a&q=b`) đến dưới dạng mảng. */
export type ThamSoTrang = Record<string, string | string[] | undefined>

/** Khoá lặp lấy giá trị đầu, như `URLSearchParams.get`. */
const dau = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? v[0] : v)

/** Trần số trang nhận từ URL (100 người một trang → 10 triệu người): quá trần thì về trang 1. */
export const TRANG_TOI_DA = 100_000

export function parseLocMoiGioi(thamSo: ThamSoTrang): LocMoiGioi {
  const sp = Object.fromEntries(Object.entries(thamSo).map(([k, v]) => [k, dau(v)])) as Record<string, string | undefined>
  // Số trang phi thực tế (quá TRANG_TOI_DA hay vượt số nguyên an toàn) về trang 1 như đường cũ: OFFSET vượt bigint làm câu đọc lỗi.
  const so = sp.page && /^\d+$/.test(sp.page) ? Number(sp.page) : 1
  const page = Number.isSafeInteger(so) && so <= TRANG_TOI_DA ? so : 1
  return {
    source: sp.source && MA_NGUON.test(sp.source) ? sp.source : null,
    q: (sp.q ?? "").trim(),
    page: page >= 1 ? page : 1,
    area: sp.area && (sp.area === KHU_CHUA_BIET || MA_KHU.test(sp.area)) ? sp.area : null,
    project: sp.project && MA_DU_AN.test(sp.project) ? sp.project : null,
    activity: sp.activity === "active",
    contact: (sp.contact && Object.hasOwn(LIEN_HE, sp.contact) && LIEN_HE[sp.contact]) || null,
    brokers: sp.brokers === "1",
    empty: sp.empty === "show",
    person: sp.person && KHOA_NGUOI.test(sp.person) ? sp.person : null,
  }
}

/** Đường tới danh sách với lọc `loc` đổi theo `doi`. Đổi bất kỳ lọc nào ngoài `page`, `person` → về trang 1. */
export function hrefLoc(loc: LocMoiGioi, doi: Partial<LocMoiGioi> = {}): string {
  const doiLoc = Object.keys(doi).some((k) => k !== "page" && k !== "person")
  const l: LocMoiGioi = { ...loc, ...doi, page: doi.page ?? (doiLoc ? 1 : loc.page) }
  const sp = new URLSearchParams()
  if (l.source) sp.set("source", l.source)
  if (l.q) sp.set("q", l.q)
  if (l.area) sp.set("area", l.area)
  if (l.project) sp.set("project", l.project)
  if (l.activity) sp.set("activity", "active")
  if (l.contact) sp.set("contact", l.contact)
  if (l.brokers) sp.set("brokers", "1")
  if (l.empty) sp.set("empty", "show")
  if (l.page > 1) sp.set("page", String(l.page))
  if (l.person) sp.set("person", l.person)
  const qs = sp.toString()
  return qs ? `/ops/people?${qs}` : "/ops/people"
}

/** Có lọc khu (phường, thị trường) hay dự án — khi đó thứ tự là «Điểm theo khu». «Chưa biết khu» không tính. */
export function locTheoKhu(loc: Pick<LocMoiGioi, "area" | "project">): boolean {
  // «Chưa biết khu» không đi cùng lọc dự án (`boLocDuAn`): danh sách xếp theo điểm, không theo khu.
  if (loc.area === KHU_CHUA_BIET) return false
  return loc.area !== null || loc.project !== null
}

/** «Chưa biết khu» cùng một dự án: lọc dự án bị bỏ — trang phải nói ra, không bỏ lặng lẽ. */
export function boLocDuAn(loc: Pick<LocMoiGioi, "area" | "project">): boolean {
  return loc.area === KHU_CHUA_BIET && loc.project !== null
}
