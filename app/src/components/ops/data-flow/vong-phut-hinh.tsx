"use client"

// BT37 một ô của khối vòng phút: đường số phút theo ngày đăng trên trục nén, kèm đích, dải ngày thiếu bài và vạch ngày đổi công tắc. `HinhDuong` của khối
// «Số thu theo ngày» chỉ có một đường và không có đích, nên hình này dựng riêng trên cùng ChartContainer.
import type { ReactNode } from "react"
import { Line, LineChart, ReferenceLine, XAxis, YAxis, usePlotArea, useXAxisScale } from "recharts"

import { themeOf } from "@/components/charts/palette"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { DICH, chuSo, datDich, ketLuan, ngayNgan, phanTram, soVi, tinMuon, type Muc, type NgayVongPhut, type SoDuong } from "@/lib/vong-phut-theo-ngay"

import { DauNhoDuong } from "./vong-phut-dau"

export const CAU_HINH = {
  anh: { label: "đủ ảnh", theme: themeOf("vongPhutAnh") },
  chu: { label: "chữ hiện", theme: themeOf("vongPhutChu") },
} satisfies ChartConfig
type Duong = keyof typeof CAU_HINH

const CAO = 264
const TRUC_Y = 56
const TRUC_X = 26
/** Trục nén bắt đầu từ 4 phút; số nhỏ hơn đứng ở mép dưới. */
export const PHUT_DAY = 4
const MOC: [number, string][] = [[10, "10′"], [30, "30′"], [60, "1 giờ"], [180, "3 giờ"], [720, "12 giờ"], [1440, "1 ngày"], [10080, "7 ngày"]]
const HANG_NHAN = 14

type Diem = { day: string } & Record<Duong | `${Duong}Lien` | `${Duong}Tam`, number | null>

/** Số vẽ của một đường ở một ngày; null là để hở. */
const so = (d: NgayVongPhut | undefined, k: Duong, muc: Muc): number | null => (d?.[k]?.[muc] == null ? null : Math.max(d[k][muc], PHUT_DAY))
function dungDiem(ngay: NgayVongPhut[], muc: Muc): Diem[] {
  return ngay.map((d, i) => {
    const o = { day: d.day } as Diem
    for (const k of ["anh", "chu"] as const) {
      const v = so(d, k, muc)
      o[k] = v
      o[`${k}Lien`] = d.chot ? v : null
      // nét đứt: từ ngày liền trước tới ngày tạm tính
      o[`${k}Tam`] = !d.chot || (ngay[i + 1]?.dong === "co" && !ngay[i + 1].chot) ? v : null
    }
    return o
  })
}

type ChamProps = { cx?: number; cy?: number; index?: number }
/** Chấm của một ngày; điểm nằm dưới đích mà ngày vẫn chưa đạt thì là dấu ✕. */
const chamCua = (ngay: NgayVongPhut[], k: Duong, muc: Muc) =>
  function Cham({ cx, cy, index = 0 }: ChamProps) {
    const d = ngay[index], v = d?.[k]?.[muc]
    if (cx == null || cy == null || v == null) return null
    const chung = { "data-diem": k, "data-ngay": d.day }
    if (v <= DICH[muc] && datDich(d[k], d.chot, muc) === false)
      return <path {...chung} data-dau="chua-dat" data-x={cx} data-y={cy} d={`M${cx - 4.5} ${cy - 4.5}l9 9m0 -9l-9 9`} className="stroke-destructive" strokeWidth={2.4} strokeLinecap="round" fill="none" />
    return <circle {...chung} data-dau={d.chot ? "chot" : "tam"} data-x={cx} data-y={cy} cx={cx} cy={cy} r={index === ngay.length - 1 ? 4 : ngay.length > 30 ? 1.8 : 2.6} fill={`var(--color-${k})`} stroke="var(--card)" strokeWidth={1.2} />
  }

/** Nhãn ngắn của vạch công tắc; chữ trọn ở nhãn ngày. */
const nhanDoi = (d: NgayVongPhut): string => (d.doi.length > 1 ? `đổi công tắc ${d.doi.length} lần` : d.doi[0])

