"use client"

// chuyển thể từ @reui/solution-ai-ops-2 (provider-settings.tsx · SettingsDialog, nhánh "connect"):
// hộp kết nối một tài khoản — thay ô nhập khoá bằng ảnh mã QR của Zalo, rồi theo tới bài S03 mới đầu tiên (VH6).
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"

import { LoiDangNhap, NhanDangNhap, nutCuaHop, type KetQuaHoi } from "./zalo-login-state"

export function ZaloQrDialog({
  accountId,
  kq,
  onOpenChange,
  onRetry,
  onCancelLogin,
  onViewGroups,
}: {
  /** null = đóng. */
  accountId: string | null
  kq: KetQuaHoi | undefined
  onOpenChange: (open: boolean) => void
  onRetry: () => void
  onCancelLogin: () => void
  onViewGroups: () => void
}) {
  const trangThai = kq?.trangThai ?? null
  const choQuet = trangThai?.ma === "cho-quet" && !!kq?.qrBase64
  const nut = trangThai ? nutCuaHop(trangThai.ma) : []
  return (
    <Dialog open={accountId !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Đăng nhập <span translate="no">{accountId}</span></DialogTitle>
          {choQuet ? (
            <DialogDescription>Mở ứng dụng Zalo trên điện thoại của số dùng cho tài khoản này rồi quét mã. Mã hết hạn sau 100 giây.</DialogDescription>
          ) : null}
        </DialogHeader>
        <div className="flex flex-col items-center gap-3">
          {choQuet ? (
            // eslint-disable-next-line @next/next/no-img-element -- ảnh QR là data URI do API trả, không qua tối ưu ảnh của Next
            <img src={`data:image/png;base64,${kq.qrBase64}`} alt="Mã QR đăng nhập Zalo" className="size-48" />
          ) : null}
          {trangThai ? <NhanDangNhap trangThai={trangThai} /> : null}
          {!trangThai || trangThai.ma === "sinh-ma" ? <Skeleton className="size-48" aria-hidden="true" /> : null}
          {trangThai ? <LoiDangNhap trangThai={trangThai} truoc={kq?.truoc ?? null} /> : null}
        </div>
        <DialogFooter>
          {nut.includes("huy") ? (
            <Button type="button" variant="ghost" onClick={onCancelLogin}>
              Huỷ đăng nhập
            </Button>
          ) : null}
          {nut.includes("ma-moi") ? (
            <Button type="button" variant="outline" onClick={onRetry}>
              Mã QR mới
            </Button>
          ) : null}
          {nut.includes("xem-nhom") ? (
            <Button type="button" variant="outline" onClick={onViewGroups}>
              Xem nhóm
            </Button>
          ) : null}
          <DialogClose render={<Button type="button" />}>Xong</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
