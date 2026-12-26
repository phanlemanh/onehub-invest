"use client"

import { useEffect } from "react"
import { toast } from "sonner"

/** Lát báo «Đã lưu nhãn» khi sang bài kế (DO2); lát khác giữ cách cũ, chỉ chuyển trang. */
const LAT_BAO_DA_LUU: ReadonlySet<string> = new Set(["do2-tin-can"])
const KHOA = "ops-labels:da-luu"

/** Để lại dấu trước khi rời trang: sang bài kế là tải lại đầy đủ, toast bắn ở trang cũ mất trước khi kịp đọc. */
export function danhDauDaLuu(lat: string) {
  if (!LAT_BAO_DA_LUU.has(lat)) return
  try { window.sessionStorage.setItem(KHOA, "1") } catch { /* trình duyệt chặn lưu: chỉ mất lời báo, nhãn đã ghi */ }
}

/** Trang kế đọc dấu, gỡ dấu rồi báo một lần. Đặt ở khung màn, nên bài cuối cùng (không còn biểu mẫu) vẫn báo. */
export function BaoDaLuu({ bao = toast.success }: { bao?: (cau: string) => unknown }) {
  useEffect(() => {
    // Chờ một nhịp: Toaster ở gốc cây đăng ký nhận sau effect của phần con.
    const hen = setTimeout(() => {
      try {
        if (window.sessionStorage.getItem(KHOA) === null) return
        window.sessionStorage.removeItem(KHOA)
      } catch { return }
      bao("Đã lưu nhãn")
    }, 0)
    return () => clearTimeout(hen)
  }, [bao])
  return null
}
