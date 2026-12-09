"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { InfoIcon, LayersIcon, TriangleAlertIcon } from "lucide-react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { demOTut, dongMucGan, loaiCoTin, type MucGan as MucGanData, NGUON_MUC_GAN, NHAN_MUC_GAN, TAT } from "@/lib/do-hang-ngay"
import { fmtInt, fmtPct, fmtVnDate, vnDayStart } from "@/lib/format"
import { LABELS_VI } from "@/lib/vocab.generated"

import { BangMucGan, tenVung } from "./muc-gan-bang"

/**
 * Khung «Mức gắn» (DA14 chi-so-muc-gan) trên /ops/quality: phân bố tin đang rao theo mức gắn sâu nhất, theo nguồn × vùng × loại
 * nhà, kèm cảnh báo ô tụt. Số và cảnh báo do pipeline/do-hang-ngay.mjs tính sẵn (dòng do1-muc-gan); khung chỉ chọn dòng.
 */

const MO_TA = "Mỗi tin một ô — mức sâu nhất gắn được vào danh bạ. Cảnh báo khi tỉ lệ gắn tới một mức trở xuống tụt từ 5 điểm so với trung bình 7 ngày."

/** Số điểm phần trăm, một chữ số thập phân, dấu phẩy kiểu Việt (cùng bộ định dạng với phần trăm). */
const diem = (x: number) => fmtPct(x / 100).replace(/\s*%$/, "")

const tenLoai = (l: string) => (l === TAT ? "Tất cả loại" : (LABELS_VI.property_type as Record<string, string>)[l] ?? l)

/** Chuỗi truy vấn sau khi chọn nguồn (`muc-gan`) hay loại (`muc-gan-loai`): giá trị mặc định thì bỏ khoá; đổi nguồn thì bỏ loại. */
export function thamSoMucGan(hienTai: string, khoa: "muc-gan" | "muc-gan-loai", v: string, macDinh: string): string {
  const p = new URLSearchParams(hienTai)
  if (v === macDinh) p.delete(khoa)
  else p.set(khoa, v)
  if (khoa === "muc-gan") p.delete("muc-gan-loai")
  return p.size ? `?${p}` : ""
}

export function MucGanSkeleton() {
  return (
    <Frame variant="default" spacing="sm" className="w-full" data-muc-gan-loading="">
      <FrameHeader><FrameTitle>Mức gắn</FrameTitle></FrameHeader>
      <FramePanel className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-48 w-full" />
      </FramePanel>
    </Frame>
  )
}

