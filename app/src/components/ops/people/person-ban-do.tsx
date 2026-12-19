"use client"

import dynamic from "next/dynamic"

import type { ChoroplethArea } from "@/components/finder/choropleth-map"
import { Skeleton } from "@/components/ui/skeleton"

// MapLibre chỉ chạy ở trình duyệt: nạp muộn, máy chủ (và bộ test dựng HTML) chỉ thấy khung chờ.
const ChoroplethMap = dynamic(() => import("@/components/finder/choropleth-map").then((m) => m.ChoroplethMap), {
  ssr: false,
  loading: () => <Skeleton className="size-full min-h-72" />,
})

/** Bản đồ tô các phường có hình của một người theo số tin đang rao (Hỏi-1); phường không hình chỉ có ở bảng. */
export function PersonBanDo({ areas }: { areas: ChoroplethArea[] }) {
  return (
    <div className="h-72 w-full min-w-0 overflow-hidden" data-ho-so-ban-do={areas.length}>
      <ChoroplethMap areas={areas} />
    </div>
  )
}
