"use client"

import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { fmtInt, fmtVnDateTime } from "@/lib/format"
import type { KhachHang, KhoaHang } from "@/lib/khach-api"

import { NHAN_LOAI, NHAN_LOP, NHAN_TRANG_THAI_KHACH, NHAN_TRANG_THAI_KHOA } from "./api-clients-text"

export type ViecSheet =
  | { loai: "cap" }
  | { loai: "thoa-thuan" }
  | { loai: "tat" }
  | { loai: "bat" }
  | { loai: "thu-hoi"; khoa: KhoaHang }
  | { loai: "xoay"; khoa: KhoaHang }

/**
 * Sheet chi tiết một khách: thoả thuận đang hiệu lực, lượt hôm nay, danh sách khoá (chỉ tiền tố). Nút theo quyền: owner cấp
 * thêm, xoay, sửa thoả thuận, bật lại; admin thu hồi, tắt khách.
 */
export function ApiClientsSheet({ khach, quyen, pending, onClose, onViec }: {
  khach: KhachHang | null
  quyen: { capKhoa: boolean; thuHoi: boolean }
  pending: boolean
  onClose: () => void
  onViec: (v: ViecSheet) => void
}) {
  return (
    <Sheet open={khach !== null} onOpenChange={(o) => (o ? null : onClose())}>
      <SheetContent side="right" className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl" data-api-clients-sheet="">
        {khach ? (
          <>
            <SheetHeader className="gap-1 border-b">
              <div className="flex flex-wrap items-center gap-2">
                <SheetTitle>{khach.orgName}</SheetTitle>
                <Badge variant={NHAN_TRANG_THAI_KHACH[khach.status].variant}>{NHAN_TRANG_THAI_KHACH[khach.status].label}</Badge>
              </div>
              <SheetDescription>
                {NHAN_LOAI[khach.kind]}
                {khach.contactName ? ` · ${khach.contactName}` : ""}
                {khach.contactEmail ? ` · ${khach.contactEmail}` : ""}
              </SheetDescription>
            </SheetHeader>
            <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
              <section className="flex flex-col gap-2" aria-label="Thoả thuận">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold tracking-tight">Thoả thuận đang hiệu lực</h3>
                  {quyen.capKhoa ? (
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => onViec({ loai: "thoa-thuan" })}>Sửa thoả thuận</Button>
                  ) : null}
                </div>
                {khach.layers ? (
                  <dl className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
                    <dt className="text-muted-foreground">Lớp dữ liệu</dt>
                    <dd>{khach.layers.map((l) => NHAN_LOP[l] ?? l).join(", ")}</dd>
                    <dt className="text-muted-foreground">Lượt gọi hôm nay</dt>
                    <dd className="tabular-nums">{fmtInt(khach.callsToday)} / {fmtInt(khach.dailyCallQuota)}</dd>
                    <dt className="text-muted-foreground">Tin có liên hệ hôm nay</dt>
                    <dd className="tabular-nums">{fmtInt(khach.contactToday)} / {fmtInt(khach.dailyContactQuota)}</dd>
                  </dl>
                ) : (
                  <p className="text-muted-foreground text-sm">Không có thoả thuận đang hiệu lực — mọi khoá của khách bị chặn ở mọi lớp.</p>
                )}
              </section>
              <Separator />
              <section className="flex flex-col gap-2" aria-label="Khoá khách">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold tracking-tight">Khoá khách</h3>
                  {quyen.capKhoa ? (
                    <Button size="sm" variant="outline" disabled={pending || khach.status !== "active"} onClick={() => onViec({ loai: "cap" })}>Cấp thêm khoá</Button>
                  ) : null}
                </div>
                {khach.keys.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Khách chưa có khoá nào.</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Khoá</TableHead>
                        <TableHead>Trạng thái</TableHead>
                        <TableHead>Tạo lúc</TableHead>
                        <TableHead />
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {khach.keys.map((k) => (
                        <TableRow key={k.id} data-key-id={k.id}>
                          <TableCell className="font-mono text-xs" translate="no">{k.prefix}…</TableCell>
                          <TableCell>
                            <Badge variant={NHAN_TRANG_THAI_KHOA[k.trangThai].variant}>{NHAN_TRANG_THAI_KHOA[k.trangThai].label}</Badge>
                            {k.trangThai === "dung" && k.expiresAt ? (
                              <span className="text-muted-foreground block text-xs">hết hạn {fmtVnDateTime(k.expiresAt)}</span>
                            ) : null}
                          </TableCell>
                          <TableCell className="text-xs tabular-nums">{fmtVnDateTime(k.createdAt)}</TableCell>
                          <TableCell>
                            {k.trangThai === "dung" ? (
                              <div className="flex justify-end gap-1">
                                {quyen.capKhoa ? (
                                  <Button size="sm" variant="ghost" disabled={pending} onClick={() => onViec({ loai: "xoay", khoa: k })}>Xoay</Button>
                                ) : null}
                                {quyen.thuHoi ? (
                                  <Button size="sm" variant="ghost" disabled={pending} onClick={() => onViec({ loai: "thu-hoi", khoa: k })}>Thu hồi</Button>
                                ) : null}
                              </div>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </section>
            </div>
            <SheetFooter className="border-t">
              {khach.status === "active" && quyen.thuHoi ? (
                <Button variant="outline" disabled={pending} onClick={() => onViec({ loai: "tat" })}>Tắt khách</Button>
              ) : null}
              {khach.status === "disabled" && quyen.capKhoa ? (
                <Button variant="outline" disabled={pending} onClick={() => onViec({ loai: "bat" })}>Bật lại khách</Button>
              ) : null}
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  )
}
