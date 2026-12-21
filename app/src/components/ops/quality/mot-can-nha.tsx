"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Building2Icon, TriangleAlertIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { LAT_DO, type LatDo } from "@/lib/do-hang-ngay"
import { luatChuaAp, type MotCanNha as MotCanNhaData } from "@/lib/ops/quality-mot-can-nha"

import { BangLat, BangSo, BangTre, cotLat, type DotBienMotCanNha } from "./mot-can-nha-bang"

/**
 * Khối «Một Căn Nhà» (DO2) trên /ops/quality, dưới «Làm giàu»: gắn đúng theo mức (căn, trục, toà), tách nhầm, gộp nhầm — tuần này
 * so tuần trước, cận Wilson — và độ trễ ngừng rao mỗi nguồn. Lát dùng chung `?lat-do=`; lát Toà thêm bảng phụ theo trục. Số tính sẵn
 * ở pipeline/do-mot-can-nha.mjs.
 */

const MO_TA = "Độ đúng của việc gắn tin vào căn, tách và gộp căn, độ trễ ghi nhận tin nghỉ."

export function MotCanNhaSkeleton() {
  return (
    <Frame variant="default" spacing="sm" className="w-full" data-do2-loading="">
      <FrameHeader><FrameTitle>Một Căn Nhà</FrameTitle></FrameHeader>
      <FramePanel className="flex flex-col gap-2" role="status" aria-label="Đang tải số Một Căn Nhà">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
      </FramePanel>
    </Frame>
  )
}

function TrongMotCanNha() {
  return (
    <Empty data-do2-empty="">
      <EmptyHeader>
        <EmptyMedia variant="icon"><Building2Icon aria-hidden="true" /></EmptyMedia>
        <EmptyTitle>Chưa có số đo Một Căn Nhà</EmptyTitle>
        <EmptyDescription>
          Bước đo chạy trong chạy đêm. Chạy tay ở máy thu: <code className="font-mono text-xs">node pipeline/do-hang-ngay.mjs --write</code>
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

export function MotCanNha({ data, lat, areaNames = {}, dotBien }: {
  data: MotCanNhaData | null; lat: LatDo; areaNames?: Record<string, string>; dotBien?: DotBienMotCanNha
}) {
  const router = useRouter()
  const path = usePathname()
  const params = useSearchParams()
  const chonLat = (v: string) => {
    const p = new URLSearchParams(params?.toString())
    if (v === "tong") p.delete("lat-do")
    else p.set("lat-do", v)
    router.replace(`${path}${p.size ? `?${p}` : ""}`, { scroll: false })
  }
  const chieu = lat === "tong" ? null : lat
  const nhan = LAT_DO.find((l) => l.value === lat)?.label ?? ""
  const cot = data ? cotLat(data) : []
  const cotTruc = data
    ? [{ id: "mau", ten: "Mẫu soát", lat: cot[0].lat }, { id: "dung", ten: "Gắn đúng", lat: cot[1].lat }]
    : []
  return (
    <Frame variant="default" spacing="sm" className="w-full" data-do2="">
      <FrameHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <FrameTitle>Một Căn Nhà</FrameTitle>
          <FrameDescription className="text-xs">{data ? `${MO_TA} Ngày đo ${data.ngay}.` : MO_TA}</FrameDescription>
        </div>
        <Tabs value={lat} onValueChange={(v) => chonLat(String(v))} className="min-w-0 max-w-full">
          <TabsList variant="line" className="no-scrollbar relative max-w-full justify-start gap-5 overflow-x-auto">
            {LAT_DO.map((l) => (
              <TabsTrigger key={l.value} value={l.value} className="flex-none px-1 text-sm">{l.label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </FrameHeader>
      {!data ? <FramePanel><TrongMotCanNha /></FramePanel> : null}
      {data && luatChuaAp(data) ? (
        <FramePanel>
          <Alert variant="warning" data-do2-luat-v6="">
            <TriangleAlertIcon aria-hidden="true" />
            <AlertTitle>Luật ngừng rao chưa chạy</AlertTitle>
            <AlertDescription>
              Máy thu chưa có luật ghi ngừng rao cho tin không thấy lại; số tồn đọng là trần trên của độ trễ.
            </AlertDescription>
          </Alert>
        </FramePanel>
      ) : null}
      {data && !chieu ? (
        <>
          <BangSo m={data} dotBien={dotBien} />
          <BangTre m={data} />
        </>
      ) : null}
      {data && chieu ? <BangLat cot={cot} chieu={chieu} nhan={nhan} areaNames={areaNames} bang="do2-lat" /> : null}
      {data && chieu === "toa" ? <BangLat cot={cotTruc} chieu="truc" nhan="Trục" areaNames={areaNames} bang="do2-lat-truc" /> : null}
    </Frame>
  )
}