/** Dải xám, vạch công tắc và dấu «chưa tới»: vẽ dưới các đường, theo toạ độ thật của hai trục. */
function Nen({ ngay, muc, hang }: { ngay: NgayVongPhut[]; muc: Muc; hang: number }) {
  const o = usePlotArea()
  const x = useXAxisScale()
  if (!o || !x || ngay.length < 2) return null
  const cho = (i: number) => x(ngay[i].day) as number
  const rong = cho(1) - cho(0)
  const day = o.y + o.height
  const het = Array.from({ length: hang }, () => -Infinity)
  return (
    <g>
      {ngay.map((d, i) => {
        if (!d.dai) return null
        const nhan = d.dai === "dut" ? "đứt" : "thiếu bài"
        return (
          <g key={d.day} data-dai={d.dai} data-ngay={d.day}>
            <rect x={cho(i) - rong / 2} y={o.y} width={rong} height={o.height} className="fill-muted" />
            <text x={Math.min(cho(i), o.x + o.width - nhan.length * 3)} y={o.y - 5} textAnchor="middle" className="fill-muted-foreground">{nhan}</text>
          </g>
        )
      })}
      {ngay.map((d, i) => {
        if (!d.doi.length) return null
        const chu = nhanDoi(d), dai = chu.length * 6.2, vx = cho(i) - rong / 2
        const phai = vx + 4 + dai <= o.x + o.width + 12
        const a = phai ? vx + 4 : vx - 4 - dai
        const h = het.findIndex((z) => a > z + 6)
        if (h >= 0) het[h] = a + dai
        return (
          <g key={d.day} data-cong-tac={chu} data-ngay={d.day}>
            <line x1={vx} x2={vx} y1={h < 0 ? o.y : o.y - 26 - h * HANG_NHAN} y2={day} className="stroke-muted-foreground" strokeDasharray="2 3" />
            {h < 0 ? null : <text x={phai ? vx + 4 : vx - 4} y={o.y - 18 - h * HANG_NHAN} textAnchor={phai ? "start" : "end"} className="fill-foreground">{chu}</text>}
          </g>
        )
      })}
      {(["anh", "chu"] as const).flatMap((k) => ngay.map((d, i) =>
        d[k] && d[k].n > 0 && d[k][muc] === null ? <path key={`${k}${d.day}`} data-chua-toi={k} data-ngay={d.day} d={`M${cho(i) - 5} ${o.y + 9}l5 -8l5 8Z`} fill={`var(--color-${k})`} /> : null))}
    </g>
  )
}

/** Nhãn một ngày, hiện khi rê chuột hoặc đi bằng phím mũi tên. */
function NhanNgay({ d, muc }: { d: NgayVongPhut; muc: Muc }) {
  const dong = (k: Duong, s: SoDuong | null) => (
    <span className="flex items-center gap-1.5"><DauNhoDuong duong={k} />{CAU_HINH[k].label}: {chuSo(s, muc)}</span>
  )
  const m = d.chu ? tinMuon(d.chu) : null
  return (
    <div data-nhan-ngay={d.day} className="bg-popover text-popover-foreground flex w-64 max-w-[calc(100cqw-5rem)] flex-col gap-1 rounded-md border p-2.5 text-xs">
      <span className="font-medium">Tin đăng ngày {ngayNgan(d.day)}</span>
      {d.chu ? (
        <>
          {dong("anh", d.anh)}
          {dong("chu", d.chu)}
          <span>{soVi(d.chu.n)} tin lên kịp{d.chot && m?.tong ? `, ${soVi(m.so)} lên muộn (${phanTram(m.so, m.tong)})` : ""}</span>
          <span className="font-medium first-letter:uppercase">{ketLuan(d, muc)}</span>
        </>
      ) : null}
      {d.ghiChu.map((c) => <span key={c} className="text-muted-foreground">{c}</span>)}
    </div>
  )
}

type TickProps = { x?: number | string; y?: number | string; index?: number; payload?: { value: number } }
const NHAN_NOI = { zIndex: 10 } as const

