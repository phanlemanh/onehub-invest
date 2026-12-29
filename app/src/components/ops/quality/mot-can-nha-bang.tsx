"use client"

import type { ReactNode } from "react"
import Link from "next/link"

import { Badge } from "@/components/reui/badge"
import { FramePanel } from "@/components/reui/frame"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { nhanO as nhanODo1 } from "@/lib/do-hang-ngay"
import { fmtInt, fmtPct } from "@/lib/format"
import { cn } from "@/lib/utils"
import {
  chuLech, HREF_DUYET, HREF_SOAT, type LatNhom, lechCua, MUC_GAN, type MotCanNha, NGUON_TRE, type PhanLech, type TiLe,
} from "@/lib/ops/quality-mot-can-nha"

/**
 * Bảng số của khối «Một Căn Nhà» (DO2): bảng chỉ đọc trong FramePanel của khối (không lồng Frame). `dotBien` chỉ dùng trong test
 * (thước chiều đỏ E10): `chua-soat-hien-0` hiện 0 % cho mức chưa soát.
 */
export type DotBienMotCanNha = "chua-soat-hien-0"
type ChieuLat = "thi_truong" | "phuong" | "du_an" | "toa"

/** Nhãn ô lát: «Chưa gắn» cho ô không vị trí, còn lại theo DO1 (khu vực theo tên, «Khác»). */
export const nhanO = (k: string, areaNames: Record<string, string> = {}) => (k === "chua-gan" ? "Chưa gắn" : nhanODo1(k, areaNames))

/** Nhãn của số tự soát lệch (DO4): chỉ thêm vào ô, không thay số. Không phần nào lệch thì không vẽ gì. `dauCot`: chữ xuống dòng. */
function NhanLech({ lech, dauCot = false }: { lech: PhanLech[]; dauCot?: boolean }) {
  if (!lech.length) return null
  return (
    <span className="flex flex-col items-start gap-0.5" data-lech="">
      <Badge variant="warning-light">Lệch tự soát</Badge>
      {chuLech(lech).map((chu) => <span key={chu} className={cn("text-muted-foreground text-xs", dauCot && "w-48 whitespace-normal")}>{chu}</span>)}
    </span>
  )
}

type DuongSoat = { href: string; chu: string }

