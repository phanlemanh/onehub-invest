"use client"

import { useMemo } from "react"
import Link from "next/link"
import { useTable, type ColumnDef } from "@tanstack/react-table"

import { DATA_GRID_VI } from "@/components/insight/insight-grid"
import { Badge } from "@/components/reui/badge"
import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import { Button } from "@/components/ui/button"
import { fmtCompact, fmtInt, fmtVnDate } from "@/lib/format"
import type { TinDong } from "@/lib/ops/people-ho-so"

const CHUA = <span className="text-muted-foreground">chưa biết</span>
const chu = (v: string | null) => (v ? <span className="text-sm">{v}</span> : CHUA)
const so = (v: number | null, f: (n: number) => string) => (v == null ? CHUA : <span className="text-sm tabular-nums">{f(v)}</span>)

/** Bảng một trang tin của người (khuôn data-grid của /ops/people): tin đang rao mở trang một căn, tin đã nghỉ không mở. */
export function PersonTinBang({ rows }: { rows: TinDong[] }) {
  const columns = useMemo<ColumnDef<DataGridFeatures, TinDong>[]>(
    () => [
      {
        id: "loai",
        header: "Loại",
        cell: ({ row }) =>
          row.original.song ? (
            <Button variant="link" size="xs" className="px-0" nativeButton={false} render={<Link href={`/ops/deals/${row.original.offerId}`} />}>
              {row.original.kindLabel}
            </Button>
          ) : (
            <span className="text-sm">{row.original.kindLabel}</span>
          ),
        size: 90,
      },
      { id: "loaiNha", header: "Loại nhà", cell: ({ row }) => chu(row.original.propertyLabel), size: 110 },
      { id: "gia", header: "Giá", cell: ({ row }) => so(row.original.giaVnd, fmtCompact), size: 100 },
      { id: "m2", header: "m²", cell: ({ row }) => so(row.original.m2, fmtInt), size: 80 },
      { id: "giaM2", header: "Giá/m²", cell: ({ row }) => so(row.original.giaM2, fmtCompact), size: 100 },
      { id: "phuong", header: "Phường", cell: ({ row }) => chu(row.original.phuong), size: 180 },
      { id: "duAn", header: "Dự án", cell: ({ row }) => chu(row.original.duAn), size: 180 },
      {
        id: "trangThai",
        header: "Trạng thái",
        cell: ({ row }) =>
          row.original.song ? <Badge variant="success-light">Đang rao</Badge> : <Badge variant="outline">Đã nghỉ</Badge>,
        size: 110,
      },
      { id: "dau", header: "Lần đầu thấy", cell: ({ row }) => <span className="text-xs tabular-nums">{fmtVnDate(row.original.firstSeen)}</span>, size: 110 },
      { id: "cuoi", header: "Lần cuối thấy", cell: ({ row }) => <span className="text-xs tabular-nums">{fmtVnDate(row.original.lastSeen)}</span>, size: 110 },
    ],
    [],
  )
  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: rows,
    getRowId: (r) => r.offerId,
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
