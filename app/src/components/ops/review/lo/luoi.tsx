"use client"

import { useTable, type ColumnDef } from "@tanstack/react-table"

import { DATA_GRID_VI } from "@/components/insight/insight-grid"
import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"

export type Cot<T extends object> = ColumnDef<DataGridFeatures, T>

/** Bảng không phân trang của màn lô: mọi dòng nhận vào đều hiện. Trang mặc định của lưới là 10 dòng, nên cỡ trang phải đặt theo số dòng. */
export function Luoi<T extends object>({ cot, dong, khoa, trong }: { cot: Cot<T>[]; dong: T[]; khoa: (d: T) => string; trong: string }) {
  const table = useTable({ features: dataGridFeatures, columns: cot, data: dong, getRowId: khoa, state: { pagination: { pageIndex: 0, pageSize: Math.max(dong.length, 1) } } })
  return (
    <DataGrid table={table} recordCount={dong.length} i18n={DATA_GRID_VI} tableLayout={{ dense: true, width: "auto" }} emptyMessage={trong}>
      <DataGridContainer>
        <DataGridScrollArea>
          <DataGridTable />
        </DataGridScrollArea>
      </DataGridContainer>
    </DataGrid>
  )
}
