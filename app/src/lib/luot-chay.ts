/**
 * BT6b xem lượt chạy trên Ops (_acceptance/luot-chay-tren-ops): kiểu và hàm thuần của khối «Lượt chạy 7 ngày». Dùng được ở cả
 * máy chủ lẫn trình duyệt; phần đọc DB nằm riêng ở luot-chay-doc.ts.
 */
import { VN_TZ, fmtInt, fmtVnClock, vnDayKey } from "./format"
import type { LyDoChuaDo } from "./luot-chay-danh-muc"

export const SO_NGAY = 7
/** Sổ nạp 15 phút một lần; quá ba nhịp mà không có dòng mới thì số trên màn là số cũ. */
export const SO_CU_PHUT = 45

export type KetQuaLuot = "ok" | "failed" | "incomplete" | "open"
/**
 * `khoa`: số thứ tự do app đặt, không phải khoá trong sổ. `luc`: giờ bắt đầu (ms). `buoc`: bước hỏng đầu tiên, hay bước cuối đã chạy của lượt
 * dừng giữa chừng; `tong` là số bước của chính lượt ấy, `ten` trống khi bước chưa có nhãn. `ma`: mã thoát của bước hỏng. `chay`: số bước đã
 * chạy của lượt chưa đủ bước mà đang chạy hoặc đã xong, trống với lượt khác; `coTheXong`: sổ còn để «đang chạy» nhưng dãy bước đã đúng một
 * dạng ngắn mà tệp bọc coi là xong (sổ chờ tối đa hai giờ).
 */
export type LuotChay = { khoa: string; luc: number; giay: number | null; ketQua: KetQuaLuot; buoc: { so: number; tong: number; ten: string | null } | null; ma: number | null; chay: { so: number; tong: number; coTheXong: boolean } | null }
export type TacVuChay = {
  id: string
  nguon: string | null
  ten: string
  tongBuoc: number
  /** Mới nhất trước, chỉ lượt bắt đầu trong bảy ngày VN gần nhất. */
  luot: LuotChay[]
  /** Giờ của lượt đầu tiên có ghi giờ; trước mốc này nhật ký của tác vụ không ghi giờ nên không biết có mấy lượt. */
  coGioTu: number | null
}
export type TacVuChuaDo = { id: string; nguon: string | null; ten: string; lyDo: LyDoChuaDo }
export type SoLuotChay = { nowMs: number; napLuc: number | null; tacVu: TacVuChay[]; chuaDo: TacVuChuaDo[] }
export type SoLuotChayKetQua = { ok: true; data: SoLuotChay } | { ok: false }

export type NgayChay = { ngay: string; luot: number; hong: number; doDang: number; muc: "hong" | "do-dang" | "dat" | "dang-chay" | "khong-luot" | "chua-ghi-gio" }

const NGAY_MS = 86_400_000

/** Bảy ngày VN, cũ → mới, ngày cuối là hôm nay. */
export function bayNgay(t: TacVuChay, nowMs: number): NgayChay[] {
  const theo = new Map<string, LuotChay[]>()
  for (const l of t.luot) {
    const k = vnDayKey(l.luc)
    theo.set(k, [...(theo.get(k) ?? []), l])
  }
  const tu = t.coGioTu === null ? null : vnDayKey(t.coGioTu)
  return Array.from({ length: SO_NGAY }, (_, i) => {
    const ngay = vnDayKey(nowMs - (SO_NGAY - 1 - i) * NGAY_MS)
    const ds = theo.get(ngay) ?? []
    const hong = ds.filter((l) => l.ketQua === "failed").length
    const doDang = ds.filter((l) => l.ketQua === "incomplete").length
    const muc = !ds.length
      ? tu === null || ngay < tu ? "chua-ghi-gio" : "khong-luot"
      : hong ? "hong" : doDang ? "do-dang" : ds.some((l) => l.ketQua === "ok") ? "dat" : "dang-chay"
    return { ngay, luot: ds.length, hong, doDang, muc }
  })
}

export const demKetQua = (t: TacVuChay, k: KetQuaLuot): number => t.luot.filter((l) => l.ketQua === k).length

/** «12 giây», «8 phút 11 giây», «2 giờ 5 phút». */
export function chuThoiLuong(giay: number | null): string {
  if (giay === null) return "—"
  const s = Math.max(0, Math.round(giay))
  if (s < 60) return `${s} giây`
  const p = Math.floor(s / 60)
  if (p < 60) return s % 60 ? `${p} phút ${s % 60} giây` : `${p} phút`
  return p % 60 ? `${fmtInt(Math.floor(p / 60))} giờ ${p % 60} phút` : `${fmtInt(p / 60)} giờ`
}

const NGAY_THANG = new Intl.DateTimeFormat("en-GB", { timeZone: VN_TZ, day: "2-digit", month: "2-digit" })
/** «02:26 · 24/12», giờ VN. */
export const chuLuc = (ms: number): string => `${fmtVnClock(ms)} · ${NGAY_THANG.format(ms)}`
/** «24/12» từ khoá ngày VN «2026-12-24». */
export const chuNgay = (ngay: string): string => `${ngay.slice(8, 10)}/${ngay.slice(5, 7)}`

/** «bước 2/11 «Đẩy dữ liệu lên máy chủ»»; bước chưa có nhãn: «bước 3/6 (chưa có nhãn)». */
export function chuBuoc(l: LuotChay): string {
  if (!l.buoc) return "không rõ bước"
  const { so, tong, ten } = l.buoc
  return `bước ${so}/${tong} ${ten === null ? "(chưa có nhãn)" : `«${ten}»`}`
}

/** «chạy 4/11 bước» của lượt ngắn đã xong; «đã chạy 1/11 bước, có thể đã xong» của lượt sổ còn để đang chạy. */
export function chuChay(l: LuotChay): string | null {
  if (!l.chay) return null
  const so = `chạy ${l.chay.so}/${l.chay.tong} bước`
  return l.ketQua === "open" ? `đã ${so}${l.chay.coTheXong ? ", có thể đã xong" : ""}` : so
}

/** Nguồn còn lịch chưa có sổ, tách hai nhóm: chưa đo tác vụ nào, và mới đo một phần. */
export function nguonThieuSo(so: Pick<SoLuotChay, "tacVu" | "chuaDo">): { chua: string[]; motPhan: string[] } {
  const coSo = new Set(so.tacVu.filter((t) => t.coGioTu !== null).map((t) => t.nguon))
  const thieu = [...new Set([...so.chuaDo, ...so.tacVu.filter((t) => t.coGioTu === null)].map((t) => t.nguon))].filter((n): n is string => n !== null).sort()
  return { chua: thieu.filter((n) => !coSo.has(n)), motPhan: thieu.filter((n) => coSo.has(n)) }
}
