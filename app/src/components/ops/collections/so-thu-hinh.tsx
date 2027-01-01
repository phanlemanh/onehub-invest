"use client"

// BT34 hai hình của một nguồn: cột số thu mỗi ngày (kèm trần và bốn hàng dấu) và đường số đo của chuẩn «đủ» (kèm mức). Không gộp một hình hai trục vì
// hai số khác đơn vị. Bốn hàng dấu vẽ ở nhãn trục ngày của hình cột, nên dấu luôn thẳng với cột của ngày ấy ở mọi khổ.
import type { ReactNode } from "react"
import { Bar, BarChart, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { themeOf } from "@/components/charts/palette"
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart"
import { fmtCompact } from "@/lib/format"
import { CAC_O, TEN_KET_LUAN, TEN_O, choDuyet, ngayNgan, soVi, type NgayThu, type NguonThu } from "@/lib/so-thu-theo-ngay"

import { Dau, DauNho } from "./so-thu-dau"

const CAU_HINH = {
  items: { label: "số thu", theme: themeOf("opsVolume") },
  du: { label: "số đo của chuẩn «đủ»", theme: themeOf("opsVolumeRaw") },
} satisfies ChartConfig
/** Bề rộng nhãn trục dọc, cũng là chỗ của tên bốn chuẩn. */
const TRUC_Y = 80
const HANG = 15
/** Lề phải chừa nửa nhãn của ngày cuối. */
const LE = { top: 18, right: 20, bottom: 0, left: 0 }

type TickProps = { x?: number | string; y?: number | string; width?: number | string; index?: number }

/** Bốn nhãn ngày cho mọi khoảng: đủ thưa để không đè nhau ở 375 px. */
function NhanTruc({ day, i, n, x, y }: { day: string; i: number; n: number; x: number; y: number }) {
  if ((n - 1 - i) % Math.ceil(n / 4) !== 0) return null
  return <text x={x} y={y} textAnchor="middle" className="fill-muted-foreground tabular-nums">{ngayNgan(day)}</text>
}

/** Một ngày dưới chân cột: chữ «0» hay «?» trên đường chân, bốn dấu, rồi nhãn ngày. */
function ChanNgay({ x: tx, y: ty, width, index = 0, ngay }: TickProps & { ngay: NgayThu[] }) {
  const d = ngay[index]
  if (!d) return null
  const x = Number(tx)
  const y = Number(ty)
  const r = Math.min(3.2, Math.max(1.8, (Number(width) / ngay.length) * 0.42))
  return (
    <g data-ngay={d.day}>
      {d.thu.chan ? (
        <text data-chan={d.thu.chan} x={x} y={y - 4} textAnchor="middle" className={d.thu.chan === "0" ? "fill-destructive font-semibold" : "fill-muted-foreground font-semibold"}>{d.thu.chan}</text>
      ) : null}
      {CAC_O.map((o, j) => {
        const oy = y + 12 + j * HANG
        return (
          <g key={o} data-o={o}>
            {index === 0 ? <text x={TRUC_Y - 8} y={oy + 4} textAnchor="end" className="fill-muted-foreground">{TEN_O[o]}</text> : null}
            {d.chuan ? <Dau v={d.chuan[o].verdict} x={x} y={oy} r={r} /> : null}
          </g>
        )
      })}
      <NhanTruc day={d.day} i={index} n={ngay.length} x={x} y={y + 12 + 4 * HANG + 6} />
    </g>
  )
}

/** Nhãn một ngày, dùng chung cho hai hình; hiện khi rê chuột hoặc đi bằng phím mũi tên. */
function NhanNgay({ nguon, d }: { nguon: NguonThu; d: NgayThu }) {
  const dv = nguon.du?.donVi ?? ""
  return (
    <div data-nhan-ngay={d.day} className="bg-popover text-popover-foreground flex w-72 max-w-[calc(100cqw-5rem)] flex-col gap-1.5 rounded-md border p-2.5 text-xs">
      <span className="font-medium">{nguon.code} · {ngayNgan(d.day)}</span>
      <span>Số thu: {d.thu.chu}</span>
      {nguon.du ? (
        <span className="first-letter:uppercase">
          {nguon.du.ten}: {d.du?.value == null ? "không có số" : `${soVi(d.du.value)}${dv}`}{d.du?.limit == null ? "" : `, mức từ ${soVi(d.du.limit)}${dv}${choDuyet(d.du)}`}
        </span>
      ) : null}
      {d.chuan ? (
        <ul className="flex flex-col gap-1">
          {CAC_O.map((o) => {
            const c = d.chuan![o]
            return (
              <li key={o} data-nhan-o={o} className="flex items-start gap-1.5">
                <span className="flex h-4 items-center"><DauNho v={c.verdict} /></span>
                <span className="min-w-0"><span className="font-medium">{TEN_O[o]}: {TEN_KET_LUAN[c.verdict]}</span><span className="text-muted-foreground"> · {c.chu}</span></span>
              </li>
            )
          })}
        </ul>
      ) : <span className="text-muted-foreground">Bốn chuẩn: chưa đo ngày này</span>}
    </div>
  )
}
const nhanCua = (nguon: NguonThu, ngay: NgayThu[]) =>
  function NhanHinh({ active, label }: { active?: boolean; label?: ReactNode }) {
    const d = active ? ngay.find((x) => x.day === label) : undefined
    return d ? <NhanNgay nguon={nguon} d={d} /> : null
  }

const MUC_KE = { stroke: "var(--foreground)", strokeWidth: 1.3, strokeDasharray: "5 4", ifOverflow: "extendDomain" } as const
/** Nhãn dài hơn hình ở khổ hẹp: cho nằm trên khung của nguồn kế, khung nguồn để overflow-visible. */
const NHAN_NOI = { zIndex: 10 } as const
const TRUC = { tickLine: false, axisLine: false, tickMargin: 8, width: TRUC_Y } as const

/** Vạch chẵn của trục cột, từ 0, nhiều nhất bốn khoảng: 1, 2, 2,5 hoặc 5 nhân lũy thừa của 10. */
function vachChan(dinh: number): number[] {
  const tho = Math.max(dinh, 1) / 3
  const mu = 10 ** Math.floor(Math.log10(tho))
  const buoc = Math.max(1, Math.ceil(([1, 2, 2.5, 5].find((h) => h * mu >= tho) ?? 10) * mu))
  return Array.from({ length: Math.ceil(Math.max(dinh, 1) / buoc) + 1 }, (_, i) => i * buoc)
}

export function HinhCot({ nguon, ngay }: { nguon: NguonThu; ngay: NgayThu[] }) {
  const tran = nguon.tran.loai === "duyet" ? nguon.tran.so : null
  const data = ngay.map((d) => ({ day: d.day, items: d.thu.items }))
  const vach = vachChan(Math.max(...data.map((d) => d.items ?? 0), tran ?? 0))
  return (
    <ChartContainer config={CAU_HINH} className="aspect-auto h-50 w-full min-w-0" initialDimension={{ width: 640, height: 200 }} data-hinh="cot">
      <BarChart data={data} accessibilityLayer barCategoryGap="15%" margin={LE}>
        <XAxis dataKey="day" interval={0} height={4 * HANG + 24} tickLine={false} tickMargin={0} tickSize={0} stroke="var(--border)" tick={(p: TickProps) => <ChanNgay {...p} ngay={ngay} />} />
        <YAxis {...TRUC} ticks={vach} tickFormatter={(v: number) => (v >= 10_000 ? fmtCompact(v) : soVi(v))} domain={[0, vach.at(-1)!]} />
        <ChartTooltip filterNull={false} isAnimationActive={false} wrapperStyle={NHAN_NOI} cursor={{ fill: "var(--muted)" }} content={nhanCua(nguon, ngay)} />
        <Bar dataKey="items" fill="var(--color-items)" maxBarSize={18} radius={[2, 2, 0, 0]} minPointSize={(v) => (v ? 2 : 0)} isAnimationActive={false} />
        {tran === null ? null : <ReferenceLine y={tran} {...MUC_KE} label={{ value: `trần ${soVi(tran)}`, position: "insideBottomRight", fill: "var(--foreground)", offset: 4 }} />}
      </BarChart>
    </ChartContainer>
  )
}

type Diem = { day: string; du: number | null; cu: number | null; lech: boolean; le: boolean }
/** Điểm lệch là dấu ✕; điểm cuối và điểm lẻ giữa hai ngày trống là chấm đặc để không mất hút. */
function Cham({ cx, cy, payload }: { cx?: number; cy?: number; payload?: Diem }) {
  if (cx == null || cy == null || payload?.du == null) return null
  if (payload.lech) return <Dau v="lech" x={cx} y={cy} r={3.6} />
  return payload.le ? <circle data-dau="diem" cx={cx} cy={cy} r={3.5} fill="var(--color-du)" stroke="var(--card)" strokeWidth={1.5} /> : <g />
}
function ChamCu({ cx, cy, payload }: { cx?: number; cy?: number; payload?: Diem }) {
  return cx == null || cy == null || payload?.cu == null ? null : <Dau v="khong-do-duoc" x={cx} y={cy} r={4} />
}

export function HinhDuong({ nguon, ngay }: { nguon: NguonThu; ngay: NgayThu[] }) {
  const du = nguon.du
  if (!du) return null
  const muc = du.muc.loai === "duyet" ? du.muc.so : null
  // Số đã quá cũ (có số mà «không đo được») không vào đường: vẽ riêng thành vòng rỗng.
  const tuoi = (d: NgayThu | undefined) => (d?.du && d.du.verdict !== "khong-do-duoc" ? d.du.value : null)
  const data = ngay.map((d, i): Diem => ({
    day: d.day,
    du: tuoi(d),
    cu: d.du?.verdict === "khong-do-duoc" ? d.du.value : null,
    lech: d.du?.verdict === "lech",
    le: i === ngay.length - 1 || (tuoi(ngay[i - 1]) === null && tuoi(ngay[i + 1]) === null),
  }))
  const so = [...data.flatMap((d) => [d.du, d.cu]), muc].filter((v): v is number => v !== null)
  const [thap, cao] = so.length ? [Math.min(...so), Math.max(...so)] : [0, 1]
  const le = (cao - thap || cao * 0.1 || 1) * 0.35
  return (
    <ChartContainer config={CAU_HINH} className="aspect-auto h-50 w-full min-w-0" initialDimension={{ width: 420, height: 200 }} data-hinh="duong">
      <LineChart data={data} accessibilityLayer margin={LE}>
        <XAxis dataKey="day" interval={0} height={26} tickLine={false} tickMargin={0} tickSize={0} stroke="var(--border)" tick={({ x, y, index = 0 }: TickProps) => <NhanTruc day={ngay[index].day} i={index} n={ngay.length} x={Number(x)} y={Number(y) + 18} />} />
        <YAxis {...TRUC} ticks={[...new Set([thap, cao])]} tickFormatter={(v: number) => `${soVi(v)}${du.donVi}`} domain={[Math.max(0, thap - le), cao + le]} />
        <ChartTooltip filterNull={false} isAnimationActive={false} wrapperStyle={NHAN_NOI} cursor={{ stroke: "var(--border)" }} content={nhanCua(nguon, ngay)} />
        {muc === null ? null : <ReferenceLine y={muc} {...MUC_KE} label={{ value: `mức từ ${soVi(muc)}${du.donVi}`, position: "insideBottomLeft", fill: "var(--foreground)", offset: 4 }} />}
        <Line dataKey="du" type="linear" stroke="var(--color-du)" strokeWidth={2} connectNulls={false} dot={Cham} activeDot={false} isAnimationActive={false} />
        <Line dataKey="cu" stroke="none" connectNulls={false} dot={ChamCu} activeDot={false} isAnimationActive={false} />
      </LineChart>
    </ChartContainer>
  )
}
