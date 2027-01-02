// Trạng thái đăng nhập QR của một tài khoản thu (VH6), từ lúc xin mã tới bài S03 mới đầu tiên — nhãn dùng chung cho hàng
// tài khoản và hộp QR, lời trong hộp, và các hàm chọn. Máy chủ quyết trạng thái (lib/bai-dau-sau-dang-nhap.ts); ở đây
// chỉ đổi mã thành chữ.
import Link from "next/link"

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import type { MaTrangThai, TrangThaiDangNhap } from "@/lib/bai-dau-sau-dang-nhap"
import { fmtVnClock } from "@/lib/format"

/** Phản hồi của `/api/v1/ops/zalo/login`. `truoc`: lượt mới dừng trước khi có mã, đây là lần đăng nhập thành công trước. */
export type KetQuaHoi = {
  qrBase64: string | null
  processAlive: boolean
  trangThai: TrangThaiDangNhap | null
  truoc: TrangThaiDangNhap | null
}

/** Trạng thái không tự đổi nữa nếu người vận hành không bấm gì. */
const DUNG: readonly MaTrangThai[] = ["co-bai", "chua-co-ma", "chua-dang-nhap"]

/** Trạng thái hiện ở hàng tài khoản: lượt mới không ra mã thì lần đăng nhập trước vẫn là câu trả lời đúng. */
export function trangThaiHang(kq: KetQuaHoi | undefined): TrangThaiDangNhap | null {
  return kq?.truoc ?? kq?.trangThai ?? null
}

/** Tài khoản cần hỏi lại ở nhịp này: chưa hỏi lần nào, hoặc trạng thái còn tự đổi được. */
export function canHoi(accountIds: string[], kq: Record<string, KetQuaHoi | undefined>): string[] {
  return accountIds.filter((id) => {
    const v = kq[id]
    if (!v) return true
    const t = trangThaiHang(v)
    return t !== null && !DUNG.includes(t.ma)
  })
}

export const MAU_NHAN: Record<MaTrangThai, "outline" | "info-light" | "success-light" | "warning-light" | "destructive-light"> = {
  "sinh-ma": "outline",
  "cho-quet": "outline",
  "ma-het-han": "warning-light",
  "chua-co-ma": "warning-light",
  "chua-dang-nhap": "warning-light",
  "cho-bai": "info-light",
  "co-bai": "success-light",
  "qua-han": "warning-light",
  "khong-vao-kho": "destructive-light",
  "mat-noi": "destructive-light",
  "khong-doc-duoc": "destructive-light",
}

function chuNhan(t: TrangThaiDangNhap): string {
  switch (t.ma) {
    case "sinh-ma":
      return "Đang xin mã QR"
    case "cho-quet":
      return "Đang chờ quét"
    case "ma-het-han":
      return "Mã đã hết hạn"
    case "chua-co-ma":
      return "Chưa có mã QR"
    case "chua-dang-nhap":
      return "Chưa đăng nhập được"
    case "cho-bai":
      return "Chờ bài đầu tiên"
    case "co-bai":
      return `Bài mới đầu tiên lúc ${fmtVnClock(t.luc)}`
    case "qua-han":
      return `Chưa có bài sau ${t.han} phút`
    case "khong-vao-kho":
      return "Bài tới máy, chưa vào kho"
    case "mat-noi":
      return "Mất kết nối"
    case "khong-doc-duoc":
      return "Không đọc được nhật ký"
  }
}

export function NhanDangNhap({ trangThai }: { trangThai: TrangThaiDangNhap }) {
  return (
    <Badge variant={MAU_NHAN[trangThai.ma]} role="status" className="tabular-nums">
      {chuNhan(trangThai)}
    </Badge>
  )
}

export type NutHop = "huy" | "ma-moi" | "xem-nhom"

/** Nút của hộp theo trạng thái. Đã đăng nhập xong thì không mời xin mã mới: còn phiên thì lệnh dừng trước khi có mã. */
export function nutCuaHop(ma: MaTrangThai): NutHop[] {
  switch (ma) {
    case "sinh-ma":
      return ["huy"]
    case "cho-quet":
    case "ma-het-han":
      return ["huy", "ma-moi"]
    case "chua-co-ma":
    case "chua-dang-nhap":
      return ["ma-moi"]
    case "qua-han":
      return ["xem-nhom"]
    default:
      return []
  }
}