export function HinhVongPhut({ ngay, muc, ten }: { ngay: NgayVongPhut[]; muc: Muc; ten: string }) {
  const dich = DICH[muc]
  const data = dungDiem(ngay, muc)
  const dinh = Math.max(1440, ...data.flatMap((d) => [d.anh ?? 0, d.chu ?? 0])) * 1.25
  const hang = Math.min(3, ngay.filter((d) => d.doi.length).length)
  const tren = hang ? 24 + hang * HANG_NHAN : 20
  // vạch gần đích quá thì nhường chỗ cho nhãn của đích
  const px = (v: number) => (Math.log(v / PHUT_DAY) / Math.log(dinh / PHUT_DAY)) * (CAO - tren - TRUC_X)
  const vach = MOC.filter(([v]) => v <= dinh && (v === dich || Math.abs(px(v) - px(dich)) > 14)).map(([v]) => v)
  const buoc = Math.ceil(ngay.length / 4)
  return (
    <ChartContainer config={CAU_HINH} className="aspect-auto h-66 w-full min-w-0" initialDimension={{ width: 560, height: CAO }} data-hinh={muc} aria-label={ten}>
      <LineChart data={data} accessibilityLayer margin={{ top: tren, right: 20, bottom: 0, left: 0 }}>
        <XAxis
          dataKey="day" interval={0} height={TRUC_X} tickLine={false} tickMargin={0} tickSize={0} stroke="var(--border)" padding={{ left: 8, right: 8 }}
          tick={({ x, y, index = 0 }: TickProps) =>
            (ngay.length - 1 - index) % buoc ? <g /> : <text data-truc-ngay={ngay[index].day} x={Number(x)} y={Number(y) + 18} textAnchor="middle" className="fill-muted-foreground tabular-nums">{ngayNgan(ngay[index].day)}</text>}
        />
        <YAxis
          scale="log" type="number" domain={[PHUT_DAY, dinh]} allowDataOverflow ticks={vach} interval={0} width={TRUC_Y} tickLine={false} axisLine={false} tickMargin={8}
          tick={({ x, y, payload }: TickProps) => (
            <text data-truc-phut={payload?.value} x={Number(x)} y={Number(y) + 4} textAnchor="end" className={payload?.value === dich ? "fill-foreground font-semibold" : "fill-muted-foreground"}>
              {MOC.find(([v]) => v === payload?.value)?.[1]}
            </text>
          )}
        />
        <Nen ngay={ngay} muc={muc} hang={hang} />
        {vach.filter((v) => v !== dich).map((v) => <ReferenceLine key={v} y={v} stroke="var(--border)" />)}
        <ReferenceLine y={dich} stroke="var(--foreground)" strokeWidth={1.4} strokeDasharray="5 4" className="dich" />
        <ChartTooltip
          filterNull={false} isAnimationActive={false} wrapperStyle={NHAN_NOI} cursor={{ stroke: "var(--muted-foreground)" }}
          content={({ active, label }: { active?: boolean; label?: ReactNode }) => { const d = active ? ngay.find((x) => x.day === label) : undefined; return d ? <NhanNgay d={d} muc={muc} /> : null }}
        />
        {(["chu", "anh"] as const).flatMap((k) => [
          <Line key={`${k}Lien`} className={`lien-${k}`} dataKey={`${k}Lien`} type="linear" stroke={`var(--color-${k})`} strokeWidth={2} connectNulls={false} dot={false} activeDot={false} isAnimationActive={false} />,
          <Line key={`${k}Tam`} className={`tam-${k}`} dataKey={`${k}Tam`} type="linear" stroke={`var(--color-${k})`} strokeWidth={2} strokeDasharray="4 3" connectNulls={false} dot={false} activeDot={false} isAnimationActive={false} />,
          <Line key={k} className={`diem-${k}`} dataKey={k} stroke="none" connectNulls={false} dot={chamCua(ngay, k, muc)} activeDot={false} isAnimationActive={false} />,
        ])}
      </LineChart>
    </ChartContainer>
  )
}
