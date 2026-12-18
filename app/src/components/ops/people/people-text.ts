/** Chữ và kiểu dùng chung của /ops/people — tệp không import truy vấn (pg), an toàn cho thành phần client. */

/** Một hàng của bảng /ops/people sau khi áp quyền xem: `an` = vai không được xem bí danh. */
export type HangNguoi = {
  partyKey: string
  source: string
  soTin: number
  soBiDanh: number
  moiGioi: boolean
  an: boolean
  ten: string | null
  taiKhoan: string | null
  sdt: string | null
  /** `tel:+84…` của số gốc; null khi vai không được xem hoặc không có số gốc đúng khuôn. */
  tel: string | null
}

export const AN_VOI_VIEWER = "Ẩn với vai Người xem"
export const LENH_DUNG = "node pipeline/dung-nguoi.mjs"
export const BO_DU_AN = "Lọc «Chưa biết khu» không đi cùng lọc dự án — danh sách dưới đây bỏ lọc dự án và xếp theo điểm tiềm năng."
export const BO_TIM = "Tìm theo tên, tài khoản hay SĐT chỉ dành cho vai Vận hành — danh sách dưới đây không lọc theo chữ tìm."

/** Ngày lịch «YYYY-MM-DD» (cột `date` của NG1: không có giờ, không có múi) để hiển thị; không đọc được → «—». */
export function ngayLich(v: string | null | undefined): string {
  return v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : "—"
}

// ---- Danh sách môi giới (`danh-sach-moi-gioi`, NG3) ----

/** Mức liên hệ của NG1 (`party_activity_stats.contact_level`). */
export type MucLienHeNg1 = "xac_minh" | "suy_ra" | "khong"

/**
 * Một hàng của bảng môi giới sau khi áp quyền xem ở máy chủ. Vai Người xem: tên, số null (`an`), không mức liên hệ, không điểm.
 * Số đọc từ NG1 null khi người chưa có dòng NG1 (`coNg1` false) — bảng ghi «chưa biết».
 */
export type HangMoiGioi = {
  partyKey: string
  source: string
  an: boolean
  ten: string | null
  sdt: string | null
  tel: string | null
  /** Nhãn của số chính: số gốc còn dùng (xác minh) hay số ghi trên tin (suy ra). */
  sdtMuc: "xac_minh" | "suy_ra" | null
  mucLienHe: MucLienHeNg1 | null
  khuChinh: string | null
  duAnChinh: string | null
  tinSong: number | null
  tinMoi30: number | null
  lanCuoi: string | null
  diem: number | null
  /** Điểm × tỉ lệ tin sống trong phạm vi lọc; chỉ có khi đang xếp theo «Điểm theo khu». */
  diemTheoKhu: number | null
  /** Lời giải thích điểm dựng từ `potential_evidence`. */
  loiGiai: string | null
  coNg1: boolean
}

export const NHAN_SO: Record<"xac_minh" | "suy_ra", string> = { xac_minh: "số xác minh", suy_ra: "số suy ra" }
export const CHUA_CO_SO = "chưa có số"
export const CHUA_BIET = "chưa biết"
export const XEP_THEO_KHU = "Xếp theo điểm theo khu"
export const CHUA_CO_NG1 = "Chưa có số tổng hợp"
export const CHUA_CO_NG1_MO =
  "Lọc khu, dự án, hoạt động, liên hệ và điểm chờ lượt tổng hợp theo người (NG1). Danh sách dưới đây vẫn như trước."

/** Lời của danh sách rỗng khi đang lọc một nguồn (Hỏi-4: giữ nguồn trong lọc, nói rõ nguồn ấy chưa có ai khớp). */
export function chuaAiKhop(source: string): string {
  return `${source} chưa có ai khớp`
}

const DIEM = new Intl.NumberFormat("vi-VN", { minimumFractionDigits: 3, maximumFractionDigits: 3 })

/** Điểm ba chữ số thập phân, dấu phẩy kiểu Việt (định dạng số, không phải ngày giờ — không cần múi). */
export function chuDiem(v: number): string {
  return DIEM.format(v)
}
