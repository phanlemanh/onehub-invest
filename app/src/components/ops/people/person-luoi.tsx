"use client"

import { useMemo, type ReactNode } from "react"
import { useTable, type ColumnDef } from "@tanstack/react-table"

import { DATA_GRID_VI } from "@/components/insight/insight-grid"
import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"

export type CotLuoi = { id: string; tieuDe: string; rong?: number }
/** Một dòng đã dựng sẵn ở máy chủ: mỗi ô là nội dung React theo `id` của cột. */
export type DongLuoi = { id: string; o: Record<string, ReactNode> }

/**
 * Bảng đọc thuần của hồ sơ một người (khuôn data-grid của /ops/people): phường, dự án, bí danh, liên lạc. Máy chủ dựng ô,
 * bảng vẽ đủ mọi dòng được gửi, cuộn ngang trong khung.
 */
export function PersonLuoi({ cot, dong }: { cot: CotLuoi[]; dong: DongLuoi[] }) {
  const columns = useMemo<ColumnDef<DataGridFeatures, DongLuoi>[]>(
    () =>
      cot.map((c) => ({
        id: c.id,
        header: c.tieuDe,
        cell: ({ row }) => <div className="min-w-0 text-sm wrap-anywhere whitespace-normal">{row.original.o[c.id]}</div>,
        size: c.rong ?? 160,
      })),
    [cot],
  )
  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: dong,
    getRowId: (r) => r.id,
    state: { pagination: { pageIndex: 0, pageSize: Math.max(dong.length, 1) } },
  })
  return (
    <DataGrid table={table} recordCount={dong.length} i18n={DATA_GRID_VI} tableLayout={{ dense: true, width: "auto" }}>
      <DataGridContainer>
        <DataGridScrollArea>
          <DataGridTable />
        </DataGridScrollArea>
      </DataGridContainer>
    </DataGrid>
  )
}
