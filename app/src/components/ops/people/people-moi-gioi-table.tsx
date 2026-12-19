"use client"

import { useMemo } from "react"
import Link from "next/link"
import { useTable, type ColumnDef } from "@tanstack/react-table"

import { DATA_GRID_VI } from "@/components/insight/insight-grid"
import { Badge } from "@/components/reui/badge"
import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
  type DataGridFeatures,
} from "@/components/reui/data-grid/data-grid"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { fmtInt, fmtVnDate } from "@/lib/format"

import { AN_VOI_VIEWER, CHUA_BIET, CHUA_CO_SO, chuDiem, NHAN_SO, type HangMoiGioi } from "./people-text"

const ChuaBiet = () => <span className="text-muted-foreground text-xs">{CHUA_BIET}</span>
const An = () => <span className="text-muted-foreground text-xs">{AN_VOI_VIEWER}</span>
const So = ({ v }: { v: number | null }) => (v == null ? <ChuaBiet /> : <span className="text-sm tabular-nums">{fmtInt(v)}</span>)
const Chu = ({ v }: { v: string | null }) => (v ? <span className="text-sm text-pretty">{v}</span> : <ChuaBiet />)

/** Ô số chính: số gọi được kèm nhãn mức; không số thì «chưa có số» (NG1 nói vậy) hay «chưa biết». */
function SoChinh({ r }: { r: HangMoiGioi }) {
  if (r.an) return <An />
  if (!r.sdt) return r.mucLienHe === "khong" ? <Badge variant="outline">{CHUA_CO_SO}</Badge> : <ChuaBiet />
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      {r.tel ? (
        <Button variant="link" size="xs" className="justify-start px-0 tabular-nums" nativeButton={false} render={<a href={r.tel} />}>
          <span translate="no">{r.sdt}</span>
        </Button>
      ) : (
        <span className="text-muted-foreground font-mono text-xs" translate="no">{r.sdt}</span>
      )}
      {r.sdtMuc && (
        <Badge variant={r.sdtMuc === "xac_minh" ? "success-light" : "info-light"} data-people-muc-so={r.sdtMuc}>
          {NHAN_SO[r.sdtMuc]}
        </Badge>
      )}
    </div>
  )
}

/** Ô điểm: ba chữ số, lời giải thích ở tooltip và ở chữ ẩn cho trình đọc; xếp theo khu thì kèm điểm theo khu. */
function Diem({ r }: { r: HangMoiGioi }) {
  if (r.diem == null) return <ChuaBiet />
  return (
    <div className="flex flex-col items-end gap-0.5" data-people-diem="">
      <Tooltip>
        <TooltipTrigger render={<span className="text-sm tabular-nums underline decoration-dotted underline-offset-4" />}>
          {chuDiem(r.diem)}
        </TooltipTrigger>
        {r.loiGiai && <TooltipContent className="max-w-72 text-pretty">{r.loiGiai}</TooltipContent>}
      </Tooltip>
      {r.diemTheoKhu != null && <span className="text-muted-foreground text-xs tabular-nums">theo khu {chuDiem(r.diemTheoKhu)}</span>}
      {r.loiGiai && <span className="sr-only" data-people-loi-giai="">{r.loiGiai}</span>}
    </div>
  )
}

/**
 * Bảng một trang của danh sách môi giới (NG3, khuôn data-grid của `people-table.tsx`): máy chủ đã lọc, xếp và chia 100 người;
 * bảng giữ nguyên thứ tự `rows`, không sắp lại. Bấm tên mở sheet xem nhanh qua `?person=` (`hrefNguoi`). Không có cột điểm
 * khi `coDiem` tắt (vai Người xem).
 */
export function PeopleMoiGioiTable({
  rows,
  coDiem,
  hrefNguoi,
}: {
  rows: HangMoiGioi[]
  coDiem: boolean
  hrefNguoi: (partyKey: string) => string
}) {
  const columns = useMemo<ColumnDef<DataGridFeatures, HangMoiGioi>[]>(
    () => [
      {
        id: "nguoi",
        header: "Người",
        cell: ({ row: { original: r } }) => (
          <div className="flex min-w-0 flex-col items-start gap-0.5">
            <Button
              variant="link"
              size="xs"
              className="max-w-full justify-start px-0"
              nativeButton={false}
              render={<Link href={hrefNguoi(r.partyKey)} scroll={false} data-people-mo={r.partyKey} />}
            >
              {!r.an && r.ten ? (
                <span className="truncate">{r.ten}</span>
              ) : (
                <span className="truncate font-mono" translate="no">{r.partyKey}</span>
              )}
            </Button>
            {r.an ? <An /> : r.ten ? (
              <span className="text-muted-foreground max-w-full truncate font-mono text-xs" translate="no">{r.partyKey}</span>
            ) : <ChuaBiet />}
          </div>
        ),
        size: 240,
        meta: { autoSize: true },
      },
      { id: "so", header: "Số chính", cell: ({ row }) => <SoChinh r={row.original} />, size: 170 },
      {
        id: "source",
        header: "Nguồn",
        cell: ({ row }) => <span className="text-sm" translate="no">{row.original.source}</span>,
        size: 72,
      },
      { id: "khu", header: "Khu chính", cell: ({ row }) => <Chu v={row.original.khuChinh} />, size: 160 },
      { id: "duAn", header: "Dự án chính", cell: ({ row }) => <Chu v={row.original.duAnChinh} />, size: 180 },
      { id: "tinSong", header: "Tin sống", cell: ({ row }) => <So v={row.original.tinSong} />, size: 88 },
      { id: "tinMoi", header: "Tin mới 30 ngày", cell: ({ row }) => <So v={row.original.tinMoi30} />, size: 120 },
      {
        id: "lanCuoi",
        header: "Lần cuối thấy",
        cell: ({ row }) =>
          row.original.lanCuoi ? <span className="text-sm tabular-nums">{fmtVnDate(row.original.lanCuoi)}</span> : <ChuaBiet />,
        size: 120,
      },
      ...(coDiem
        ? [
            {
              id: "diem",
              header: "Điểm tiềm năng",
              cell: ({ row }) => <Diem r={row.original} />,
              size: 130,
              meta: { headerClassName: "text-end", cellClassName: "text-end" },
            } satisfies ColumnDef<DataGridFeatures, HangMoiGioi>,
          ]
        : []),
    ],
    [coDiem, hrefNguoi],
  )

  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: rows,
    getRowId: (r) => r.partyKey,
    // Máy chủ đã chia trang; bảng vẽ đủ hàng được gửi, không cắt ở 10 hàng mặc định.
    state: { pagination: { pageIndex: 0, pageSize: Math.max(rows.length, 1) } },
  })

  return (
    <DataGrid table={table} recordCount={rows.length} i18n={DATA_GRID_VI} tableLayout={{ dense: true, width: "auto" }}>
      <DataGridContainer>
        <DataGridScrollArea>
          <DataGridTable />
        </DataGridScrollArea>
      </DataGridContainer>
    </DataGrid>
  )
}
