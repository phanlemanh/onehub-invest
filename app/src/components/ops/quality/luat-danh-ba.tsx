"use client"

// LC3 khối «Luật cấu trúc danh bạ» của /ops/quality: mỗi luật một ô, đo một lần mỗi ngày. Số tính sẵn ở pipeline/do-luat-danh-ba.mjs; tệp này chỉ vẽ.
import type { ReactNode } from "react"
import { useRouter } from "next/navigation"
import { CircleAlertIcon, ListChecksIcon, RotateCwIcon, TriangleAlertIcon } from "lucide-react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { fmtInt } from "@/lib/format"
import { NHAN_KET_QUA, ngayNgan, type KetQuaLuat, type LuatDanhBa as DuLieu, type LuatDanhBaKetQua, type OLuat } from "@/lib/ops/quality-luat-danh-ba"

import { LuatO } from "./luat-danh-ba-o"

const TIEU_DE = "Luật cấu trúc danh bạ"
const LUOI = "grid grid-cols-1 gap-1 md:grid-cols-2 xl:grid-cols-4"

function moTa({ o, ngayDo }: DuLieu): string {
  const dem = (k: KetQuaLuat) => o.filter((x) => x.ketQua === k).length
  const phan = (["fail", "warn", "skip", "pass"] as const).filter(dem).map((k) => `${dem(k)} ${NHAN_KET_QUA[k].toLowerCase()}`)
  return `${o.length} luật: ${phan.join(", ")} · đo ngày ${ngayNgan(ngayDo!)}, ngày theo giờ VN`
}

function Khung({ moTa, children }: { moTa: string; children: ReactNode }) {
  return (
    <Frame id="luat-danh-ba" className="w-full min-w-0 scroll-mt-4" data-luat-danh-ba="">
      <FrameHeader className="flex flex-col gap-0.5">
        <FrameTitle role="heading" aria-level={3}>{TIEU_DE}</FrameTitle>
        <FrameDescription>{moTa}</FrameDescription>
      </FrameHeader>
      {children}
    </Frame>
  )
}

/** Bảng ẩn: trình đọc màn hình đọc được số từng ngày. `sr-only` ở thẻ bọc, không ở bảng (xem milestone-trend.tsx). */
function BangNgay({ o }: { o: OLuat[] }) {
  return (
    <div className="sr-only">
      {/* eslint-disable-next-line onehub-ui/no-raw-table -- bảng chỉ cho trình đọc màn hình, không hiện trên màn nên không cần data-grid */}
      <table>
        <caption>{TIEU_DE}: số vi phạm theo ngày</caption>
        <thead>
          <tr>
            <th scope="col">Ngày</th>
            {o.map((x) => <th key={x.ma} scope="col">{x.ten}</th>)}
          </tr>
        </thead>
        <tbody>
          {o[0].ngay.map((n, i) => (
            <tr key={n.day}>
              <th scope="row">{ngayNgan(n.day)}</th>
              {o.map((x) => <td key={x.ma}>{x.ngay[i].so === null ? "Không có số" : fmtInt(x.ngay[i].so)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function LuatDanhBa({ ketQua }: { ketQua: LuatDanhBaKetQua }) {
  const router = useRouter()
  const taiLai = (nhan: string) => (
    <Button type="button" variant="outline" size="sm" onClick={() => router.refresh()}>
      <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
      {nhan}
    </Button>
  )
  if (!ketQua.ok)
    return (
      <Khung moTa="Mỗi ngày đếm chỗ danh bạ dự án, phân khu, toà trái luật.">
        <FramePanel>
          <Alert variant="destructive">
            <CircleAlertIcon aria-hidden="true" />
            <AlertTitle>Không đọc được kết quả kiểm luật danh bạ</AlertTitle>
            <AlertDescription>Thử lại sau giây lát; nếu vẫn lỗi, kiểm cơ sở dữ liệu của máy này.</AlertDescription>
            <AlertAction>{taiLai("Thử lại")}</AlertAction>
          </Alert>
        </FramePanel>
      </Khung>
    )
  const { data } = ketQua
  if (!data.ngayDo)
    return (
      <Khung moTa="Mỗi ngày đếm chỗ danh bạ dự án, phân khu, toà trái luật.">
        <FramePanel>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><ListChecksIcon aria-hidden="true" /></EmptyMedia>
              <EmptyTitle>Chưa có số</EmptyTitle>
              <EmptyDescription>Bước đo chạy mỗi ngày từ 06:00 ở máy thu. Số hiện sau lượt đo đầu tiên.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>{taiLai("Tải lại")}</EmptyContent>
          </Empty>
        </FramePanel>
      </Khung>
    )
  return (
    <Khung moTa={moTa(data)}>
      {data.chuaDoTu ? (
        <FramePanel>
          <Alert variant="warning">
            <TriangleAlertIcon aria-hidden="true" />
            <AlertTitle>Chưa đo từ ngày {ngayNgan(data.chuaDoTu)}</AlertTitle>
            <AlertDescription>Số dưới đây là của lần đo ngày {ngayNgan(data.ngayDo)}. Kiểm bước đo ở nhật ký làm giàu trên máy thu.</AlertDescription>
          </Alert>
        </FramePanel>
      ) : null}
      <FramePanel className="text-muted-foreground text-xs">
        Vạch đứt là mức phải về: 0. Ngày không đo được để hở. «Cũ» là vi phạm đã có từ lần đo đầu; có vi phạm mới thì luật không đạt.
      </FramePanel>
      <div className={LUOI}>
        {data.o.map((x) => <LuatO key={x.ma} o={x} />)}
      </div>
      <BangNgay o={data.o} />
    </Khung>
  )
}

export function LuatDanhBaSkeleton() {
  return (
    <Khung moTa="Đang tải kết quả kiểm luật danh bạ">
      <div className={LUOI} role="status" aria-label="Đang tải luật cấu trúc danh bạ">
        {Array.from({ length: 8 }, (_, i) => (
          <FramePanel key={i} className="flex min-w-0 flex-col gap-3" data-luat-khung="">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-4 w-32" />
          </FramePanel>
        ))}
      </div>
    </Khung>
  )
}
