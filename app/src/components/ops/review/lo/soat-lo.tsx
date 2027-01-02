"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeftIcon, LockIcon, TriangleAlertIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Skeleton } from "@/components/ui/skeleton"
import { fmtInt } from "@/lib/format"
import type { DongSoat } from "@/lib/ops/review-batches"

import { BaiGocSheet } from "./bai-goc-sheet"
import { KetQuaSoat } from "./ket-qua-soat"
import { giaTriChu, TEN_O, tenGiuaCau } from "./lo-api"
import { Luoi, type Cot } from "./luoi"
import { usePhimLo } from "./use-phim-lo"
import { useSoatLo } from "./use-soat-lo"

const KQ = { wrong: ["destructive-light", "Sai"], caught: ["success-light", "Bắt được"], missed: ["warning-light", "Sót"] } as const
type DongMan = DongSoat & { kq?: keyof typeof KQ }
const LAM_LOI = { tai: "Không tải được lô", luu: "Chưa lưu được trang này", chot: "Chưa chốt được", lai: "Chưa mở được vòng soát lại", duyet: "Chưa chấp thuận được" } as const

/** Màn soát một lô: từng trang dòng, chốt, kết quả, chấp thuận. */
export function SoatLo({ id, onVe, onDuyet }: { id: string; onVe: () => void; onDuyet: (chu: string) => void }) {
  const s = useSoatLo(id), { lo, dau, trang, conTrang, dang, loi, danh } = s
  const [hoi, setHoi] = useState(false)
  const [bai, setBai] = useState<number | null>(null)
  const dauRef = useRef<HTMLDivElement>(null)
  // Sang trang khác thì về đầu bảng; lần vẽ đầu thì để yên chỗ người đang đứng.
  const trangTruoc = useRef<number | null>(null)
  useEffect(() => {
    if (trangTruoc.current !== null && trangTruoc.current !== trang) dauRef.current?.scrollIntoView({ block: "start" })
    trangTruoc.current = lo ? trang : null
  }, [trang, lo])
  const mo = lo !== null && !lo.result
  const canLuu = conTrang.includes(trang), ke = conTrang.find((p) => p > trang) ?? conTrang[0]
  const tien = () => (!mo || dang ? undefined : canLuu ? void s.xongTrang() : ke ? s.setTrang(ke) : undefined)
  usePhimLo(mo && bai === null, { danh, xongTrang: tien, khoaTrang: trang })
  const field = lo?.field
  // Cột giữ nguyên suốt một lô, dấu đi theo dữ liệu dòng: đổi hàm vẽ ô thì lưới dựng lại ô và mất chỗ đang đứng.
  const cot = useMemo<Cot<DongMan>[]>(() => [
    { id: "dx", header: () => <span className="whitespace-nowrap">Đề xuất</span>, size: 104, cell: ({ row }) => <Badge variant="primary-outline" className="tabular-nums">{giaTriChu(field!, row.original.value)}</Badge> },
    { id: "trich", header: "Bài viết", size: 170, meta: { autoSize: true }, cell: ({ row: { original: d } }) => (
      <div className="focus-visible:ring-ring/50 flex min-w-0 flex-col items-start gap-0.5 whitespace-normal outline-none focus-visible:ring-3" tabIndex={-1} data-lo-dong={d.n}>
        <span className="break-words" translate="no">{d.before}<mark className="bg-warning/20 text-foreground font-medium">{d.quote}</mark>{d.after}</span>
        <span className="text-muted-foreground text-xs">{d.basis} <Button variant="link" size="xs" onClick={() => setBai(d.n)}>Mở bài gốc</Button></span>
      </div>) },
    { id: "sai", header: "", size: 84, cell: ({ row: { original: d } }) => d.kq ? <Badge variant={KQ[d.kq][0]}>{KQ[d.kq][1]}</Badge> : (
      <Button size="xs" variant={d.flagged ? "destructive" : "outline"} aria-pressed={d.flagged} aria-label={`Đánh sai dòng ${d.n}`} onClick={() => danh(d.n)} data-lo-sai={d.n}>{d.flagged ? "Bỏ đánh" : "Sai"}</Button>) },
  ], [field, danh])
  const dong = useMemo<DongMan[]>(() => {
    if (!lo) return []
    if (!lo.result) return lo.rows.filter((r) => r.page === trang).map((r) => ({ ...r, flagged: dau.has(r.n) }))
    const kq = new Map((lo.result.rows ?? []).map((r) => [r.n, r.kind]))
    return lo.rows.filter((r) => kq.has(r.n)).map((r) => ({ ...r, kq: kq.get(r.n) }))
  }, [lo, trang, dau])

  const nutVe = <Button size="sm" variant="ghost" onClick={onVe}><ArrowLeftIcon data-icon="inline-start" aria-hidden />Các lô</Button>
  const baoLoi = loi && (
    <Alert variant="destructive" role="alert" data-lo-loi={loi.viec}>
      <TriangleAlertIcon aria-hidden />
      <AlertTitle className="line-clamp-none">{LAM_LOI[loi.viec]}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-2">
        <span>{loi.chu}{loi.viec === "luu" && !loi.taiLai && " Các dấu đã đánh vẫn còn trên màn."}</span>
        <Button size="sm" variant="outline" disabled={dang !== null} onClick={() => (loi.taiLai ? void s.tai() : loi.viec === "luu" ? void s.xongTrang() : loi.viec === "chot" ? void s.chot() : loi.viec === "lai" ? void s.soatLai() : setHoi(true))}>{loi.taiLai ? "Tải lại" : "Thử lại"}</Button>
      </AlertDescription>
    </Alert>
  )
  if (!lo) {
    return (
      <div className="flex flex-col items-start gap-3" data-lo-man>
        {nutVe}
        {baoLoi ?? <div className="flex w-full flex-col gap-3" role="status" aria-label="Đang tải lô" data-lo-cho><Skeleton className="h-16 w-full" />{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>}
      </div>
    )
  }
  const k = lo.result, ghi = k?.toWrite, tong = ghi ? ghi.reviewed + ghi.unseen : 0, rong = tong === 0, daSoat = lo.rows.filter((r) => lo.reviewedPages.includes(r.page)).length
  // Lô đạt mà dòng nào cũng bị đánh sai vẫn phải quyết được: còn để đó thì nó chặn mọi lô sau của ô ấy.
  const duyet = async () => {
    const r = await s.duyet()
    setHoi(false)
    if (r) onDuyet(rong ? "Đã đóng lô, không ghi giá trị nào" : `Đã ghi ${fmtInt(r.written_fact + r.written_observed)} giá trị`)
  }
  return (
    <div className="flex flex-col gap-3" ref={dauRef} data-lo-man data-lo-soat={lo.batchId}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">{nutVe}<span className="text-sm font-medium tabular-nums">{TEN_O[lo.field]} · {fmtInt(lo.total)} đề xuất</span></div>
        <span className="text-muted-foreground text-xs tabular-nums">{k ? (k.rows ? "Dòng đánh sai và thẻ cài lỗi" : "") : `${lo.round === 2 ? "Vòng hai · " : ""}Trang ${trang}/${lo.pages}`}</span>
      </div>
      <KetQuaSoat lo={lo} />
      {baoLoi}
      {(!k || k.rows) && <Luoi cot={cot} dong={dong} khoa={(d) => String(d.n)} trong="Không dòng nào bị đánh sai" />}
      <div className="bg-background sticky bottom-0 flex flex-wrap items-center justify-between gap-2 border-t py-3">
        <span className="text-sm tabular-nums" aria-live="polite" data-lo-dem>Đã soát {fmtInt(daSoat)}/{fmtInt(lo.size)} · đánh sai {fmtInt(dau.size)}</span>
        <div className="flex flex-wrap items-center gap-2">
          {mo && <span className="text-muted-foreground hidden items-center gap-1 text-xs sm:inline-flex" data-lo-phim><Kbd>J</Kbd><Kbd>K</Kbd> đổi dòng · <Kbd>S</Kbd> đánh sai · <Kbd>↵</Kbd> xong trang</span>}
          {mo && lo.pages > 1 && <Button size="sm" variant="outline" disabled={trang === 1 || dang !== null} onClick={() => s.setTrang(trang - 1)}>Trang trước</Button>}
          {mo && conTrang.length > 0 && <Button size="sm" disabled={dang !== null} onClick={tien} data-lo-xong-trang>{dang === "luu" ? "Đang lưu…" : canLuu ? "Soát xong trang này" : "Trang sau"}</Button>}
          {mo && conTrang.length === 0 && <Button size="sm" disabled={dang !== null} onClick={() => void s.chot()} data-lo-chot><LockIcon data-icon="inline-start" aria-hidden />{dang === "chot" ? "Đang chốt…" : "Chốt soát"}</Button>}
          {k?.verdict === "returned" && <Button size="sm" onClick={onVe}>Về các lô</Button>}
          {k?.verdict === "again" && <Button size="sm" disabled={dang !== null} onClick={() => void s.soatLai()} data-lo-soat-lai>{dang === "lai" ? "Đang mở…" : "Soát lại"}</Button>}
          {k?.verdict === "pass" && lo.status === "pending" && <Button size="sm" disabled={dang !== null} onClick={() => setHoi(true)} data-lo-chap-thuan>{rong ? "Đóng lô" : `Chấp thuận ${fmtInt(tong)} đề xuất`}</Button>}
        </div>
      </div>
      <AlertDialog open={hoi} onOpenChange={(o) => dang !== "duyet" && setHoi(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{rong ? "Đóng lô mà không ghi tin nào?" : `Ghi ${tenGiuaCau(lo.field)} cho ${fmtInt(tong)} tin?`}</AlertDialogTitle>
            <AlertDialogDescription>
              {rong ? "Dòng nào vừa soát cũng bị đánh sai. Các đề xuất của lô về duyệt từng thẻ." : <>{fmtInt(ghi?.reviewed ?? 0)} dòng đã soát ghi là người xác nhận. {(ghi?.unseen ?? 0) > 0 && `${fmtInt(ghi!.unseen)} dòng ngoài mẫu ghi là máy đọc, duyệt theo lô. `}Dòng nào vừa đổi thì máy bỏ qua và kê lại. Rút được cả lô bất cứ lúc nào.</>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={dang === "duyet"}>Để sau</AlertDialogCancel>
            <Button disabled={dang === "duyet"} onClick={() => void duyet()} data-lo-ghi>{dang === "duyet" ? (rong ? "Đang đóng…" : "Đang ghi…") : rong ? "Đóng lô" : "Chấp thuận"}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <BaiGocSheet lo={lo.batchId} n={bai} onDong={() => setBai(null)} />
    </div>
  )
}
