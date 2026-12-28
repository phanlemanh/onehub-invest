"use client"

import { useMemo } from "react"

import { InsightGrid, type InsightColumn } from "@/components/insight/insight-grid"
import { Badge } from "@/components/reui/badge"
import { RIGHT_COLUMNS, rightLabel, UNDECLARED_LABEL, type RightsRow } from "@/lib/source-rights"

/** Một ô quyền: huy hiệu xanh khi ra mặt công khai, vàng khi sổ chưa khai, viền trơn cho phần dùng bên trong. */
function RightCell({ values }: { values: readonly string[] | null }) {
  if (values === null) return <Badge variant="warning-light">{UNDECLARED_LABEL}</Badge>
  if (values.length === 0) return <span className="text-muted-foreground">—</span>
  const isPublic = values.includes("portal") || values.includes("api")
  return <Badge variant={isPublic ? "success-light" : "outline"}>{rightLabel(values)}</Badge>
}

/** Bảng «Quyền dùng của nguồn» (BT11): chỉ đọc, dựng từ sổ quyền; không có cột tên thật nên hiện được cả trên máy chủ. */
export function RightsTable({ rows }: { rows: RightsRow[] }) {
  const columns = useMemo<InsightColumn<RightsRow>[]>(
    () => [
      { id: "code", accessorKey: "code", header: "Mã", cell: ({ row }) => <span className="font-mono">{row.original.code}</span>, size: 80 },
      {
        id: "role",
        accessorFn: (r) => r.role ?? "",
        header: "Vai trò",
        cell: ({ row }) => (
          <div className="flex flex-col gap-0.5">
            <span>{row.original.role ?? "—"}</span>
            {row.original.rights === null ? <span className="text-muted-foreground text-xs">Không lên cổng, không ra API</span> : null}
          </div>
        ),
        size: 200,
      },
      ...RIGHT_COLUMNS.map<InsightColumn<RightsRow>>(({ kind, label }) => ({
        id: kind,
        header: label,
        cell: ({ row }) => <RightCell values={row.original.rights && row.original.rights[kind]} />,
        size: 150,
      })),
      {
        id: "basis",
        header: "Căn cứ",
        cell: ({ row }) => <span className="text-muted-foreground text-xs">{row.original.basis.join("; ") || "—"}</span>,
        size: 280,
        meta: { cellClassName: "whitespace-normal" },
      },
    ],
    []
  )
  return (
    <InsightGrid
      title="Quyền dùng của nguồn"
      description="Đổi quyền là sửa sổ quyền trong kho và qua người duyệt."
      data={rows}
      columns={columns}
      getRowId={(r) => r.code}
      pageSize={50}
      pinnedLeft={["code"]}
    />
  )
}
