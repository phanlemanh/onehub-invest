// Chữ của /ops/api-clients «Khách API» (PB16 ops-khach-api). Nhãn theo CONTEXT.md: «Khách API», «Khoá khách».
import type { KhachHang, TrangThaiKhoa } from "@/lib/khach-api"

export const TITLE = "Khách API"
export const DESCRIPTION = "Khách gọi API dữ liệu: cấp, xoay, thu hồi khoá, chỉnh lớp dữ liệu và hạn mức mỗi ngày."
export const CRUMBS = [{ label: "Vận hành", href: "/ops" }, { label: TITLE }]

export const NHAN_LOAI: Record<KhachHang["kind"], string> = { internal: "Nội bộ", partner: "Đối tác" }
export const NHAN_TRANG_THAI_KHACH: Record<KhachHang["status"], { label: string; variant: "success-light" | "secondary" }> = {
  active: { label: "Đang bật", variant: "success-light" },
  disabled: { label: "Đã tắt", variant: "secondary" },
}
export const NHAN_TRANG_THAI_KHOA: Record<TrangThaiKhoa, { label: string; variant: "success-light" | "secondary" | "warning-light" }> = {
  dung: { label: "Còn dùng", variant: "success-light" },
  "thu-hoi": { label: "Đã thu hồi", variant: "secondary" },
  "qua-han": { label: "Quá hạn", variant: "warning-light" },
}
export const NHAN_LOP: Record<string, string> = {
  L0: "L0 · Danh mục",
  L1: "L1 · Thị trường tổng hợp",
  L2: "L2 · Tin rao",
  L3: "L3 · Liên hệ người bán",
}
export const KHOA_MOT_LAN = "Khoá chỉ hiện lần này. Chép và gửi cho khách qua kênh riêng — đóng hộp này thì không xem lại được."
export const KHO_CHUA_DUNG = "Kho khách API chưa dựng ở đây. Bốn bảng khách (migration 141) chưa áp ở nơi này — áp lên máy chủ cần lời riêng của owner."