function Trong() {
  return (
    <Empty data-muc-gan-empty="">
      <EmptyHeader>
        <EmptyMedia variant="icon"><LayersIcon aria-hidden="true" /></EmptyMedia>
        <EmptyTitle>Chưa có số mức gắn</EmptyTitle>
        <EmptyDescription>
          Bước đo hằng ngày ghi số này. Chạy tay ở máy thu: <code className="font-mono text-xs">node pipeline/do-hang-ngay.mjs --write</code>
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

export function MucGan({ data, nguon, loai, areaNames = {} }: { data: MucGanData | null; nguon: string; loai: string; areaNames?: Record<string, string> }) {
  const router = useRouter()
  const path = usePathname()
  const params = useSearchParams()
  const chon = (khoa: "muc-gan" | "muc-gan-loai", v: string, macDinh: string) =>
    router.replace(`${path}${thamSoMucGan(params?.toString() ?? "", khoa, v, macDinh)}`, { scroll: false })
  const loais = data ? loaiCoTin(data, nguon) : []
  const bang = data ? dongMucGan(data, nguon, loai) : null
  const canhBao = (data?.canh_bao ?? []).filter((c) => c.nguon === nguon && (loai === TAT || c.loai === loai))
  const nguong = data?.nguong
  const chuaDuNgay = data && !data.khong_doc_duoc && nguong && (data.so_ngay_ls ?? 0) < nguong.ngay_toi_thieu
  return (
    <Frame variant="default" spacing="sm" className="w-full" data-muc-gan="">
      <FrameHeader className="flex flex-col gap-3">
        <div className="flex flex-col gap-0.5">
          <FrameTitle>Mức gắn</FrameTitle>
          <FrameDescription className="text-xs">
            {MO_TA}{data?.ngay ? ` Ngày đo: ${fmtVnDate(vnDayStart(data.ngay))}.` : ""}
          </FrameDescription>
        </div>
        {data ? (
          <div className="flex flex-col gap-2">
            <Tabs value={nguon} onValueChange={(v) => chon("muc-gan", String(v), "S03")} className="min-w-0 max-w-full">
              <TabsList variant="line" className="no-scrollbar relative max-w-full justify-start gap-5 overflow-x-auto">
                {NGUON_MUC_GAN.map((n) => <TabsTrigger key={n} value={n} className="flex-none px-1 text-sm">{n}</TabsTrigger>)}
              </TabsList>
            </Tabs>
            <Tabs value={loai} onValueChange={(v) => chon("muc-gan-loai", String(v), TAT)} className="min-w-0 max-w-full">
              <TabsList className="no-scrollbar max-w-full justify-start overflow-x-auto">
                {[TAT, ...loais.filter((l) => l !== TAT)].map((l) => (
                  <TabsTrigger key={l} value={l} className="flex-none">{tenLoai(l)}</TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>
        ) : null}
      </FrameHeader>
      {!data ? <FramePanel><Trong /></FramePanel> : null}
      {canhBao.length ? (
        <FramePanel>
          <Alert variant="warning" data-muc-gan-canh-bao="">
            <TriangleAlertIcon aria-hidden="true" />
            <AlertTitle>{fmtInt(demOTut(canhBao))} ô tụt</AlertTitle>
            <AlertDescription>
              <p>So với trung bình 7 ngày.</p>
              <ul className="flex flex-col gap-1">
                {canhBao.slice(0, 8).map((c) => (
                  <li key={`${c.vung}|${c.loai}|${c.muc}`} className="tabular-nums">
                    {c.nguon} · {tenVung(c.vung, areaNames)} · {tenLoai(c.loai)} — {NHAN_MUC_GAN[c.muc]} trở xuống {fmtPct(c.hom_nay / 100)} (trung bình 7 ngày {fmtPct(c.tb7 / 100)}, −{diem(c.giam)} điểm)
                  </li>
                ))}
                {canhBao.length > 8 ? <li>và {fmtInt(canhBao.length - 8)} mức tụt khác</li> : null}
              </ul>
            </AlertDescription>
          </Alert>
        </FramePanel>
      ) : null}
      {chuaDuNgay ? (
        <FramePanel>
          <Alert variant="info" data-muc-gan-chua-du-ngay="">
            <InfoIcon aria-hidden="true" />
            <AlertTitle>Chưa đủ ngày để cảnh báo</AlertTitle>
            <AlertDescription>Cảnh báo bật khi có đủ {fmtInt(nguong.ngay_toi_thieu)} ngày số (đang có {fmtInt(data.so_ngay_ls ?? 0)}).</AlertDescription>
          </Alert>
        </FramePanel>
      ) : null}
      {data?.khong_doc_duoc ? (
        <FramePanel>
          <Alert variant="destructive" data-muc-gan-khong-doc-duoc="">
            <TriangleAlertIcon aria-hidden="true" />
            <AlertTitle>Không đọc được chi tiết</AlertTitle>
            <AlertDescription>Có dòng đo mức gắn nhưng chi tiết bị ẩn hoặc hỏng. Đây không phải số tin bằng không.</AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm" onClick={() => router.refresh()}>Thử lại</Button>
            </AlertAction>
          </Alert>
        </FramePanel>
      ) : null}
      {data && bang?.ca ? (
        <FramePanel className="flex flex-col gap-2">
          <BangMucGan ca={bang.ca} vung={bang.vung} canhBao={canhBao} areaNames={areaNames} />
          {nguong ? <p className="text-muted-foreground text-xs">Ô dưới {fmtInt(nguong.tin_toi_thieu)} tin không cảnh báo.</p> : null}
        </FramePanel>
      ) : null}
      {data && !data.khong_doc_duoc && !bang?.ca ? (
        <FramePanel>
          <Empty data-muc-gan-loai-trong="">
            <EmptyHeader>
              <EmptyTitle>{loai === TAT ? `${nguon} không có tin` : `${nguon} không có tin loại «${tenLoai(loai)}»`}</EmptyTitle>
              <EmptyDescription>{loai === TAT ? "Chọn nguồn khác." : "Chọn loại khác, hoặc xem mọi loại."}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              {loai === TAT
                ? <Button variant="outline" size="sm" onClick={() => chon("muc-gan", "S03", "S03")}>Về S03</Button>
                : <Button variant="outline" size="sm" onClick={() => chon("muc-gan-loai", TAT, TAT)}>Tất cả loại</Button>}
            </EmptyContent>
          </Empty>
        </FramePanel>
      ) : null}
    </Frame>
  )
}
