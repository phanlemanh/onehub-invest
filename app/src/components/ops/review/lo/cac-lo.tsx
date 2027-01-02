"use client"

import { useEffect, useMemo, useState } from "react"
import { LayersIcon, TriangleAlertIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { fmtInt, fmtVnDateTime } from "@/lib/format"
import { SAMPLE_SIZE } from "@/lib/ops/review-batch-rules"
import type { danhSachLo, LoMo } from "@/lib/ops/review-batches"

import { goiLo, gomNgoai, loiChu, LoiLo, TEN_O, type DongNgoai } from "./lo-api"
import { LoDaQuyetDs } from "./lo-da-quyet"
import { Luoi, type Cot } from "./luoi"

export type DanhSachLo = Awaited<ReturnType<typeof danhSachLo>>
const COT_NGOAI: Cot<DongNgoai>[] = [
  { id: "ly", header: "Không vào lô vì", size: 150, meta: { autoSize: true }, cell: ({ row: { original: d } }) => (
    <div className="flex flex-col gap-0.5 whitespace-normal"><span>{d.label}</span>{d.o && <span className="text-muted-foreground text-xs">{d.o}</span>}</div>) },
  { id: "so", header: () => <span className="whitespace-nowrap">Đề xuất</span>, size: 76, cell: ({ row }) => <span className="tabular-nums">{fmtInt(row.original.count)}</span> },
  { id: "di", header: "Đi đâu", size: 110, cell: ({ row }) => <span className="text-muted-foreground whitespace-normal">{row.original.di}</span> },
]
const moTa = (l: LoMo) =>
  l.batch?.verdict === "pass" ? "Đã đạt, chờ chấp thuận"
    : l.batch?.verdict === "again" ? "Bắt thiếu thẻ cài lỗi, cần soát lại"
      : l.batch ? `Đang soát, xong ${fmtInt(l.batch.reviewedPages)}/${fmtInt(l.batch.pages)} trang`
        : l.count <= SAMPLE_SIZE ? `Soát cả ${fmtInt(l.count)} dòng` : `Soát ${SAMPLE_SIZE} dòng, sai từ 3 dòng thì trả lô`

/** Các lô mở được, lô đã quyết, phần ngoài lô kèm lý do. */
export function CacLo({ onMo, onTungThe, onSo, onDoi }: { onMo: (batchId: string) => void; onTungThe: () => void; onSo: (tong: number, trongLo: number) => void; onDoi: (chu: string) => void }) {
  const [ds, setDs] = useState<DanhSachLo | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [lan, setLan] = useState(0)
  const [dangMo, setDangMo] = useState<string | null>(null)
  const [loiMo, setLoiMo] = useState<{ chu: string; het: boolean } | null>(null)
  useEffect(() => {
    const huy = new AbortController()
    goiLo<DanhSachLo>([], { signal: huy.signal }).then((d) => { setDs(d); setLoi(null); onSo(d.total, d.open.reduce((n, o) => n + o.count, 0)) }, (e) => !huy.signal.aborted && setLoi(loiChu(e)))
    return () => huy.abort()
  }, [lan, onSo])
  const taiLai = () => { setLoi(null); setLan((n) => n + 1) }
  const mo = async (l: LoMo) => {
    if (l.batch) return onMo(l.batch.batchId)
    setDangMo(l.promptVersion + l.field); setLoiMo(null)
    try {
      onMo((await goiLo<{ batchId: string }>([], { method: "POST", than: { field: l.field, promptVersion: l.promptVersion } })).batchId)
    } catch (e) {
      setLoiMo({ chu: loiChu(e), het: e instanceof LoiLo && e.reason === "khong-nguon" })
      setDangMo(null)
    }
  }
  const nhieuBan = useMemo(() => new Set((ds?.open ?? []).filter((a, i, x) => x.some((b, j) => j !== i && b.field === a.field)).map((x) => x.field)), [ds])
  const ngoai = useMemo(() => gomNgoai(ds?.outside ?? []), [ds])
  if (!ds) {
    return loi ? (
      <Alert variant="destructive" data-lo-loi>
        <TriangleAlertIcon aria-hidden />
        <AlertTitle className="line-clamp-none">Không tải được các lô</AlertTitle>
        <AlertDescription className="flex flex-col items-start gap-2"><span>{loi}</span><Button size="sm" variant="outline" onClick={taiLai}>Thử lại</Button></AlertDescription>
      </Alert>
    ) : (
      <div className="flex flex-col gap-3" role="status" aria-label="Đang tải các lô" data-lo-cho>
        <Skeleton className="h-4 w-2/3" />
        {[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-3"><Skeleton className="h-9 flex-1" /><Skeleton className="h-7 w-16" /></div>)}
      </div>
    )
  }
  const cot: Cot<LoMo>[] = [
    { id: "ten", header: "Lô", size: 150, meta: { autoSize: true }, cell: ({ row: { original: l } }) => (
      <div className="flex flex-col gap-0.5 whitespace-normal">
        <span className="font-medium">{TEN_O[l.field]}</span>
        <span className="text-muted-foreground text-xs tabular-nums">{[moTa(l), l.closed, nhieuBan.has(l.field) ? `bản đọc ${l.promptVersion}` : null].filter(Boolean).join(" · ")}</span>
      </div>) },
    { id: "so", header: () => <span className="whitespace-nowrap">Đề xuất</span>, size: 76, cell: ({ row }) => <span className="tabular-nums">{fmtInt(row.original.count)}</span> },
    { id: "nut", header: "", size: 100, cell: ({ row: { original: l, index } }) => (
      <Button size="sm" variant={index === 0 ? "default" : "outline"} disabled={dangMo !== null} onClick={() => void mo(l)} data-lo-mo={l.field}>
        {dangMo === l.promptVersion + l.field ? "Đang mở…" : l.batch?.verdict ? "Mở lô" : l.batch ? "Soát tiếp" : "Soát lô"}
      </Button>) },
  ]
  return (
    <div className="flex flex-col gap-6" data-lo-ds>
      <p className="text-muted-foreground text-sm">Mỗi lô gồm các đề xuất mà hai lần đọc độc lập cùng ra một giá trị, trên tin đang trống ô ấy.</p>
      {loiMo && (
        <Alert variant="warning" role="alert" data-lo-loi-mo>
          <TriangleAlertIcon aria-hidden />
          <AlertTitle className="line-clamp-none">Không mở được lô</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-2">
            <span>{loiMo.chu}</span>
            <Button size="sm" variant="outline" onClick={loiMo.het ? onTungThe : () => { setLoiMo(null); taiLai() }}>{loiMo.het ? "Duyệt từng thẻ" : "Tải lại"}</Button>
          </AlertDescription>
        </Alert>
      )}
      {ds.open.length > 0 ? <Luoi cot={cot} dong={ds.open} khoa={(l) => `${l.field}:${l.promptVersion}`} trong="Không còn lô nào chờ soát" /> : (
        <Empty className="border" data-lo-trong>
          <EmptyHeader>
            <EmptyMedia variant="icon"><LayersIcon aria-hidden /></EmptyMedia>
            <EmptyTitle>Không còn lô nào chờ soát</EmptyTitle>
            <EmptyDescription>Lô mới có sau lượt đọc hai lần kế tiếp.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent><Button size="sm" variant="outline" onClick={onTungThe}>Duyệt từng thẻ</Button></EmptyContent>
        </Empty>
      )}
      <LoDaQuyetDs ds={ds.decided} onDoi={(chu) => { onDoi(chu); taiLai() }} />
      <section className="flex flex-col gap-2" aria-label="Ngoài lô">
        <h3 className="text-sm font-medium">Ngoài lô</h3>
        <Luoi cot={COT_NGOAI} dong={ngoai} khoa={(d) => d.khoa} trong="Không có đề xuất ngoài lô" />
      </section>
      <p className="text-muted-foreground text-xs tabular-nums">Lượt đọc hai lần gần nhất: {ds.lastReadAt ? fmtVnDateTime(ds.lastReadAt) : "chưa có"}</p>
    </div>
  )
}