const thuThap = (
  <Link href="/ops/collections" className="text-foreground underline underline-offset-4">
    Thu thập
  </Link>
)

function noiDung(t: TrangThaiDangNhap): { tieuDe: string; than: React.ReactNode } | null {
  const luc = fmtVnClock(t.dangNhapLuc)
  switch (t.ma) {
    case "sinh-ma":
    case "cho-quet":
      return null
    case "ma-het-han":
      return { tieuDe: "Mã QR chỉ dùng được 100 giây", than: <p>Bấm «Mã QR mới» khi đã cầm điện thoại.</p> }
    case "chua-co-ma":
      return {
        tieuDe: "Lệnh đăng nhập dừng trước khi có mã",
        than: <p>Thường gặp khi tài khoản vẫn còn phiên: quét lại không giúp. Mở {thuThap} xem kênh còn nối không.</p>,
      }
    case "chua-dang-nhap":
      return { tieuDe: "Lần quét không thành, hoặc bị từ chối trên điện thoại", than: <p>Bấm «Mã QR mới» khi đã cầm điện thoại.</p> }
    case "cho-bai":
      return {
        tieuDe: `Đã đăng nhập lúc ${luc}`,
        than: (
          <p>
            Đang chờ bài đầu tiên từ các nhóm. Chưa có trước {fmtVnClock(t.nhacLuc)} thì trang sẽ nhắc cần kiểm gì. Đóng hộp này vẫn xem được ở hàng tài khoản.
          </p>
        ),
      }
    case "co-bai":
      return { tieuDe: "S03 đã chảy lại", than: <p>Đăng nhập lúc {luc}, bài đầu tiên vào kho lúc {fmtVnClock(t.luc)}.</p> }
    case "qua-han":
      return {
        tieuDe: `Đã đăng nhập lúc ${luc} nhưng chưa có bài`,
        than: (
          <ol className="flex list-decimal flex-col gap-1 pl-4">
            <li>
              Bấm <b>Xem nhóm</b>: nhóm cần thu còn bật không.
            </li>
            <li>Mở {thuThap}: kênh còn báo nối không.</li>
            <li>Quá 15 phút vẫn không có: mở runbook «Kênh S03 đứt», làm đủ bước 5.</li>
          </ol>
        ),
      }
    case "khong-vao-kho":
      return {
        tieuDe: "Đăng nhập tốt, chỗ hỏng ở bước ghi",
        than: <p>Bài đầu tiên tới lúc {fmtVnClock(t.luc)} nhưng dịch vụ nhận bài không ghi được. Kiểm dịch vụ nhận bài. Không cần quét lại QR.</p>,
      }
    case "mat-noi":
      return {
        tieuDe: "Kênh báo mất nối sau khi đăng nhập",
        than: <p>Quét lại không giúp vì tài khoản đã có phiên. Mở {thuThap} xem kênh, rồi làm theo runbook «Kênh S03 đứt».</p>,
      }
    case "khong-doc-duoc":
      return {
        tieuDe: `Đã đăng nhập lúc ${luc}, chưa biết có bài hay không`,
        than: <p>Trang không đọc được nhật ký nhận bài. Mở {thuThap} xem giờ bài cuối.</p>,
      }
  }
}

/** Lời trong hộp QR: chuyện gì đang xảy ra và người vận hành làm gì tiếp. Lúc xin mã và chờ quét thì chính mã QR là lời. */
export function LoiDangNhap({ trangThai, truoc }: { trangThai: TrangThaiDangNhap; truoc: TrangThaiDangNhap | null }) {
  const nd = noiDung(trangThai)
  if (!nd) return null
  return (
    <Alert role="note">
      <AlertTitle className="line-clamp-none">{nd.tieuDe}</AlertTitle>
      <AlertDescription>
        {nd.than}
        {truoc ? <p>Lần đăng nhập thành công gần nhất: {fmtVnClock(truoc.dangNhapLuc)}.</p> : null}
      </AlertDescription>
    </Alert>
  )
}
