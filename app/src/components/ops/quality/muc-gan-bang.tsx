"use client"

import { Badge } from "@/components/reui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { type CanhBaoMucGan, demOTut, MUC_GAN, NHAN_MUC_GAN, type OMucGan } from "@/lib/do-hang-ngay"
import { fmtInt, fmtPct } from "@/lib/format"
import { shortAreaName } from "@/lib/market-names"

/** Bảng vùng × tám ô của khung «Mức gắn»: chỉ đọc, phần trăm theo mức sâu nhất (reuse-plan: reui/frame + ui/table). */

export const tenVung = (v: string, areaNames: Record<string, string>) =>
  v === "*" ? "Mọi vùng" : v === "chua-ro" ? "Chưa rõ vùng" : areaNames[v] ? shortAreaName(areaNames[v]) : v

/** Phần trăm một ô theo mức sâu nhất: mẫu số là số tin của dòng. */
export const tyLeO = (c: OMucGan, i: number): number | null => (c.tong ? c.n[i] / c.tong : null)

function Dong({ c, ten, canhBao, dam }: { c: OMucGan; ten: string; canhBao: number; dam?: boolean }) {
  return (
    <TableRow data-muc-gan-dong={c.vung} className={dam ? "font-medium" : undefined}>
      <TableCell>
        <span className="flex items-center gap-2">
          {ten}
          {canhBao ? <Badge variant="warning-light" data-muc-gan-badge="">{fmtInt(canhBao)} ô tụt</Badge> : null}
        </span>
      </TableCell>
      <TableCell className="text-right tabular-nums">{fmtInt(c.tong)}</TableCell>
      {MUC_GAN.map((m, i) => (
        <TableCell key={m} className="text-right tabular-nums" data-muc={m}>
          {c.n[i] ? (
            <span className="flex flex-col items-end">
              <span>{fmtPct(tyLeO(c, i))}</span>
              <span className="text-muted-foreground text-xs">{fmtInt(c.n[i])}</span>
            </span>
          ) : <span className="text-muted-foreground">—</span>}
        </TableCell>
      ))}
    </TableRow>
  )
}

export function BangMucGan({ ca, vung, canhBao, areaNames }: {
  ca: OMucGan | null
  vung: OMucGan[]
  canhBao: CanhBaoMucGan[]
  areaNames: Record<string, string>
}) {
  const demCanhBao = (v: string) => demOTut(canhBao.filter((c) => c.vung === v))
  return (
    <div className="w-full overflow-x-auto" data-muc-gan-cuon="">
      <Table data-bang="muc-gan">
        <TableHeader>
          <TableRow>
            <TableHead>Vùng</TableHead>
            <TableHead className="text-right">Tin</TableHead>
            {MUC_GAN.map((m) => <TableHead key={m} className="text-right">{NHAN_MUC_GAN[m]}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {ca ? <Dong c={ca} ten="Mọi vùng" canhBao={demOTut(canhBao)} dam /> : null}
          {vung.map((c) => <Dong key={c.vung} c={c} ten={tenVung(c.vung, areaNames)} canhBao={demCanhBao(c.vung)} />)}
        </TableBody>
      </Table>
    </div>
  )
}
