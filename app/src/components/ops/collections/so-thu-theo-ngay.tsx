"use client"

// BT34 khối «Số thu theo ngày»: mỗi nguồn đang thu một hàng hai hình (hướng A, Mạnh duyệt 26/12). Dùng ở trang Thu thập (mọi nguồn trừ S02) và ở trang
// Chất lượng (chỉ S02, luật 5). Khung theo @reui/solution-dev-ops-6 như các khối khác của trang.
import { useState } from "react"
import { ChartColumnIcon, CircleAlertIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react"

import { swatchOf } from "@/components/charts/palette"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SO_NGAY, TEN_KET_LUAN, ngayNgan, type KetLuan, type SoThu, type SoThuKetQua } from "@/lib/so-thu-theo-ngay"
import type { SourceRoles } from "@/lib/source-labels"
import { cn } from "@/lib/utils"

import { SectionHeader } from "./section"
import { DauNho } from "./so-thu-dau"
import { SoThuNguon } from "./so-thu-nguon"

const TIEU_DE = "Số thu theo ngày"
const KHOANG = [14, 30, SO_NGAY]

function moTa({ nguon, ngayDo }: SoThu): string {
  const lech = nguon.filter((n) => n.nhan?.some((x) => x.verdict === "lech")).length
  return `${nguon.length} nguồn đang thu · ${lech ? `${lech} nguồn đang lệch` : "không nguồn nào lệch"} · đo ngày ${ngayNgan(ngayDo!)}, ngày theo giờ VN`
}

function ChuGiai() {
  const muc = "flex items-center gap-1.5"
  return (
    <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs" data-so-thu-chu-giai="">
      <span className={muc}><span aria-hidden="true" className={cn("size-2.5 rounded-full", swatchOf("opsVolume"))} />số thu</span>
      <span className={muc}><span aria-hidden="true" className={cn("h-0.5 w-4", swatchOf("opsVolumeRaw"))} />số đo của chuẩn «đủ»</span>
      <span className={muc}><span aria-hidden="true" className="border-foreground w-4 border-t border-dashed" />mức đã duyệt</span>
      {(Object.keys(TEN_KET_LUAN) as KetLuan[]).map((v) => <span key={v} className={muc}><DauNho v={v} />{TEN_KET_LUAN[v]}</span>)}
      <span className={muc}><span aria-hidden="true" className="font-semibold">?</span>không đọc được số mục</span>
      <span>để trống: không có số</span>
    </div>
  )
}

function Loi() {
  return (
    <FramePanel>
      <Alert variant="destructive" data-so-thu-loi="">
        <CircleAlertIcon aria-hidden="true" />
        <AlertTitle>Không đọc được số thu theo ngày</AlertTitle>
        <AlertDescription>Thử lại sau giây lát; nếu vẫn lỗi, kiểm cơ sở dữ liệu của máy này.</AlertDescription>
        <AlertAction>
          {/* Tải lại cả trang như khối «Nguồn kho»: lỗi đọc nằm ở máy chủ. */}
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
            Thử lại
          </Button>
        </AlertAction>
      </Alert>
    </FramePanel>
  )
}

/** `dung`: bước đo vẫn chạy mà không nguồn nào của trang có dòng ở ngày đo mới nhất. */
function Trong({ dung = false }: { dung?: boolean }) {
  return (
    <FramePanel>
      <Empty data-so-thu-trong={dung ? "dung" : ""}>
        <EmptyHeader>
          <EmptyMedia variant="icon"><ChartColumnIcon aria-hidden="true" /></EmptyMedia>
          <EmptyTitle>{dung ? "Nguồn đang tạm dừng" : "Chưa có số"}</EmptyTitle>
          <EmptyDescription>{dung ? "Hình hiện lại ở lượt đo đầu tiên sau khi nguồn thu tiếp." : "Bước đo chạy mỗi ngày từ 11:00 ở máy thu. Số hiện sau lượt đo đầu tiên."}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </FramePanel>
  )
}

function DungDo({ ngayDo, tu }: { ngayDo: string; tu: string }) {
  return (
    <FramePanel>
      <Alert variant="warning" data-so-thu-dung-do="">
        <TriangleAlertIcon aria-hidden="true" />
        <AlertTitle>Chưa đo từ ngày {ngayNgan(tu)}</AlertTitle>
        <AlertDescription>Hình dưới dừng ở lần đo ngày {ngayNgan(ngayDo)}. Kiểm bước đo ở khối «Lượt chạy 7 ngày» trên máy thu.</AlertDescription>
      </Alert>
    </FramePanel>
  )
}

export function SoThuTheoNgay({ ketQua, roles = {}, ghiChuS02 = false }: { ketQua: SoThuKetQua; roles?: SourceRoles; ghiChuS02?: boolean }) {
  const [soNgay, setSoNgay] = useState(SO_NGAY)
  const data = ketQua.ok ? ketQua.data : null
  const ngayDo = data?.nguon.length ? data.ngayDo : null
  return (
    <Frame id="so-thu" spacing="default" className="w-full min-w-0 scroll-mt-4" data-so-thu="">
      <SectionHeader title={TIEU_DE} description={data && ngayDo ? moTa(data) : "Mỗi nguồn đang thu: số thu mỗi ngày, mức phải có, và chuẩn nào lệch."}>
        {ngayDo ? (
          <ToggleGroup multiple={false} value={[String(soNgay)]} onValueChange={(v: string[]) => { if (v[0]) setSoNgay(Number(v[0])) }} variant="outline" size="sm" spacing={0} aria-label="Khoảng ngày">
            {KHOANG.map((k) => <ToggleGroupItem key={k} value={String(k)} className="text-muted-foreground data-pressed:text-foreground">{k} ngày</ToggleGroupItem>)}
          </ToggleGroup>
        ) : null}
      </SectionHeader>
      {!ketQua.ok ? <Loi /> : !data || !ngayDo ? <Trong dung={Boolean(data?.ngayDo)} /> : (
        <>
          {data.chuaDoTu ? <DungDo ngayDo={ngayDo} tu={data.chuaDoTu} /> : null}
          <FramePanel><ChuGiai /></FramePanel>
          {data.nguon.map((n) => <SoThuNguon key={n.code} nguon={n} soNgay={soNgay} ngayDo={ngayDo} roles={roles} />)}
        </>
      )}
      {ghiChuS02 ? <FramePanel className="text-muted-foreground text-xs">Số thu của S02 xem ở trang Chất lượng.</FramePanel> : null}
    </Frame>
  )
}

export function SoThuTheoNgaySkeleton() {
  return (
    <Frame spacing="default" className="w-full min-w-0" data-so-thu-dang-tai="">
      <SectionHeader title={TIEU_DE} description="Đang tải số thu theo ngày" />
      <FramePanel className="grid grid-cols-1 gap-6 lg:grid-cols-2" role="status" aria-label="Đang tải số thu theo ngày">
        <Skeleton className="h-50 w-full" />
        <Skeleton className="h-50 w-full" />
      </FramePanel>
    </Frame>
  )
}
