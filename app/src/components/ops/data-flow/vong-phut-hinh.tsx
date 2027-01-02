"use client"

// BT37 một ô của khối vòng phút: đường số phút theo ngày đăng trên trục nén, kèm đích, dải ngày thiếu bài và vạch ngày đổi công tắc. `HinhDuong` của khối
// «Số thu theo ngày» chỉ có một đường và không có đích, nên hình này dựng riêng trên cùng ChartContainer.
import { type FocusEvent, type KeyboardEvent, type ReactNode, useCallback, useEffect, useRef } from "react"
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

/** Đủ ảnh dày, chữ hiện mảnh như ở chú giải: phân biệt được khi bỏ màu. */
const DAY_NET = { anh: 3, chu: 1.5 } as const

const CAO = 264
const TRUC_Y = 56
const TRUC_X = 26
/** Trục nén bắt đầu từ 4 phút; số nhỏ hơn đứng ở mép dưới. */
export const PHUT_DAY = 4
const MOC: [number, string][] = [[10, "10′"], [30, "30′"], [60, "1 giờ"], [180, "3 giờ"], [720, "12 giờ"], [1440, "1 ngày"], [10080, "7 ngày"]]
const HANG_NHAN = 14
const LE_PHAI = 20
/** Bề rộng ước của một chữ cỡ `text-xs` trong hình. */
const RONG_CHU = 6.2
/** Viền màu nền quanh chữ: vạch đứng đi sau chữ thì ngắt ở đó, không gạch qua chữ. */
const VIEN_NEN = { stroke: "var(--card)", strokeWidth: 4, strokeLinejoin: "round", paintOrder: "stroke" } as const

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
/** Chấm của một ngày, `ngay` xếp mới nhất trước như dữ liệu của hình; điểm nằm dưới đích mà ngày vẫn chưa đạt thì là dấu ✕. */
const chamCua = (ngay: NgayVongPhut[], k: Duong, muc: Muc) =>
  function Cham({ cx, cy, index = 0 }: ChamProps) {
    const d = ngay[index], v = d?.[k]?.[muc]
    if (cx == null || cy == null || v == null) return null
    const chung = { "data-diem": k, "data-ngay": d.day }
    if (v <= DICH[muc] && datDich(d[k], d.chot, muc) === false)
      return <path {...chung} data-dau="chua-dat" data-x={cx} data-y={cy} d={`M${cx - 4.5} ${cy - 4.5}l9 9m0 -9l-9 9`} className="stroke-destructive" strokeWidth={2.4} strokeLinecap="round" fill="none" />
    return <circle {...chung} data-dau={d.chot ? "chot" : "tam"} data-x={cx} data-y={cy} cx={cx} cy={cy} r={index === 0 ? 4 : ngay.length > 30 ? 1.8 : 2.6} fill={`var(--color-${k})`} stroke="var(--card)" strokeWidth={1.2} />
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
  if (!Number.isFinite(rong)) return null // nhịp vẽ đầu, trục chưa có ngày nào
  const day = o.y + o.height, mep = o.x + o.width + LE_PHAI
  const trai = (i: number) => Math.max(o.x, cho(i) - rong / 2) // ô ngày đầu không lấn sang nhãn trục phút
  // Tên dải: giữa dải; đụng tên trước thì dời sang phải, miễn còn bắt đầu trên chính dải ấy; không được nữa thì thôi, nhãn ngày vẫn nói.
  const tenDai = new Map<string, { chu: string; a: number }>()
  let hetDai = -Infinity
  for (const [i, d] of ngay.entries()) {
    if (!d.dai) continue
    const chu = d.dai === "dut" ? "đứt" : "thiếu bài", dai = chu.length * RONG_CHU
    const a = Math.max(Math.min(cho(i) - dai / 2, mep - dai), hetDai + 5)
    if (a > cho(i) + rong / 2 || a + dai > mep) continue
    hetDai = a + dai
    tenDai.set(d.day, { chu, a })
  }
  // Nhãn công tắc: bên phải vạch, không đủ chỗ thì bên trái, khổ hẹp thì kẹp trong khung. Mỗi nhãn một hàng không đụng nhãn trước.
  const het = Array.from({ length: hang }, () => -Infinity)
  const vachDoi = ngay.flatMap((d, i) => {
    if (!d.doi.length) return []
    const chu = nhanDoi(d), dai = chu.length * RONG_CHU, vx = trai(i)
    const a = vx + 4 + dai <= mep ? vx + 4 : vx - 4 - dai >= 0 ? vx - 4 - dai : Math.max(0, mep - dai)
    const h = het.findIndex((z) => a > z + 6)
    if (h >= 0) het[h] = a + dai
    return [{ day: d.day, chu, vx, a, h }]
  })
  return (
    <g>
      {ngay.map((d, i) => {
        if (!d.dai) return null
        return <rect key={d.day} data-dai={d.dai} data-ngay={d.day} x={trai(i)} y={o.y} width={cho(i) + rong / 2 - trai(i)} height={o.height} className="fill-muted" />
      })}
      {vachDoi.map(({ day: ngayDoi, chu, vx, h }) => (
        <g key={ngayDoi} data-cong-tac={chu} data-ngay={ngayDoi}>
          <line x1={vx} x2={vx} y1={h < 0 ? o.y : o.y - 26 - h * HANG_NHAN} y2={day} className="stroke-muted-foreground" strokeDasharray="2 3" />
        </g>
      ))}
      {[...tenDai].map(([day, { chu, a }]) => <text key={day} data-ten-dai={day} x={a} y={o.y - 5} className="fill-muted-foreground" {...VIEN_NEN}>{chu}</text>)}
      {vachDoi.map(({ day: ngayDoi, chu, a, h }) => (h < 0 ? null : <text key={ngayDoi} data-nhan-cong-tac={ngayDoi} x={a} y={o.y - 18 - h * HANG_NHAN} className="fill-foreground" {...VIEN_NEN}>{chu}</text>))}
      {(["anh", "chu"] as const).flatMap((k) => ngay.map((d, i) =>
        d[k] && d[k].n > 0 && d[k][muc] === null ? <path key={`${k}${d.day}`} data-chua-toi={k} data-ngay={d.day} d={`M${cho(i) - 5} ${o.y + 9}l5 -8l5 8Z`} fill={`var(--color-${k})`} /> : null))}
    </g>
  )
}

