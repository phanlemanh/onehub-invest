"use client"

import Link from "next/link"

import { Badge } from "@/components/reui/badge"
import { FramePanel } from "@/components/reui/frame"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { nhanO as nhanODo1 } from "@/lib/do-hang-ngay"
import { fmtInt, fmtPct } from "@/lib/format"
import { HREF_SOAT, type LatNhom, MUC_GAN, type MotCanNha, NGUON_TRE, type TiLe } from "@/lib/ops/quality-mot-can-nha"

/**
 * Bảng số của khối «Một Căn Nhà» (DO2): bảng chỉ đọc trong FramePanel của khối (không lồng Frame). `dotBien` chỉ dùng trong test
 * (thước chiều đỏ E10): `chua-soat-hien-0` hiện 0 % cho mức chưa soát.
 */
export type DotBienMotCanNha = "chua-soat-hien-0"
type ChieuLat = "thi_truong" | "phuong" | "du_an" | "toa"

/** Nhãn ô lát: «Chưa gắn» cho ô không vị trí, còn lại theo DO1 (khu vực theo tên, «Khác»). */
export const nhanO = (k: string, areaNames: Record<string, string> = {}) => (k === "chua-gan" ? "Chưa gắn" : nhanODo1(k, areaNames))

function OTiLe({ t, dotBien, soat = false }: { t: TiLe | undefined; dotBien?: DotBienMotCanNha; soat?: boolean }) {
  if (!t) {
    if (dotBien === "chua-soat-hien-0") return <span className="tabular-nums">{fmtPct(0)}</span>
    return (
      <span className="flex flex-wrap items-center gap-1" data-chua-soat="">
        <Badge variant="secondary">chưa soát</Badge>
        {soat ? <Link href={HREF_SOAT} className="text-primary text-xs underline-offset-4 hover:underline">Soát mẫu</Link> : null}
      </span>
    )
  }
  return (
    <span className="flex flex-col gap-0.5 tabular-nums">
      <span>{fmtPct(t.ti_le)} <span className="text-muted-foreground text-xs">({fmtInt(t.k)}/{fmtInt(t.n)})</span></span>
      <span className="text-muted-foreground text-xs">Wilson {fmtPct(t.thap)}–{fmtPct(t.cao)}</span>
    </span>
  )
}

function OChenh({ chenh, coYNghia }: { chenh: number | null; coYNghia: boolean }) {
  if (chenh === null) return <span className="text-muted-foreground">—</span>
  const chu = `${chenh > 0 ? "+" : ""}${fmtPct(chenh)}`
  return coYNghia ? <Badge variant="info-light">{chu} · có ý nghĩa</Badge> : <span className="text-muted-foreground tabular-nums">{chu}</span>
}

type Hang = { id: string; nhom: string; ten: string; nay: TiLe | undefined; truoc: TiLe | undefined; chenh: number | null; coYNghia: boolean; ghi: string; soat?: boolean }

function hangSo(m: MotCanNha): Hang[] {
  const ra: Hang[] = MUC_GAN.map(({ value, label }) => {
    const g = m.ganDung[value]
    return { id: `gan-${value}`, nhom: "Gắn đúng theo mức", ten: label, nay: g?.nay ?? undefined, truoc: g?.truoc ?? undefined,
      chenh: g?.chenh ?? null, coYNghia: !!g?.co_y_nghia, ghi: "", soat: true }
  })
  const t = m.tach
  ra.push({ id: "tach", nhom: "Tách nhầm", ten: "Cặp nghi tách là cùng căn", nay: t?.nay ?? undefined, truoc: t?.truoc ?? undefined,
    chenh: t?.chenh ?? null, coYNghia: !!t?.co_y_nghia,
    ghi: t ? `${fmtInt(t.cap_nghi_tach)} cặp nghi · cùng người ${fmtInt(t.cung_nguoi)} · khác ${fmtInt(t.khac_nguoi)} · chưa rõ ${fmtInt(t.chua_ro_nguoi)}` : "" })
  const g = m.gop
  const gt4 = g?.gt4 && g.gt4.ti_le !== null ? ` · GT4 ${fmtPct(g.gt4.ti_le)} (${fmtInt(g.gt4.k)}/${fmtInt(g.gt4.n)})` : g ? " · GT4 chưa có" : ""
  ra.push({ id: "gop", nhom: "Gộp nhầm", ten: "Cặp cùng căn là khác căn", nay: g?.nay ?? undefined, truoc: g?.truoc ?? undefined,
    chenh: g?.chenh ?? null, coYNghia: !!g?.co_y_nghia,
    ghi: g ? `${fmtInt(g.can_nhieu_tin)} căn nhiều tin · ${fmtInt(g.cap_cung_can)} cặp${gt4}` : "" })
  return ra
}

