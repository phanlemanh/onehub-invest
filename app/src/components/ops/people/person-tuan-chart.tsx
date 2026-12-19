"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { themeOf } from "@/components/charts/palette"
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { fmtInt } from "@/lib/format"
import { ngayLich } from "./people-text"

const config = {
  ban: { label: "Tin bán mới", theme: themeOf("kindSale") },
  thue: { label: "Tin thuê mới", theme: themeOf("kindRentLt") },
} satisfies ChartConfig

export type TuanDiem = { tuan: string; moi: number; ban: number; thue: number }

/** Số tin mới theo tuần của người (NG1 `party_activity_weeks`), kèm danh sách ẩn để đọc không cần hình. */
export function PersonTuanChart({ weeks }: { weeks: TuanDiem[] }) {
  return (
    <div className="flex flex-col gap-2">
      <ChartContainer config={config} className="aspect-auto h-48 w-full" aria-hidden="true">
        <BarChart data={weeks} margin={{ left: 0, right: 8, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="tuan" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} tickFormatter={(v: string) => ngayLich(v).slice(5).split("-").reverse().join("/")} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={32} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={(v) => `Tuần từ ${ngayLich(String(v))}`} />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="ban" stackId="a" fill="var(--color-ban)" isAnimationActive={false} />
          <Bar dataKey="thue" stackId="a" fill="var(--color-thue)" isAnimationActive={false} />
        </BarChart>
      </ChartContainer>
      <ul className="sr-only" aria-label="Số tin mới theo tuần">
        {weeks.map((w) => (
          <li key={w.tuan} data-ho-so-tuan={w.tuan}>
            Tuần từ {ngayLich(w.tuan)}: {fmtInt(w.moi)} tin mới, {fmtInt(w.ban)} bán, {fmtInt(w.thue)} thuê
          </li>
        ))}
      </ul>
    </div>
  )
}
