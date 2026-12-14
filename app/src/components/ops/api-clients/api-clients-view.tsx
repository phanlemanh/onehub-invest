"use client"

import { useCallback, useState } from "react"
import { useRouter } from "next/navigation"
import { KeyRoundIcon, PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { LocalOnlyAlert } from "@/components/ops/local-only-alert"
import { PageHeader } from "@/components/page/page-header"
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { fmtInt } from "@/lib/format"
import type { DanhSachKhach } from "@/lib/khach-api"

import { ApiClientsSheet, type ViecSheet } from "./api-clients-sheet"
import { ApiClientsTable } from "./api-clients-table"
import { CRUMBS, DESCRIPTION, KHO_CHUA_DUNG, TITLE } from "./api-clients-text"
import { DialogKhoaMoi } from "./dialog-khoa-moi"
import { DialogThemKhach, type KhachMoi } from "./dialog-them-khach"
import { DialogThoaThuan, type ThoaThuanMoi } from "./dialog-thoa-thuan"

export type ApiClientsProps = { mode: "chua-dung" } | { mode: "co"; ds: DanhSachKhach; quyen: { capKhoa: boolean; thuHoi: boolean } }

const XAC_NHAN: Record<"thu-hoi" | "xoay" | "tat" | "bat", { title: string; mo: string; nut: string }> = {
  "thu-hoi": { title: "Thu hồi khoá?", mo: "Khoá hết tác dụng trong 30 giây; không bật lại được — khách cần khoá mới.", nut: "Thu hồi" },
  xoay: { title: "Xoay khoá?", mo: "Cấp khoá mới ngay; khoá cũ còn dùng 24 giờ rồi hết hạn. Muốn cắt ngay thì thu hồi khoá cũ sau khi xoay.", nut: "Xoay khoá" },
  tat: { title: "Tắt khách?", mo: "Mọi khoá của khách hết tác dụng trong 30 giây. Chỉ Chủ sở hữu bật lại được.", nut: "Tắt khách" },
  bat: { title: "Bật lại khách?", mo: "Các khoá còn hạn của khách dùng lại được.", nut: "Bật lại" },
}

/** /ops/api-clients «Khách API» (PB16): bảng khách + Sheet chi tiết + các hộp ghi. Ghi qua POST /api/v1/ops/api-clients. */
export function ApiClientsView(props: ApiClientsProps) {
  const router = useRouter()
  const [mo, setMo] = useState<string | null>(null)
  const [them, setThem] = useState(false)
  const [suaTT, setSuaTT] = useState(false)
  const [hoi, setHoi] = useState<Exclude<ViecSheet, { loai: "cap" } | { loai: "thoa-thuan" }> | null>(null)
  const [khoaMoi, setKhoaMoi] = useState<{ khoa: string; ten: string } | null>(null)
  const [pending, setPending] = useState(false)
  const onOpen = useCallback((id: string) => setMo(id), [])

  if (props.mode === "chua-dung") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader crumbs={CRUMBS} title={TITLE} stats={[]} description={DESCRIPTION} />
        <LocalOnlyAlert title="Kho khách API chưa dựng ở đây">{KHO_CHUA_DUNG}</LocalOnlyAlert>
      </div>
    )
  }
  const { ds, quyen } = props
  const khach = ds.khach.find((k) => k.id === mo) ?? null

  async function gui(body: Record<string, unknown>, xong: string, ten?: string): Promise<boolean> {
    setPending(true)
    try {
      const r = await fetch("/api/v1/ops/api-clients", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      const data = (await r.json().catch(() => ({}))) as { key?: string; error?: string; message?: string }
      if (!r.ok) {
        toast.error(`${data.message ?? "Lỗi máy chủ"} (${data.error ?? r.status})`)
        return false
      }
      toast.success(xong)
      if (data.key) setKhoaMoi({ khoa: data.key, ten: ten ?? khach?.orgName ?? "" })
      router.refresh()
      return true
    } catch {
      toast.error("Lỗi mạng — thử lại")
      return false
    } finally {
      setPending(false)
    }
  }

  function onViec(v: ViecSheet) {
    if (!khach) return
    if (v.loai === "cap") void gui({ action: "issue_key", clientId: khach.id }, "Đã cấp khoá mới")
    else if (v.loai === "thoa-thuan") setSuaTT(true)
    else setHoi(v)
  }

  async function xacNhan() {
    if (!hoi || !khach) return
    const h = hoi
    setHoi(null)
    if (h.loai === "thu-hoi") await gui({ action: "revoke_key", clientId: khach.id, keyId: h.khoa.id }, `Đã thu hồi khoá ${h.khoa.prefix}…`)
    if (h.loai === "xoay") await gui({ action: "rotate_key", clientId: khach.id, keyId: h.khoa.id }, "Đã xoay khoá")
    if (h.loai === "tat") await gui({ action: "disable", clientId: khach.id }, "Đã tắt khách")
    if (h.loai === "bat") await gui({ action: "enable", clientId: khach.id }, "Đã bật lại khách")
  }

  const nutThem = quyen.capKhoa ? (
    <Button size="sm" onClick={() => setThem(true)}>
      <PlusIcon data-icon="inline-start" aria-hidden="true" />
      Thêm khách
    </Button>
  ) : undefined
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        crumbs={CRUMBS}
        title={TITLE}
        stats={[`${fmtInt(ds.dangHoatDong)} khách API đang hoạt động`, `${fmtInt(ds.khach.length)} khách`]}
        description={DESCRIPTION}
        actions={nutThem}
      />
      {ds.khach.length === 0 ? (
        <Empty className="border" data-api-clients-empty="">
          <EmptyHeader>
            <EmptyMedia variant="icon"><KeyRoundIcon aria-hidden="true" /></EmptyMedia>
            <EmptyTitle>Chưa có khách API nào</EmptyTitle>
            <EmptyDescription>
              {quyen.capKhoa ? "Thêm khách đầu tiên để cấp khoá gọi API dữ liệu." : "Chỉ Chủ sở hữu thêm khách và cấp khoá."}
            </EmptyDescription>
          </EmptyHeader>
          {nutThem ? <EmptyContent>{nutThem}</EmptyContent> : null}
        </Empty>
      ) : (
        <Frame spacing="default" className="w-full min-w-0">
          <FrameHeader className="flex min-w-0 flex-col gap-0.5">
            <FrameTitle role="heading" aria-level={2}>Khách</FrameTitle>
            <FrameDescription>Lượt gọi và tin có liên hệ tính theo ngày giờ Việt Nam. Mở «Chi tiết» để quản khoá và thoả thuận.</FrameDescription>
          </FrameHeader>
          <FramePanel>
            <ApiClientsTable rows={ds.khach} onOpen={onOpen} />
          </FramePanel>
        </Frame>
      )}
      <ApiClientsSheet khach={khach} quyen={quyen} pending={pending} onClose={() => setMo(null)} onViec={onViec} />
      <DialogThemKhach
        open={them}
        pending={pending}
        onClose={() => setThem(false)}
        onSubmit={async (v: KhachMoi) => {
          if (await gui({ action: "create", ...v }, `Đã tạo khách ${v.orgName.trim()}`, v.orgName.trim())) setThem(false)
        }}
      />
      <DialogThoaThuan
        khach={suaTT ? khach : null}
        pending={pending}
        onClose={() => setSuaTT(false)}
        onSubmit={async (v: ThoaThuanMoi) => {
          if (khach && (await gui({ action: "agreement", clientId: khach.id, ...v }, "Đã lưu thoả thuận"))) setSuaTT(false)
        }}
      />
      <AlertDialog open={hoi !== null} onOpenChange={(o) => (o ? null : setHoi(null))}>
        <AlertDialogContent size="sm" data-api-clients-xac-nhan="">
          {hoi ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>{XAC_NHAN[hoi.loai].title}</AlertDialogTitle>
                <AlertDialogDescription>{XAC_NHAN[hoi.loai].mo}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel variant="ghost">Huỷ</AlertDialogCancel>
                <AlertDialogAction variant={hoi.loai === "bat" ? "default" : "destructive"} onClick={() => void xacNhan()}>{XAC_NHAN[hoi.loai].nut}</AlertDialogAction>
              </AlertDialogFooter>
            </>
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
      <DialogKhoaMoi khoa={khoaMoi?.khoa ?? null} ten={khoaMoi?.ten ?? ""} onClose={() => setKhoaMoi(null)} />
    </div>
  )
}