/** Nằm trong LineChart nên dựng cùng lúc với trạng thái của thư viện; báo ra mỗi lần hình dựng lại. */
function KhiDung({ bao }: { bao: () => void }) {
  useEffect(bao, [bao])
  return null
}

/** Nhãn một ngày, hiện khi rê chuột hoặc đi bằng phím mũi tên. */
function NhanNgay({ d, muc }: { d: NgayVongPhut; muc: Muc }) {
  const dong = (k: Duong, s: SoDuong | null) => (
    <span className="flex items-center gap-1.5"><DauNhoDuong duong={k} />{CAU_HINH[k].label}: {chuSo(s, muc)}</span>
  )
  const m = d.chu ? tinMuon(d.chu) : null
  return (
    <div data-nhan-ngay={d.day} className="bg-popover text-popover-foreground flex w-64 max-w-[calc(100cqw-5rem)] flex-col gap-1 rounded-md border p-2.5 text-xs">
      <span className="font-medium">Ngày đăng {ngayNgan(d.day)}</span>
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
  // Recharts cho bàn phím bắt đầu ở phần tử đầu: xếp ngày mới nhất lên đầu và quay trục ngang, thì vào hình là đứng ở ngày mới nhất, phím trái lùi về ngày cũ.
  const nguoc = [...ngay].reverse()
  const data = dungDiem(ngay, muc).reverse()
  const dinh = Math.max(1440, ...data.flatMap((d) => [d.anh ?? 0, d.chu ?? 0])) * 1.25
  const hang = Math.min(3, ngay.filter((d) => d.doi.length).length)
  const tren = hang ? 24 + hang * HANG_NHAN : 20
  // vạch gần đích quá thì nhường chỗ cho nhãn của đích
  const px = (v: number) => (Math.log(v / PHUT_DAY) / Math.log(dinh / PHUT_DAY)) * (CAO - tren - TRUC_X)
  const vach = MOC.filter(([v]) => v <= dinh && (v === dich || Math.abs(px(v) - px(dich)) > 14)).map(([v]) => v)
  const buoc = Math.ceil(ngay.length / 4)
  // Thư viện giữ nhãn theo chuột và nhớ riêng chỗ bàn phím đứng lần trước. Bấm mũi tên: báo chuột đã rời hình, đưa bàn phím tới ngày nhãn đang chỉ, rồi phím vừa bấm đi tiếp một ngày.
  const phim = useRef({ dung: 0, dang: false, daVao: false })
  // Hình dựng lại (đổi khoảng ngày qua key của LineChart, hay khung từ bề rộng 0 hiện lại) thì cả hai bên cùng đếm lại từ ngày mới nhất.
  const dungLai = useCallback(() => { phim.current = { dung: 0, dang: false, daVao: false } }, [])
  // Thư viện chỉ tự bật nhãn ở lần vào hình đầu tiên; các lần sau phím Enter bật lại nhãn ở ngày đang đứng.
  const vaoHinh = (e: FocusEvent<HTMLDivElement>) => {
    if (phim.current.daVao) e.target.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
    phim.current.daVao = true
  }
  const nhanTheoPhim = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
    const p = phim.current, di = (key: string) => { p.dung = Math.max(0, Math.min(ngay.length - 1, p.dung + (key === "ArrowLeft" ? 1 : -1))) }
    if (!p.dang) {
      const chi = nguoc.findIndex((d) => d.day === e.currentTarget.querySelector("[data-nhan-ngay]")?.getAttribute("data-nhan-ngay"))
      e.currentTarget.querySelector(".recharts-wrapper")?.dispatchEvent(new window.MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body }))
      p.dang = true
      for (let con = chi < 0 ? 0 : chi - p.dung; con; con -= Math.sign(con)) e.target.dispatchEvent(new window.KeyboardEvent("keydown", { key: con > 0 ? "ArrowLeft" : "ArrowRight", bubbles: true }))
      p.dang = false
    }
    di(e.key)
  }
  return (
    <ChartContainer config={CAU_HINH} className="has-[.recharts-surface:focus-visible]:ring-ring/50 aspect-auto h-66 w-full min-w-0 has-[.recharts-surface:focus-visible]:ring-3" initialDimension={{ width: 560, height: CAO }} data-hinh={muc} role="group" aria-label={ten} onKeyDownCapture={nhanTheoPhim} onFocus={vaoHinh}>
      <LineChart key={ngay.length} data={data} accessibilityLayer margin={{ top: tren, right: LE_PHAI, bottom: 0, left: 0 }}>
        <XAxis
          dataKey="day" reversed interval={0} height={TRUC_X} tickLine={false} tickMargin={0} tickSize={0} stroke="var(--border)" padding={{ left: 8, right: 8 }}
          tick={({ x, y, index = 0 }: TickProps) =>
            index % buoc ? <g /> : <text data-truc-ngay={nguoc[index].day} x={Number(x)} y={Number(y) + 18} textAnchor="middle" className="fill-muted-foreground tabular-nums">{ngayNgan(nguoc[index].day)}</text>}
        />
        <YAxis
          scale="log" type="number" domain={[PHUT_DAY, dinh]} allowDataOverflow ticks={vach} interval={0} width={TRUC_Y} tickLine={false} axisLine={false} tickMargin={8}
          tick={({ x, y, payload }: TickProps) => (
            <text data-truc-phut={payload?.value} x={Number(x)} y={Number(y) + 4} textAnchor="end" className={payload?.value === dich ? "fill-foreground font-semibold" : "fill-muted-foreground"}>
              {MOC.find(([v]) => v === payload?.value)?.[1]}
            </text>
          )}
        />
        <KhiDung bao={dungLai} />
        <Nen ngay={ngay} muc={muc} hang={hang} />
        {vach.filter((v) => v !== dich).map((v) => <ReferenceLine key={v} y={v} stroke="var(--border)" />)}
        <ReferenceLine y={dich} stroke="var(--foreground)" strokeWidth={1.4} strokeDasharray="5 4" className="dich" />
        <ChartTooltip
          filterNull={false} isAnimationActive={false} wrapperStyle={NHAN_NOI} cursor={{ stroke: "var(--muted-foreground)" }}
          content={({ active, label }: { active?: boolean; label?: ReactNode }) => { const d = active ? ngay.find((x) => x.day === label) : undefined; return d ? <NhanNgay d={d} muc={muc} /> : null }}
        />
        {(["chu", "anh"] as const).flatMap((k) => [
          <Line key={`${k}Lien`} className={`lien-${k}`} dataKey={`${k}Lien`} type="linear" stroke={`var(--color-${k})`} strokeWidth={DAY_NET[k]} connectNulls={false} dot={false} activeDot={false} isAnimationActive={false} />,
          <Line key={`${k}Tam`} className={`tam-${k}`} dataKey={`${k}Tam`} type="linear" stroke={`var(--color-${k})`} strokeWidth={DAY_NET[k]} strokeDasharray="4 3" connectNulls={false} dot={false} activeDot={false} isAnimationActive={false} />,
          <Line key={k} className={`diem-${k}`} dataKey={k} stroke="none" connectNulls={false} dot={chamCua(nguoc, k, muc)} activeDot={false} isAnimationActive={false} />,
        ])}
      </LineChart>
    </ChartContainer>
  )
}
