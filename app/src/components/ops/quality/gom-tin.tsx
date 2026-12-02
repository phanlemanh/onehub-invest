import { LayersIcon } from "lucide-react"

import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import type { GomTin, GomTinDong } from "@/lib/ops/gom-tin"
import { fmtInt, fmtVnDate, vnDayStart } from "@/lib/format"

/** Câu khi khối chưa tính (GT7 AC-7) — test ghim nguyên văn. */
export const CAU_CHUA_TINH = "Chưa tính — chờ lượt làm tươi dòng chảy"

const TIEU_DE = "Gom tin S03"
const MO_TA = "30 ngày gần nhất: bài S03 đã vào tin, số tin, bản chữ khác nhau. Bài/tin cao mà bản chữ/tin thấp là đăng lại y nguyên."

const ti = (a: number, b: number) => (b > 0 ? (a / b).toLocaleString("vi-VN", { maximumFractionDigits: 1 }) : "—")

function BangTen({ ten, dong }: { ten: string; dong: GomTinDong[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{ten}</TableHead>
          <TableHead className="text-end">Bài</TableHead>
          <TableHead className="text-end">Tin</TableHead>
          <TableHead className="text-end">Bản chữ</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {dong.map((d, i) => (
          <TableRow key={`${d.ten ?? "?"}-${i}`} data-gom-dong={ten}>
            {/* Tên nhóm/người dài thì xuống dòng thay vì đẩy cột số ra ngoài khung (vòng 2 E8: cột «Bản chữ» bị cắt ở 1440 và 390 px). */}
            <TableCell className={`whitespace-normal break-words ${d.ten ? "" : "text-muted-foreground"}`}>{d.ten ?? "(tên đã che)"}</TableCell>
            <TableCell className="text-end tabular-nums">{fmtInt(d.bai)}</TableCell>
            <TableCell className="text-end tabular-nums">{fmtInt(d.tin)}</TableCell>
            <TableCell className="text-end tabular-nums">{fmtInt(d.banChu)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function GomTinSkeleton() {
  return (
    <Frame variant="default" spacing="sm" className="w-full">
      <FrameHeader><FrameTitle>{TIEU_DE}</FrameTitle></FrameHeader>
      <FramePanel className="flex flex-col gap-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
      </FramePanel>
    </Frame>
  )
}

export function GomTinBang({ gom }: { gom: GomTin | null }) {
  return (
    <Frame variant="default" spacing="sm" className="w-full" data-gom-tin="">
      <FrameHeader>
        <FrameTitle>{TIEU_DE}</FrameTitle>
        <FrameDescription>{MO_TA}</FrameDescription>
      </FrameHeader>
      <FramePanel className="flex flex-col gap-6">
        {gom === null ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon"><LayersIcon aria-hidden="true" /></EmptyMedia>
              <EmptyTitle>{CAU_CHUA_TINH}</EmptyTitle>
              <EmptyDescription>Bảng tính ở bước làm tươi dòng chảy của lượt đồng bộ; lượt kế tiếp sẽ có số.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ngày</TableHead>
                  <TableHead className="text-end">Bài</TableHead>
                  <TableHead className="text-end">Tin</TableHead>
                  <TableHead className="text-end">Bài/tin</TableHead>
                  <TableHead className="text-end">Bản chữ/tin</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...gom.ngay].reverse().map((d) => (
                  <TableRow key={d.ngay} data-gom-dong="ngay">
                    <TableCell className="tabular-nums">{fmtVnDate(vnDayStart(d.ngay))}</TableCell>
                    <TableCell className="text-end tabular-nums">{fmtInt(d.bai)}</TableCell>
                    <TableCell className="text-end tabular-nums">{fmtInt(d.tin)}</TableCell>
                    <TableCell className="text-end tabular-nums">{ti(d.bai, d.tin)}</TableCell>
                    <TableCell className="text-end tabular-nums">{ti(d.banChu, d.tin)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="min-w-0"><BangTen ten="Nhóm" dong={gom.nhom} /></div>
              <div className="min-w-0"><BangTen ten="Người đăng" dong={gom.nguoi} /></div>
            </div>
          </>
        )}
      </FramePanel>
    </Frame>
  )
}
