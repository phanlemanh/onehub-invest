import { LayersIcon } from "lucide-react"

import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { fmtInt } from "@/lib/format"
import { chuTiLe, type DongTuan } from "@/lib/ops/quality-gom-mu"

/**
 * Khối «Gom tin S03 — thước tuần» (GT4) trên /ops/quality, dưới «Làm giàu»: mỗi tuần ISO một hàng — tỉ lệ gộp nhầm, tách nhầm
 * (k/n, %, cận Wilson 95%) khi so cách gom của luật với Haiku gom mù một mẫu bản chữ, số thẻ cặp lệch, số đã duyệt «cùng căn».
 */
const TIEU_DE = "Gom tin S03 — thước tuần"
const MO_TA = "Mỗi tuần Haiku gom mù một mẫu bài S03; so với cách luật đang gom. Cặp lệch thành thẻ trên trang Duyệt."
const LENH = "cd agent && node --env-file=../.env --import tsx scripts/gom-mu-s03.ts"

export function GomMuSkeleton() {
  return (
    <Frame variant="default" spacing="sm" className="w-full" data-gom-mu-loading="">
      <FrameHeader><FrameTitle>{TIEU_DE}</FrameTitle></FrameHeader>
      <FramePanel className="flex flex-col gap-2" role="status" aria-label="Đang tải thước gom tuần">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
      </FramePanel>
    </Frame>
  )
}

function TrongGomMu() {
  return (
    <Empty data-gom-mu-empty="">
      <EmptyHeader>
        <EmptyMedia variant="icon"><LayersIcon aria-hidden="true" /></EmptyMedia>
        <EmptyTitle>Chưa có lượt tuần nào</EmptyTitle>
        <EmptyDescription>
          Lượt chạy sau bước đọc gộp đêm, mỗi tuần một lần. Chạy tay ở máy thu: <code className="font-mono text-xs">{LENH}</code>
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

export function GomMu({ data }: { data: DongTuan[] }) {
  return (
    <Frame variant="default" spacing="sm" className="w-full" data-gom-mu="">
      <FrameHeader className="flex flex-col gap-0.5">
        <FrameTitle>{TIEU_DE}</FrameTitle>
        <FrameDescription className="text-xs">{MO_TA}</FrameDescription>
      </FrameHeader>
      <FramePanel>
        {!data.length ? <TrongGomMu /> : (
          <Table data-gom-mu-bang="">
            <TableHeader>
              <TableRow>
                <TableHead>Tuần</TableHead>
                <TableHead>Gộp nhầm</TableHead>
                <TableHead>Tách nhầm</TableHead>
                <TableHead className="text-right">Thẻ lệch</TableHead>
                <TableHead className="text-right">Đã duyệt cùng căn</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((d) => (
                <TableRow key={d.tuan} data-gom-mu-tuan={d.tuan}>
                  <TableCell className="font-mono text-sm">{d.tuan}</TableCell>
                  <TableCell className="text-sm tabular-nums">{chuTiLe(d.gopNham)}</TableCell>
                  <TableCell className="text-sm tabular-nums">{chuTiLe(d.tachNham)}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{fmtInt(d.soThe)}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{fmtInt(d.cungCan)} / {fmtInt(d.daDuyet)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </FramePanel>
    </Frame>
  )
}