export function BangSo({ m, dotBien }: { m: MotCanNha; dotBien?: DotBienMotCanNha }) {
  return (
    <FramePanel className="flex flex-col gap-2" data-bang="do2-so">
      <p className="text-sm font-medium">Tuần này so tuần trước</p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Số đo</TableHead>
            <TableHead>Tuần này</TableHead>
            <TableHead>Tuần trước</TableHead>
            <TableHead>Chênh</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {hangSo(m).map((h) => (
            <TableRow key={h.id} data-hang={h.id}>
              <TableCell>
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm">{h.nhom} · {h.ten}</span>
                  {h.ghi ? <span className="text-muted-foreground text-xs">{h.ghi}</span> : null}
                </span>
              </TableCell>
              <TableCell><OTiLe t={h.nay} dotBien={dotBien} soat={h.soat} /></TableCell>
              <TableCell><OTiLe t={h.truoc} /></TableCell>
              <TableCell><OChenh chenh={h.chenh} coYNghia={h.coYNghia} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </FramePanel>
  )
}

const ngayChu = (v: number | null) => (v === null ? "—" : `${new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(v)} ngày`)

export function BangTre({ m }: { m: MotCanNha }) {
  return (
    <FramePanel className="flex flex-col gap-2" data-bang="do2-tre">
      <p className="text-sm font-medium">Độ trễ ngừng rao</p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nguồn</TableHead>
            <TableHead>Rời chào tuần này</TableHead>
            <TableHead>Trễ p50 · p90</TableHead>
            <TableHead>Tồn đọng</TableHead>
            <TableHead>Tuổi p50 · p90</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {NGUON_TRE.map((src) => {
            const t = m.tre[src]
            return (
              <TableRow key={src} data-nguon={src}>
                <TableCell>{src}</TableCell>
                <TableCell className="tabular-nums">{fmtInt(t?.roi_chao.n ?? null)}</TableCell>
                <TableCell className="tabular-nums">{t ? `${ngayChu(t.roi_chao.p50)} · ${ngayChu(t.roi_chao.p90)}` : "—"}</TableCell>
                <TableCell className="tabular-nums">{fmtInt(t?.ton_dong.n ?? null)}</TableCell>
                <TableCell className="tabular-nums">{t ? `${ngayChu(t.ton_dong.p50)} · ${ngayChu(t.ton_dong.p90)}` : "—"}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </FramePanel>
  )
}

type Cot = { id: string; ten: string; lat: LatNhom | undefined }

/** Bảng lát: mỗi ô một hàng, mỗi nhóm số một cột (số trong ô). Ô chua-gan luôn có hàng. */
export function BangLat({ cot, chieu, nhan, areaNames, bang }: { cot: Cot[]; chieu: ChieuLat | "truc"; nhan: string; areaNames: Record<string, string>; bang: string }) {
  const khoa = [...new Set(cot.flatMap((c) => Object.keys(c.lat?.[chieu]?.o ?? {})))]
    .sort((a, b) => Number(a === "chua-gan") - Number(b === "chua-gan") || Number(a === "khac") - Number(b === "khac") || a.localeCompare(b))
  if (!khoa.length) return null
  return (
    <FramePanel className="flex flex-col gap-2" data-bang={bang}>
      <p className="text-sm font-medium">Theo {nhan.toLowerCase()}</p>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{nhan}</TableHead>
            {cot.map((c) => <TableHead key={c.id}>{c.ten}</TableHead>)}
          </TableRow>
        </TableHeader>
        <TableBody>
          {khoa.map((k) => (
            <TableRow key={k} data-o={k}>
              <TableCell className="break-all">{nhanO(k, areaNames)}</TableCell>
              {cot.map((c) => <TableCell key={c.id} className="tabular-nums">{fmtInt(c.lat?.[chieu]?.o[k] ?? null)}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </FramePanel>
  )
}

/** Cột của bảng lát: mẫu soát và số đúng (gộp ba mức), cặp nghi tách, cặp cùng căn, rời chào và tồn đọng (gộp ba nguồn). */
export function cotLat(m: MotCanNha): Cot[] {
  const gop = (ds: (LatNhom | undefined)[]): LatNhom => {
    const ra: LatNhom = {}
    for (const l of ds) for (const [c, v] of Object.entries(l ?? {}) as [keyof LatNhom, NonNullable<LatNhom[keyof LatNhom]>][]) {
      const o = { ...(ra[c]?.o ?? {}) }
      for (const [k, n] of Object.entries(v.o)) o[k] = (o[k] ?? 0) + n
      ra[c] = { o, tong: (ra[c]?.tong ?? 0) + v.tong }
    }
    return ra
  }
  const g = Object.values(m.ganDung), t = Object.values(m.tre)
  return [
    { id: "mau", ten: "Mẫu soát", lat: gop(g.map((x) => x?.lat)) },
    { id: "dung", ten: "Gắn đúng", lat: gop(g.map((x) => x?.lat_dung)) },
    { id: "tach", ten: "Cặp nghi tách", lat: m.tach?.lat },
    { id: "gop", ten: "Cặp cùng căn", lat: m.gop?.lat },
    { id: "roi", ten: "Rời chào", lat: gop(t.map((x) => x?.roi_chao.lat)) },
    { id: "ton", ten: "Tồn đọng", lat: gop(t.map((x) => x?.ton_dong.lat)) },
  ]
}
