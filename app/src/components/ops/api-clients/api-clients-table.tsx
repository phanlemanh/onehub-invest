"use client"

import { useMemo } from "react"
import { useTable, type ColumnDef } from "@tanstack/react-table"

import { DATA_GRID_VI } from "@/components/insight/insight-grid"
import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import { Badge } from "@/components/reui/badge"
import { Button } from "@/components/ui/button"
import { fmtInt } from "@/lib/format"
import type { KhachHang } from "@/lib/khach-api"

import { NHAN_LOAI, NHAN_TRANG_THAI_KHACH } from "./api-clients-text"

const Trong = () => <span className="text-muted-foreground text-sm">—</span>

/** Bảng khách API (khuôn data-grid của /ops/group-cards): mỗi khách một hàng, mới tạo đứng đầu (máy chủ đã xếp). */
export function ApiClientsTable({ rows, onOpen }: { rows: KhachHang[]; onOpen: (id: string) => void }) {
  const columns = useMemo<ColumnDef<DataGridFeatures, KhachHang>[]>(
    () => [
      {
        id: "khach",
        header: "Khách",
        cell: ({ row }) => (
          <div className="flex min-w-0 flex-col gap-0.5" data-client-id={row.original.id}>
            <span className="text-sm font-medium wrap-anywhere">{row.original.orgName}</span>
            <span className="text-muted-foreground text-xs">{NHAN_LOAI[row.original.kind]}</span>
          </div>
        ),
        size: 240,
        meta: { autoSize: true },
      },
      {
        id: "trangThai",
        header: "Trạng thái",
        cell: ({ row }) => {
          const n = NHAN_TRANG_THAI_KHACH[row.original.status]
          return <Badge variant={n.variant}>{n.label}</Badge>
        },
        size: 110,
      },
      {
        id: "lop",
        header: "Lớp dữ liệu",
        cell: ({ row }) => (row.original.layers ? <span className="text-sm tabular-nums">{row.original.layers.join(" · ")}</span> : <Trong />),
        size: 150,
      },
      {
        id: "khoa",
        header: "Khoá còn dùng",
        cell: ({ row }) => <span className="text-sm tabular-nums">{fmtInt(row.original.keys.filter((k) => k.trangThai === "dung").length)}</span>,
        size: 110,
      },
      {
        id: "luot",
        header: "Lượt gọi hôm nay",
        cell: ({ row }) =>
          row.original.dailyCallQuota == null ? (
            <Trong />
          ) : (
            <span className="text-sm tabular-nums" data-luot-hom-nay="">
              {fmtInt(row.original.callsToday)} / {fmtInt(row.original.dailyCallQuota)}
            </span>
          ),
        size: 150,
      },
      {
        id: "lienHe",
        header: "Tin có liên hệ",
        cell: ({ row }) => <span className="text-sm tabular-nums">{fmtInt(row.original.contactToday)}</span>,
        size: 110,
      },
      {
        id: "mo",
        header: "",
        cell: ({ row }) => (
          <Button size="sm" variant="outline" onClick={() => onOpen(row.original.id)}>
            Chi tiết
          </Button>
        ),
        size: 100,
      },
    ],
    [onOpen],
  )
  const table = useTable({
    features: dataGridFeatures,
    columns,
    data: rows,
    getRowId: (r) => r.id,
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
