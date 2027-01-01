"use client"

// LC3: một ô của khối «Luật cấu trúc danh bạ» — số, nhãn kết quả, đường theo ngày với mức phải về là 0, ví dụ. Cách vẽ theo ô của «Số mốc S03 theo ngày».
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"

import { themeOf } from "@/components/charts/palette"
import { Badge, type BadgeProps } from "@/components/reui/badge"
import { FramePanel } from "@/components/reui/frame"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { fmtInt } from "@/lib/format"
import { NHAN_KET_QUA, ngayNgan, type KetQuaLuat, type OLuat } from "@/lib/ops/quality-luat-danh-ba"

const MAU: Record<KetQuaLuat, BadgeProps["variant"]> = { fail: "destructive-light", warn: "warning-light", skip: "outline", pass: "success-light" }

function Duong({ o }: { o: OLuat }) {
  const config = { so: { label: o.ten, theme: themeOf("opsVolume") } } satisfies ChartConfig
  const data = o.ngay.map((n) => ({ ngay: ngayNgan(n.day), so: n.so }))
  return (
    <ChartContainer config={config} className="aspect-auto h-24 w-full">
      <LineChart accessibilityLayer data={data} margin={{ top: 6, bottom: 6, left: 16, right: 16 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="var(--border)" />
        <XAxis dataKey="ngay" ticks={[...new Set([data[0].ngay, data[data.length - 1].ngay])]} interval={0} height={20} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
        {/* Trục luôn bắt đầu từ 0 vì mức phải về là 0; số toàn 0 thì vạch nằm sát đáy. */}
        <YAxis hide domain={[0, (max: number) => Math.max(max, 1)]} />
        <ReferenceLine y={0} stroke="var(--muted-foreground)" strokeDasharray="4 3" />
        <ChartTooltip
          content={<ChartTooltipContent indicator="dot" formatter={(v) => <span className="tabular-nums">{`${fmtInt(Number(v))} ${o.donVi}`}</span>} />}
        />
        <Line dataKey="so" type="linear" stroke="var(--color-so)" strokeWidth={2} dot={{ r: 2 }} connectNulls={false} isAnimationActive={false} />
      </LineChart>
    </ChartContainer>
  )
}

export function LuatO({ o }: { o: OLuat }) {
  return (
    <FramePanel className="flex min-w-0 flex-col gap-3" data-luat={o.ma}>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex min-h-6 items-center justify-between gap-2">
          <span className="text-muted-foreground text-xs">Luật {o.ma}</span>
          <Badge variant={MAU[o.ketQua]} data-luat-nhan="">{NHAN_KET_QUA[o.ketQua]}</Badge>
        </div>
        <span className="text-sm font-medium">{o.ten}</span>
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-2xl leading-none font-semibold tabular-nums" data-luat-so="">{fmtInt(o.so)}</span>
          {o.so === null ? null : <span className="text-muted-foreground text-xs">{o.donVi}</span>}
        </div>
        <span className="text-muted-foreground text-xs tabular-nums">
          {o.so === null ? `Vì: ${o.lyDo}` : [o.so ? `${fmtInt(o.moi)} mới, ${fmtInt(o.cu)} cũ` : "Không có vi phạm", ...o.phu].join(" · ")}
        </span>
        {o.lapLai ? <span className="text-muted-foreground text-xs">Mốc cũ, mới lập lại ở lượt này: vi phạm đang có tính là cũ{o.moi ? ", trừ loại luôn tính là mới" : ""}.</span> : null}
      </div>
      <Duong o={o} />
      {o.viDu.length ? (
        <div className="text-muted-foreground flex min-w-0 flex-col gap-1 text-xs">
          <span>{o.so !== null && o.so > o.viDu.length ? `Ví dụ, ${o.viDu.length} trong ${fmtInt(o.so)}:` : "Gồm:"}</span>
          <ul className="flex flex-col gap-0.5" data-luat-vi-du="">
            {o.viDu.map((v, i) => (
              <li key={i} className="wrap-anywhere">
                {v.ten}
                {v.moi ? <span className="text-foreground font-medium"> · mới</span> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </FramePanel>
  )
}
