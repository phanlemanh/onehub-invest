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
export const BO_TIM = "Tìm theo tên, tài khoản hay SĐT chỉ dành cho vai Vận hành — danh sách dưới đây không lọc theo chữ tìm."

/** Ngày lịch «YYYY-MM-DD» (cột `date` của NG1: không có giờ, không có múi) để hiển thị; không đọc được → «—». */
export function ngayLich(v: string | null | undefined): string {
  return v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : "—"
}
