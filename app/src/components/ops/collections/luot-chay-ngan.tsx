"use client"

// Ngăn từng lượt của một tác vụ, khuôn job-sheet của @reui/solution-dev-ops-1 rút còn phần chỉ đọc: đầu ngăn, lưới lượt có tab.
import { useMemo, useState } from "react"

import { InsightGrid, type InsightColumn } from "@/components/insight/insight-grid"
import { Badge } from "@/components/reui/badge"
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { fmtInt } from "@/lib/format"
import { chuBuoc, chuChay, chuLuc, chuThoiLuong, demKetQua, type KetQuaLuot, type LuotChay, type TacVuChay } from "@/lib/luot-chay"
import { sourceLabel, type SourceRoles } from "@/lib/source-labels"

import { KET_QUA } from "./luot-chay"

const chuHoa = (c: string | null) => (c ? c[0].toUpperCase() + c.slice(1) : null)

type Loc = "tat-ca" | KetQuaLuot

function Than({ t, roles }: { t: TacVuChay; roles: SourceRoles }) {
  const [loc, setLoc] = useState<Loc>("tat-ca")
  const dem = (Object.keys(KET_QUA) as KetQuaLuot[]).map((k) => ({ k, n: demKetQua(t, k) })).filter((x) => x.n > 0)
  const thay = useMemo(() => (loc === "tat-ca" ? t.luot : t.luot.filter((l) => l.ketQua === loc)), [t, loc])
  const columns = useMemo<InsightColumn<LuotChay>[]>(
    () => [
      { id: "luc", accessorKey: "luc", header: ({ column }) => <DataGridColumnHeader title="Bắt đầu" column={column} />, cell: ({ row }) => <span className="tabular-nums">{chuLuc(row.original.luc)}</span>, size: 120, enableSorting: true },
      {
        id: "ket-qua",
        accessorKey: "ketQua",
        header: "Kết quả",
        cell: ({ row: { original: l } }) => (
          <div className="flex max-w-40 flex-col items-start gap-1 whitespace-normal sm:max-w-none">
            <Badge variant={KET_QUA[l.ketQua].variant}>{KET_QUA[l.ketQua].label}</Badge>
            {l.ketQua === "failed" || l.ketQua === "incomplete" ? (
              <span className="text-muted-foreground text-xs">
                {l.ketQua === "failed" ? "Ở" : "Sau"} {chuBuoc(l)}
                {l.ma === null ? "" : `, mã thoát ${l.ma}`}
              </span>
            ) : null}
            {l.chay ? <span className="text-muted-foreground text-xs">{chuHoa(chuChay(l))}</span> : null}
          </div>
        ),
        size: 240,
      },
      { id: "giay", accessorKey: "giay", header: ({ column }) => <DataGridColumnHeader title="Thời lượng" column={column} />, cell: ({ row }) => <span className="tabular-nums">{chuThoiLuong(row.original.giay)}</span>, size: 130, enableSorting: true },
    ],
    [],
  )
  return (
    <>
      <SheetHeader className="gap-3 border-b pb-0">
        <div className="flex flex-col gap-0.5 pe-8">
          <SheetTitle>{t.ten}</SheetTitle>
          <SheetDescription className="text-xs tabular-nums">
            {t.nguon ? sourceLabel(t.nguon, roles) : "Hệ thống"} · {fmtInt(t.luot.length)} lượt trong 7 ngày · {fmtInt(t.tongBuoc)} bước khi chạy đủ
          </SheetDescription>
        </div>
        <Tabs value={loc} onValueChange={(v) => setLoc(v as Loc)}>
          <TabsList variant="line" className="no-scrollbar max-w-full justify-start gap-5 overflow-x-auto">
            <TabsTrigger value="tat-ca" className="flex-none gap-1.5 px-1 text-sm">Tất cả <Badge variant="outline" radius="full">{fmtInt(t.luot.length)}</Badge></TabsTrigger>
            {dem.map(({ k, n }) => (
              <TabsTrigger key={k} value={k} className="flex-none gap-1.5 px-1 text-sm">{KET_QUA[k].label} <Badge variant="outline" radius="full">{fmtInt(n)}</Badge></TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </SheetHeader>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <InsightGrid key={loc} title="Từng lượt" description="Mới nhất trước, giờ Việt Nam" data={thay} columns={columns} getRowId={(l) => l.khoa} pageSize={25} />
      </div>
    </>
  )
}

export function LuotChayNgan({ t, roles, onOpenChange }: { t: TacVuChay | null; roles: SourceRoles; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={t !== null} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
        {t ? <Than key={t.id} t={t} roles={roles} /> : null}
      </SheetContent>
    </Sheet>
  )
}
