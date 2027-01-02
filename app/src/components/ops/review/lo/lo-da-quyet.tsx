"use client"

import { useState } from "react"
import { CheckIcon, RotateCcwIcon, TriangleAlertIcon, Undo2Icon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Button } from "@/components/ui/button"
import { fmtInt, fmtVnDateTime } from "@/lib/format"
import type { LoDaQuyet } from "@/lib/ops/review-batches"

import { tenGiuaCau } from "./lo-api"
import { RutLoDialog } from "./rut-lo-dialog"

const HIEN = 3
const ke = (ds: { label: string; count: number }[]) => ds.map((x) => `${x.label.toLowerCase()} ${fmtInt(x.count)}`).join(", ")
const tong = (ds: { count: number }[]) => ds.reduce((n, x) => n + x.count, 0)
const maChu = (l: LoDaQuyet) => l.batchId.toUpperCase()

function tieuDe(l: LoDaQuyet) {
  const o = tenGiuaCau(l.field)
  if (l.status === "approved") return `Lô ${maChu(l)}: ghi ${fmtInt(l.written)} giá trị ${o}`
  return l.status === "returned" ? `Lô ${maChu(l)} bị trả: không ghi ${o} nào` : `Đã rút lô ${maChu(l)}`
}

/** Lô đã quyết, mới nhất trước: đã ghi, bị trả, đã rút. Mỗi lô kê đủ số ghi, số bỏ kèm lý do, người và giờ. */
export function LoDaQuyetDs({ ds, onDoi }: { ds: LoDaQuyet[]; onDoi: (chu: string) => void }) {
  const [het, setHet] = useState(false)
  const [rut, setRut] = useState<LoDaQuyet | null>(null)
  if (ds.length === 0) return null
  return (
    <section className="flex flex-col gap-2" aria-label="Lô đã quyết" data-lo-da-quyet>
      <h3 className="text-sm font-medium">Lô đã quyết</h3>
      {(het ? ds : ds.slice(0, HIEN)).map((l) => (
        <Alert key={l.batchId} variant={l.status === "approved" ? "success" : l.status === "returned" ? "warning" : "default"} data-lo-quyet={l.status}>
          {l.status === "approved" ? <CheckIcon aria-hidden /> : l.status === "returned" ? <TriangleAlertIcon aria-hidden /> : <Undo2Icon aria-hidden />}
          <AlertTitle className="line-clamp-none">{tieuDe(l)}</AlertTitle>
          <AlertDescription className="flex flex-col items-start gap-2">
            <span className="tabular-nums">
              {[l.by, fmtVnDateTime(l.at), `soát ${fmtInt(l.sample)} dòng, ${fmtInt(l.wrong ?? 0)} dòng sai`, `bắt ${fmtInt(l.caught ?? 0)}/${fmtInt(l.seeded)} thẻ cài lỗi`].filter(Boolean).join(" · ")}
            </span>
            {l.status !== "returned" && l.left + tong(l.skipped) > 0 && (
              <span className="tabular-nums">
                {[l.left > 0 ? `${fmtInt(l.left)} dòng về duyệt từng thẻ` : null, l.skipped.length > 0 ? `bỏ qua ${fmtInt(tong(l.skipped))}: ${ke(l.skipped)}` : null].filter(Boolean).join(" · ")}
              </span>
            )}
            {l.status === "withdrawn" && (
              <span className="tabular-nums">{l.kept.length > 0 ? `Giữ nguyên ${fmtInt(tong(l.kept))} dòng: ${ke(l.kept)}. Các dòng khác trở lại như trước.` : "Giá trị trên tin trở lại như trước, các thẻ về Hàng duyệt."}</span>
            )}
            {l.status === "approved" && (
              <Button size="sm" variant="outline" onClick={() => setRut(l)}><RotateCcwIcon data-icon="inline-start" aria-hidden />Rút cả lô</Button>
            )}
          </AlertDescription>
        </Alert>
      ))}
      {!het && ds.length > HIEN && <Button className="self-start" size="sm" variant="ghost" onClick={() => setHet(true)}>Xem {fmtInt(ds.length - HIEN)} lô cũ hơn</Button>}
      <RutLoDialog lo={rut?.batchId ?? null} ten={rut ? maChu(rut) : ""} onDong={() => setRut(null)}
        onXong={(kq) => { setRut(null); onDoi(`Đã rút lô, trả lại ${fmtInt(kq.restored)} dòng`) }} />
    </section>
  )
}