function OTiLe({ t, dotBien, soat }: { t: TiLe | undefined; dotBien?: DotBienMotCanNha; soat?: DuongSoat }) {
  if (!t) {
    if (dotBien === "chua-soat-hien-0") return <span className="tabular-nums">{fmtPct(0)}</span>
    return (
      <span className="flex flex-wrap items-center gap-1" data-chua-soat="">
        <Badge variant="secondary">chưa soát</Badge>
        {soat ? <Link href={soat.href} className="text-primary text-xs underline-offset-4 hover:underline">{soat.chu}</Link> : null}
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

/** Một phần của hàng: mức gắn (căn, trục, toà), mã nguồn, hay phần duy nhất không nhãn. */
type Phan = { id: string; nhan?: string; nay: ReactNode; truoc: ReactNode; chenh: ReactNode; lech?: PhanLech[] }
/** `lech` của hàng đứng dưới `ghi`: phép soát của Tách nhầm, Gộp nhầm cộng số cặp ở đó, không cộng tỉ lệ ở ô Tuần này. */
type Hang = { id: string; ten: string; ghi: string; phan: Phan[]; lech?: PhanLech[] }

const SOAT_MAU: DuongSoat = { href: HREF_SOAT, chu: "Soát mẫu" }
const DUYET_CAP: DuongSoat = { href: HREF_DUYET, chu: "Duyệt cặp" }
type SoTuan = { nay: TiLe; truoc: TiLe; chenh: number | null; co_y_nghia: boolean }
const phanTiLe = (id: string, g: SoTuan | null | undefined, soat: DuongSoat, dotBien?: DotBienMotCanNha, nhan?: string): Phan => ({
  id, nhan, nay: <OTiLe t={g?.nay ?? undefined} dotBien={dotBien} soat={soat} />, truoc: <OTiLe t={g?.truoc ?? undefined} />,
  chenh: <OChenh chenh={g?.chenh ?? null} coYNghia={!!g?.co_y_nghia} />,
})

const soNgay = (v: number) => new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 }).format(v)
const ngayChu = (v: number | null) => (v === null ? "—" : `${soNgay(v)} ngày`)

function OTre({ v }: { v: { n: number; p50: number | null; p90: number | null } | undefined }) {
  if (!v?.n) return <span className="text-muted-foreground">không có tin rời chào</span>
  return (
    <span className="flex flex-col gap-0.5 tabular-nums">
      <span>{ngayChu(v.p50)} <span className="text-muted-foreground text-xs">({fmtInt(v.n)} tin)</span></span>
      <span className="text-muted-foreground text-xs">p90 {ngayChu(v.p90)}</span>
    </span>
  )
}

/** Bốn hàng của khối: Gắn đúng theo mức (ba mức), Tách nhầm, Gộp nhầm, Độ trễ ngừng rao (p50 mỗi mã nguồn). */
function hangSo(m: MotCanNha, dotBien?: DotBienMotCanNha): Hang[] {
  const t = m.tach, g = m.gop
  const gt4 = g?.gt4 && g.gt4.ti_le !== null
    ? ` · GT4 ${g.gt4.tuan ? `tuần ${g.gt4.tuan} ` : ""}${fmtPct(g.gt4.ti_le)} (${fmtInt(g.gt4.k)}/${fmtInt(g.gt4.n)})` : g ? " · GT4 chưa có" : ""
  return [
    { id: "gan", ten: "Gắn đúng theo mức", ghi: "Tin máy gắn khớp nơi người soát điền",
      phan: MUC_GAN.map(({ value, label }) => ({ ...phanTiLe(value, m.ganDung[value], SOAT_MAU, dotBien, label), lech: lechCua(m.ganDung[value]) })) },
    { id: "tach", ten: "Tách nhầm", lech: lechCua(t), phan: [phanTiLe("tach", t, DUYET_CAP, dotBien)],
      ghi: t ? `${fmtInt(t.cap_nghi_tach)} cặp nghi · cùng người ${fmtInt(t.cung_nguoi)} · khác ${fmtInt(t.khac_nguoi)} · chưa rõ ${fmtInt(t.chua_ro_nguoi)}` : "" },
    { id: "gop", ten: "Gộp nhầm", lech: lechCua(g), phan: [phanTiLe("gop", g, DUYET_CAP, dotBien)],
      ghi: g ? `${fmtInt(g.can_nhieu_tin)} căn nhiều tin · ${fmtInt(g.cap_cung_can)} cặp${gt4}` : "" },
    { id: "tre", ten: "Độ trễ ngừng rao", ghi: "p50 số ngày từ lần thấy cuối tới lúc ghi nhận",
      phan: NGUON_TRE.map((src) => {
        const v = m.tre[src], nay = v?.roi_chao.p50 ?? null, truoc = v?.roi_chao_truoc?.p50 ?? null
        const c = nay === null || truoc === null ? null : nay - truoc
        return { id: src, nhan: src, lech: lechCua(v), nay: <OTre v={v?.roi_chao} />, truoc: <OTre v={v?.roi_chao_truoc} />,
          chenh: <span className="text-muted-foreground tabular-nums">{c === null ? "—" : `${c > 0 ? "+" : ""}${ngayChu(c)}`}</span> }
      }) },
  ]
}

/** Phần có nhãn lệch cao thêm ở cột Tuần này: nới cùng phần ấy ở mọi cột của hàng để các phần còn thẳng hàng. */
const CAO_KHI_LECH: Record<string, string> = {
  can: "group-has-[[data-phan=can]_[data-lech]]/hang:min-h-20",
  truc: "group-has-[[data-phan=truc]_[data-lech]]/hang:min-h-20",
  toa: "group-has-[[data-phan=toa]_[data-lech]]/hang:min-h-20",
  S03: "group-has-[[data-phan=S03]_[data-lech]]/hang:min-h-20",
  S05: "group-has-[[data-phan=S05]_[data-lech]]/hang:min-h-20",
  S06: "group-has-[[data-phan=S06]_[data-lech]]/hang:min-h-20",
}

/** Ô nhiều phần: mỗi phần một dòng cao bằng nhau, nhãn đứng trước số ở mọi cột. */
function OPhan({ phan, cot }: { phan: Phan[]; cot: "nay" | "truoc" | "chenh" }) {
  return (
    <TableCell className="align-top" data-cot={cot}>
      <div className="flex flex-col gap-2">
        {phan.map((p) => (
          <div key={p.id} className={cn("flex min-h-10 items-start gap-2", CAO_KHI_LECH[p.id])} data-phan={p.id}>
            {p.nhan ? <span className="text-muted-foreground w-8 shrink-0">{p.nhan}</span> : null}
            <span className="flex flex-col items-start gap-1">
              {p[cot]}
              {cot === "nay" ? <NhanLech lech={p.lech ?? []} /> : null}
            </span>
          </div>
        ))}
      </div>
    </TableCell>
  )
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
          {hangSo(m, dotBien).map((h) => (
            <TableRow key={h.id} className="group/hang" data-hang={h.id}>
              <TableCell className="align-top">
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm">{h.ten}</span>
                  {h.ghi ? <span className="text-muted-foreground text-xs">{h.ghi}</span> : null}
                  <NhanLech lech={h.lech ?? []} />
                </span>
              </TableCell>
              <OPhan phan={h.phan} cot="nay" />
              <OPhan phan={h.phan} cot="truoc" />
              <OPhan phan={h.phan} cot="chenh" />
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </FramePanel>
  )
}

export function BangTre({ m }: { m: MotCanNha }) {
  return (
    <FramePanel className="flex flex-col gap-2" data-bang="do2-tre">
      <p className="text-sm font-medium">Rời chào và tồn đọng theo nguồn</p>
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
                <TableCell>
                  <span className="flex flex-col items-start gap-1">
                    {src}
                    <NhanLech lech={lechCua(t)} />
                  </span>
                </TableCell>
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

/** `lech`: các phần có dòng số lệch mà cột này lấy số từ đó. */
type Cot = { id: string; ten: string; lat: LatNhom | undefined; lech: PhanLech[] }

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
            {cot.map((c) => (
              <TableHead key={c.id} data-cot-lat={c.id}>
                <span className="flex flex-col items-start gap-1 py-2">
                  {c.ten}
                  <NhanLech lech={c.lech} dauCot />
                </span>
              </TableHead>
            ))}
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
  // Dòng độ trễ không nói lệch ở Rời chào hay Tồn đọng → cả hai cột cùng mang nhãn. Cột Gắn đúng (`lat_dung`) không phép nào soát.
  const lechGan = MUC_GAN.flatMap(({ value, label }) => lechCua(m.ganDung[value], label))
  const lechTre = Object.entries(m.tre).flatMap(([src, d]) => lechCua(d, src))
  return [
    { id: "mau", ten: "Mẫu soát", lat: gop(g.map((x) => x?.lat)), lech: lechGan },
    { id: "dung", ten: "Gắn đúng", lat: gop(g.map((x) => x?.lat_dung)), lech: [] },
    { id: "tach", ten: "Cặp nghi tách", lat: m.tach?.lat, lech: lechCua(m.tach) },
    { id: "gop", ten: "Cặp cùng căn", lat: m.gop?.lat, lech: lechCua(m.gop) },
    { id: "roi", ten: "Rời chào", lat: gop(t.map((x) => x?.roi_chao.lat)), lech: lechTre },
    { id: "ton", ten: "Tồn đọng", lat: gop(t.map((x) => x?.ton_dong.lat)), lech: lechTre },
  ]
}
