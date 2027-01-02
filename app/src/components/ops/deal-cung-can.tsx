"use client"

import { useEffect, useState } from "react"
import { CircleAlertIcon, RotateCwIcon } from "lucide-react"
import Link from "next/link"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { chuSoTin, type DealHang, type KetQuaTinCungCan, type TinCungCan } from "@/lib/deals-chi-tiet"
import { fmtCompactFine, fmtInt, fmtVnDate } from "@/lib/format"

/** Gọi máy chủ lấy các tin cùng căn; `null` khi căn chỉ còn một tin. */
export type TaiTinCungCan = (offerId: string) => Promise<KetQuaTinCungCan | null>

/** Căn S06 có thể gộp vài chục tin: hiện chừng này rồi mới có nút mở hết, để phần còn lại của sheet không bị đẩy đi xa. */
const HIEN_TRUOC = 8

type TrangThaiTai = { lan: string; kq: KetQuaTinCungCan | null } | { lan: string; loi: true }

function HangTin({ t, xemNoiDung }: { t: TinCungCan; xemNoiDung: boolean }) {
  // Vai không xem liên hệ nhận dữ liệu không có tên: gọi tin bằng việc nó làm được, không nói là người rao thiếu tên.
  const ten = t.sellerName ?? (xemNoiDung ? "Người đăng chưa có tên" : "Một tin rao")
  const gia = t.priceVnd === null ? "—" : fmtCompactFine(t.priceVnd)
  return (
    <TableRow data-state={t.dangXem ? "selected" : undefined} data-tin-cung-can={t.offerId}>
      {/* max-w-0 w-full: cột tên nhận phần còn lại và cắt chữ, cột giá và ngày không bị đẩy ra ngoài ở màn hẹp. */}
      <TableCell className="w-full max-w-0 whitespace-normal">
        {t.dangXem ? (
          <div className="flex flex-wrap items-center gap-2" aria-current="true">
            <span className="ps-2 text-xs font-medium wrap-anywhere" translate="no">{ten}</span>
            <Badge variant="outline">Đang xem</Badge>
          </div>
        ) : (
          <Button variant="link" size="xs" className="max-w-full justify-start" nativeButton={false}
            render={<Link prefetch={false} href={`/ops/deals/${encodeURIComponent(t.offerId)}`} aria-label={`Mở tin của ${ten}, giá ${gia}`} />}>
            <span className="truncate" translate="no">{ten}</span>
          </Button>
        )}
      </TableCell>
      <TableCell className="text-end text-sm font-medium tabular-nums">{gia}</TableCell>
      <TableCell className="text-muted-foreground text-end text-xs tabular-nums">{fmtVnDate(t.lastSeen)}</TableCell>
    </TableRow>
  )
}

/**
 * Mục «Tin cùng căn» của sheet (GT19): mỗi tin một hàng, để chọn gọi ai trong những người đang rao căn ấy. Đứng đầu tab «Chi tiết»,
 * ngay sau giá ở đầu sheet. Căn một tin thì không có mục.
 */
export function DealCungCan({ d, tai, xemNoiDung }: { d: DealHang; tai: TaiTinCungCan; xemNoiDung: boolean }) {
  const [thu, setThu] = useState(0)
  const [moHet, setMoHet] = useState(false)
  const [kq, setKq] = useState<TrangThaiTai | null>(null)
  const nhieuTin = (d.soTin ?? 1) > 1
  const lan = `${d.offerId}|${thu}`
  useEffect(() => {
    if (!nhieuTin) return
    let bo = false
    tai(d.offerId).then(
      (x) => { if (!bo) setKq({ lan, kq: x }) },
      () => { if (!bo) setKq({ lan, loi: true }) },
    )
    return () => { bo = true }
  }, [tai, d.offerId, nhieuTin, lan])
  if (!nhieuTin) return null
  const hienTai = kq && kq.lan === lan ? kq : null
  const doc = hienTai && "kq" in hienTai ? hienTai.kq : null
  // Căn vừa còn một tin sau khi danh sách được đọc: không còn gì để so.
  if (hienTai && "kq" in hienTai && !doc) return null
  const hien = doc ? (moHet ? doc.tin : doc.tin.filter((t, i) => i < HIEN_TRUOC || t.dangXem)) : []
  return (
    <>
      <section className="flex flex-col gap-3 p-4" data-cung-can={!hienTai ? "tai" : "loi" in hienTai ? "loi" : "co"}>
        <div className="flex flex-col gap-0.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold tracking-tight">Tin cùng căn</h3>
            <span className="text-muted-foreground text-xs tabular-nums">{chuSoTin(d)}</span>
          </div>
          {doc?.nguon === "nhom" && (
            <p className="text-muted-foreground text-xs">Máy gom theo mã, ảnh hoặc chữ bài giống nhau, chưa ai gọi xác minh.</p>
          )}
        </div>
        {!hienTai ? (
          <div className="flex flex-col gap-2" role="status" aria-busy="true" aria-label="Đang tải các tin cùng căn">
            {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-8 w-full" />)}
          </div>
        ) : !doc ? (
          <Alert variant="destructive">
            <CircleAlertIcon aria-hidden="true" />
            <AlertTitle>Chưa tải được các tin cùng căn</AlertTitle>
            <AlertDescription>Thử lại sau giây lát; phần còn lại của tin vẫn xem được.</AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm" onClick={() => setThu((x) => x + 1)}>
                <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
                Thử lại
              </Button>
            </AlertAction>
          </Alert>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Người rao</TableHead>
                  <TableHead className="text-end">Giá</TableHead>
                  <TableHead className="text-end">Thấy lần cuối</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>{hien.map((t) => <HangTin key={t.offerId} t={t} xemNoiDung={xemNoiDung} />)}</TableBody>
            </Table>
            {hien.length < doc.tin.length && (
              <Button variant="outline" size="sm" className="self-start" onClick={() => setMoHet(true)}>Xem cả {fmtInt(doc.tin.length)} tin</Button>
            )}
          </>
        )}
      </section>
      <Separator />
    </>
  )
}
