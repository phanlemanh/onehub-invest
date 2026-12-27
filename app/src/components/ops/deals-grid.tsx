"use client"

import { useId, useMemo, useState, useSyncExternalStore, useTransition } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useTable, type ColumnDef, type PaginationState, type SortingState } from "@tanstack/react-table"
import { HouseIcon, ImageIcon, MapPinIcon, PhoneIcon, RadioTowerIcon } from "lucide-react"

import { DATA_GRID_VI } from "@/components/insight/insight-grid"
import { FILTER_LABELS_VI, FILTER_OPERATORS_VI } from "@/components/listing/listings-filter-bar"
import { Alert, AlertDescription } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { DataGrid, dataGridFeatures, type DataGridFeatures } from "@/components/reui/data-grid/data-grid"
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header"
import { DataGridPagination } from "@/components/reui/data-grid/data-grid-pagination"
import { DataGridScrollArea } from "@/components/reui/data-grid/data-grid-scroll-area"
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table"
import {
  Cascader,
  CascaderContent,
  CascaderEmpty,
  CascaderList,
  CascaderPanel,
  CascaderStatus,
  CascaderTrigger,
} from "@/components/reui/cascader/cascader"
import { CascaderItems } from "@/components/reui/cascader/cascader-item"
import { CascaderBreadcrumb, CascaderInput, CascaderNav, CascaderValue } from "@/components/reui/cascader/cascader-nav"
import type { CascaderNode } from "@/components/reui/cascader/cascader-types"
import { Filters } from "@/components/reui/filters/filters"
import { createFilterQuery, flattenFilterConditions } from "@/components/reui/filters/filters-query"
import type { FilterField, FilterQuery } from "@/components/reui/filters/filters-types"
import { Frame, FrameFooter, FrameHeader, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription } from "@/components/ui/field"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { chuGiaM2, chuKhoangGiaM2, chuSoTin, CO_TRANG_DEAL, type DacDiemTrang, type DealHang, type KindDeal, LOAI_LOC, LOC_DAC_DIEM, MA_DAC_DIEM, NHAN_DAC_DIEM, type NutViTri, loaiHinh, tabCua, type TabDeal, soPctVi, type ThamSoDeal, type TrangDeal, urlThamSoDeal } from "@/lib/deals-chi-tiet"
import { fmtCompact, fmtInt, fmtVnDate } from "@/lib/format"
import { LABELS_VI } from "@/lib/vocab.generated"

import { DealHangNhom, DiscountBar, DealThumb } from "./deals-cells"
import { DealChoGhep } from "./deal-cho-ghep"
import type { TaiTinCungCan } from "./deal-cung-can"
import { DealSheet } from "./deal-sheet"
import type { KetQuaCung, TaiCung } from "./deal-similar"

/**
 * /ops/deals — khuôn records-grid của kho (Frame + data-grid + @reui/filters, bấm hàng mở sheet), tab trạng thái có
 * đếm theo objectives-grid. Tab trả lời «việc gì tiếp»; chip lọc trả lời «trong đám nào».
 */

type Tab = "all" | TabDeal
const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "du", label: "Đủ để gọi" },
  { value: "xac-minh", label: "Cần xác minh" },
  { value: "thieu", label: "Còn thiếu" },
]

/** Hàng của lưới: căn kèm thẻ Ghép căn còn chờ (OD1 · ĐC7). */
type DealHangGhep = DealHang & { choGhep?: number[] }

const COLUMNS: ColumnDef<DataGridFeatures, DealHangGhep>[] = [
  {
    id: "can",
    accessorFn: (d) => d.ten,
    header: ({ column }) => <DataGridColumnHeader title="Căn" column={column} />,
    cell: ({ row: { original: d } }) => (
      <div className="flex min-w-0 items-center gap-2">
        {d.xemAnh && <DealThumb d={d} />}
        <div className="flex min-w-0 flex-col items-start gap-0.5">
          {/* Không tự mở sheet: cú bấm đi lên onRowClick của hàng (xem ghi chú ở records-grid). */}
          <Button variant="link" size="xs" className="max-w-full justify-start">
            <span className="truncate">{[loaiHinh(d.propertyType) ?? "Chưa rõ loại hình", d.areaM2 ? `${Math.round(d.areaM2)} m²` : null, d.bedrooms ? `${d.bedrooms}PN` : null].filter(Boolean).join(" · ")}</span>
          </Button>
          <span className="text-muted-foreground max-w-full truncate ps-2 text-xs">{[d.block, d.phuong].filter(Boolean).join(" · ")}</span>
          {/* Dòng riêng: đi chung với toà và phường thì cột hẹp cắt mất số người rao. */}
          {chuSoTin(d) && <span className="text-muted-foreground ps-2 text-xs tabular-nums" data-so-tin>{chuSoTin(d)}</span>}
          <div className="ps-2"><DealChoGhep ids={d.choGhep} /></div>
        </div>
      </div>
    ),
    enableSorting: false,
    minSize: 240,
    meta: { autoSize: true, headerClassName: "ps-4", cellClassName: "ps-4" },
  },
  {
    id: "gia",
    accessorFn: (d) => d.priceVnd ?? 0,
    header: ({ column }) => <DataGridColumnHeader title="Giá" column={column} />,
    cell: ({ row: { original: d } }) => (
      <div className="flex flex-col items-end gap-0.5">
        <span className="text-sm font-medium tabular-nums">{d.priceVnd === null ? "—" : fmtCompact(d.priceVnd)}</span>
        <span className="text-muted-foreground hidden text-xs tabular-nums md:inline">{d.pricePerm2 ? chuGiaM2(d.pricePerm2) : d.khoangSuyRa ? chuKhoangGiaM2(d.khoangSuyRa) : "—"}</span>
        {/* Màn hẹp bỏ cột Giảm: mức giảm vào thẳng dưới giá, không phải cuộn ngang mới thấy lý do căn có mặt. */}
        <span className="text-xs font-medium tabular-nums md:hidden">−{soPctVi(d.discountPct ?? 0)}%</span>
      </div>
    ),
    size: 96,
    meta: { headerClassName: "text-end", cellClassName: "text-end" },
  },
  {
    id: "giam",
    accessorFn: (d) => d.discountPct ?? 0,
    header: ({ column }) => <DataGridColumnHeader title="Giảm so thước" column={column} />,
    cell: ({ row: { original: d } }) => <DiscountBar d={d} gon />,
    size: 190,
    meta: { headerClassName: "hidden md:table-cell", cellClassName: "hidden md:table-cell" },
  },
  {
    id: "tinhTrang",
    accessorFn: tabCua,
    header: ({ column }) => <DataGridColumnHeader title="Tình trạng" column={column} />,
    cell: ({ row: { original: d } }) => {
      const t = tabCua(d)
      return t === "xac-minh" ? <Badge variant="warning-light">Cần xác minh</Badge>
        : t === "thieu" ? <Badge variant="outline">Thiếu {d.thieu.length}</Badge>
        : <Badge variant="success-light">Đủ để gọi</Badge>
    },
    size: 120,
    meta: { headerClassName: "hidden md:table-cell", cellClassName: "hidden md:table-cell" },
  },
  {
    id: "goi",
    accessorFn: (d) => d.sellerName ?? "",
    header: ({ column }) => <DataGridColumnHeader title="Gọi ai" column={column} />,
    cell: ({ row: { original: d } }) => (
      <div className="flex min-w-0 flex-col items-start gap-0.5">
        {d.tel && d.sdt ? (
          <Button variant="outline" size="xs" className="tabular-nums" nativeButton={false} render={<a href={d.tel} onClick={(e) => e.stopPropagation()} />}>
            <PhoneIcon aria-hidden="true" />
            <span translate="no">{d.sdt}</span>
          </Button>
        ) : (
          <span className="text-muted-foreground text-xs">Chưa có SĐT</span>
        )}
        <span className="text-muted-foreground max-w-full truncate text-xs" translate="no">{d.sellerName ?? "Chưa có tên"}</span>
      </div>
    ),
    enableSorting: false,
    size: 150,
    meta: { headerClassName: "hidden lg:table-cell", cellClassName: "hidden lg:table-cell" },
  },
  {
    id: "thay",
    accessorFn: (d) => d.firstSeen,
    header: ({ column }) => <DataGridColumnHeader title="Thấy" column={column} />,
    cell: ({ row: { original: d } }) => (
      <div className="flex flex-col gap-0.5">
        <span className="text-sm tabular-nums">{fmtVnDate(d.firstSeen)}</span>
        <span className="text-muted-foreground text-xs tabular-nums">{d.source} · {fmtInt(d.nReposts)} lần</span>
      </div>
    ),
    size: 110,
    meta: { headerClassName: "hidden xl:table-cell", cellClassName: "hidden xl:table-cell" },
  },
]

/** Cột của danh sách đọc ở máy chủ: thêm nhãn hạng và nhóm so sánh; thứ tự do máy chủ quyết nên tiêu đề cột không sắp. */
const COT_HANG: ColumnDef<DataGridFeatures, DealHangGhep> = {
  id: "hang",
  accessorFn: (d) => d.rank?.label ?? "",
  header: ({ column }) => <DataGridColumnHeader title="Hạng giá" column={column} />,
  cell: ({ row: { original: d } }) => <DealHangNhom d={d} />,
  enableSorting: false,
  size: 220,
  meta: { headerClassName: "hidden md:table-cell", cellClassName: "hidden md:table-cell" },
}

/** Cột ẩn theo khổ màn phải rời bảng thật, không chỉ ẩn bằng CSS: bề rộng bảng vẫn tính cột đã ẩn và đẩy cột Giá ra ngoài vùng nhìn. */
const KHO_MAN = [["xl", "(min-width: 1280px)"], ["lg", "(min-width: 1024px)"], ["md", "(min-width: 768px)"]] as const
type KhoMan = "xl" | "lg" | "md" | "sm"
const AN_THEO_KHO: Record<KhoMan, Record<string, boolean>> = {
  xl: {},
  lg: { thay: false },
  md: { goi: false, thay: false },
  sm: { hang: false, giam: false, tinhTrang: false, goi: false, thay: false },
}
const coMatchMedia = () => typeof window !== "undefined" && typeof window.matchMedia === "function"
const docKhoMan = (): KhoMan => (coMatchMedia() ? KHO_MAN.find(([, q]) => window.matchMedia(q).matches)?.[0] ?? "sm" : "xl")
function theoDoiKhoMan(bao: () => void) {
  if (!coMatchMedia()) return () => {}
  const ds = KHO_MAN.map(([, q]) => window.matchMedia(q))
  ds.forEach((m) => m.addEventListener("change", bao))
  return () => ds.forEach((m) => m.removeEventListener("change", bao))
}

const cotTheoTrang = (cot: ColumnDef<DataGridFeatures, DealHangGhep>[], tabDong: TrangDeal["tabDong"]) => cot.flatMap((c) => {
  if (c.id === "tinhTrang") {
    return [{
      ...c,
      enableSorting: false,
      // Tab theo luật đầy đủ ở mọi vai; vai không xem được mục thiếu chỉ thấy «Còn thiếu», không thấy số mục.
      cell: ({ row: { original: d } }: { row: { original: DealHangGhep } }) => {
        const t = tabDong[d.offerId] ?? tabCua(d)
        return t === "xac-minh" ? <Badge variant="warning-light">Cần xác minh</Badge>
          : t === "thieu" ? <Badge variant="outline">{d.thieu.length > 0 ? `Thiếu ${d.thieu.length}` : "Còn thiếu"}</Badge>
          : <Badge variant="success-light">Đủ để gọi</Badge>
      },
    } as ColumnDef<DataGridFeatures, DealHangGhep>]
  }
  if (c.id === "giam") {
    return [{ ...c, enableSorting: false, cell: ({ row: { original: d } }: { row: { original: DealHangGhep } }) => <DiscountBar d={d} gon donViCan /> } as ColumnDef<DataGridFeatures, DealHangGhep>]
  }
  if (c.id !== "can") return [{ ...c, enableSorting: false }]
  const goc = c.cell as (ctx: { row: { original: DealHangGhep } }) => React.ReactNode
  return [{
    ...c,
    // Màn hẹp bỏ cột Hạng giá: nhãn nằm ngay dưới tên căn.
    cell: (ctx: { row: { original: DealHangGhep } }) => (
      <div className="flex min-w-0 flex-col gap-1">
        {goc(ctx)}
        <div className="ps-2 md:hidden"><DealHangNhom d={ctx.row.original} /></div>
      </div>
    ),
  } as ColumnDef<DataGridFeatures, DealHangGhep>, COT_HANG]
})

const O_LOC = {
  source: (d: DealHang) => d.source,
  type: (d: DealHang) => loaiHinh(d.propertyType) ?? "Chưa rõ",
  phuong: (d: DealHang) => d.phuong ?? "Chưa gắn",
  anh: (d: DealHang) => (d.images.length > 0 ? "Có ảnh" : "Chưa có ảnh"),
} as const
type OLoc = keyof typeof O_LOC
const ICON = "size-4"

export function truongLoc(rows: DealHang[], xemNoiDung: boolean): FilterField[] {
  const dem = (id: OLoc) => {
    const m = new Map<string, number>()
    for (const r of rows) m.set(O_LOC[id](r), (m.get(O_LOC[id](r)) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([value, n]) => ({ value, label: value, description: `${fmtInt(n)} căn` }))
  }
  const many = (value: string) => ({ value, label: FILTER_OPERATORS_VI[value] ?? value, arity: "many" as const })
  const base = { type: "select" as const, operators: [many("is_any_of"), many("is_none_of")], defaultOperator: "is_any_of" }
  return [
    { ...base, id: "phuong", label: "Phường", icon: <MapPinIcon className={ICON} aria-hidden="true" />, searchable: true, options: dem("phuong") },
    { ...base, id: "type", label: "Loại hình", icon: <HouseIcon className={ICON} aria-hidden="true" />, options: dem("type") },
    { ...base, id: "source", label: "Nguồn", icon: <RadioTowerIcon className={ICON} aria-hidden="true" />, options: dem("source") },
    ...(xemNoiDung ? [{ ...base, id: "anh", label: "Ảnh", icon: <ImageIcon className={ICON} aria-hidden="true" />, options: dem("anh") }] : []),
  ]
}

function hopBoLoc(query: FilterQuery): (d: DealHang) => boolean {
  const dk = flattenFilterConditions(query).filter((c) => c.field in O_LOC && c.values.length > 0)
  return (d) => dk.every((c) => {
    const trung = c.values.includes(O_LOC[c.field as OLoc](d))
    return c.operator === "is_none_of" ? !trung : trung
  })
}

/** `rows` đến theo thứ tự của dealsSql (căn cần xác minh đứng cuối, ON11); người bấm tiêu đề cột mới đổi thứ tự. */
/** Hằng ngoài component: mặc định `{}` mới mỗi lần vẽ làm `rows` đổi danh tính → bảng tự về trang 1. */
const KHONG_CHO_GHEP: Record<string, number[]> = {}

const TAT_CA = "all"
const O_LOAI = [
  { value: TAT_CA, label: "Mọi loại hình" },
  ...LOAI_LOC.map((v) => ({ value: v, label: (LABELS_VI.property_type as Record<string, string>)[v] ?? v })),
]
const CHU_CAY = {
  search: () => "Tìm tỉnh, phường, dự án",
  back: "Quay lại",
  empty: "Không có vị trí khớp.",
  loading: "Đang tải",
  rootLevel: "Tỉnh, thành",
  itemCount: () => "có mục con",
}

const sangNut = (n: NutViTri): CascaderNode => ({
  value: n.value,
  label: n.label,
  // Số căn đã ghi ở dòng mô tả; số 0 tắt con số trần cuối dòng của cây.
  count: 0,
  description: `${fmtInt(n.count)} căn`,
  keywords: [n.label.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D")],
  children: n.children?.map(sangNut),
})

/**
 * Thanh lọc của danh sách đọc ở máy chủ: Bán hay Cho thuê, vị trí trên cây, loại hình. Mọi điều kiện nằm trên URL.
 * `cay` null khi truy vấn danh sách lỗi: cây đọc cùng lượt nên ô vị trí tắt, các điều kiện còn lại vẫn đổi được.
 */
/** Nhãn giữa câu: chữ thường, trừ «View» (thuật ngữ giữ nguyên trong CONTEXT.md). */
const chuThuong = (nhan: string) => (nhan === "View" ? nhan : nhan.toLowerCase())

/** CG12: «Xoá bộ lọc» trả mọi ô về rỗng, gồm bốn ô đặc điểm. */
const XOA_LOC: Partial<ThamSoDeal> = { location: null, project: null, type: null, direction: null, view: null, furnished: null, legal: null, page: 1 }

/**
 * Bốn ô lọc đặc điểm (CG12), số phủ nằm trong từng ô (design §7, ST-deals-loc-phu). `dacDiem` vắng (khung lỗi chưa đọc được trang) → không vẽ ô, tham số vẫn
 * giữ trên URL; `co` false (DB chưa có bốn cột — cloud trước khi áp DDL) → một dòng báo thay cho bốn ô.
 */
function DealsBoLocDacDiem({ thamSo, dacDiem, onDoi }: { thamSo: ThamSoDeal; dacDiem?: DacDiemTrang; onDoi: (p: Partial<ThamSoDeal>) => void }) {
  if (!dacDiem) return null
  if (!dacDiem.co) {
    return (
      <div className="w-full">
        <Alert variant="info">
          <AlertDescription>Lọc theo hướng, tầm nhìn, nội thất, pháp lý chỉ có ở máy thu cho tới khi máy chủ có cột.</AlertDescription>
        </Alert>
      </div>
    )
  }
  const phu = dacDiem.phu
  return (
    <>
      <div className="grid w-full grid-cols-[minmax(0,0.975fr)_minmax(0,1.025fr)] gap-x-1 gap-y-2 sm:contents">
        {LOC_DAC_DIEM.map(({ thamSo: k, truc, nhan }) => {
          const items = [
            { value: TAT_CA, label: `Mọi ${chuThuong(nhan)}` },
            ...MA_DAC_DIEM[truc].map((v) => ({ value: v, label: `${NHAN_DAC_DIEM[truc][v] ?? v} (${fmtInt(dacDiem.soCan?.[truc][v] ?? phu?.[truc].theoGiaTri[v] ?? 0)})` })),
          ]
          const moTa = `deals-phu-${k}`
          return (
            <Field key={k} className="gap-1 sm:w-auto" data-deals-o={k}>
              <Select value={thamSo[k] ?? TAT_CA} items={items} onValueChange={(v) => onDoi({ [k]: v === TAT_CA ? null : String(v), page: 1 })}>
                <SelectTrigger size="sm" aria-label={nhan} aria-describedby={phu ? moTa : undefined}>
                  {/* Ô chỉ hiện nhãn: nhãn kèm số căn bị cắt ở màn 390 px; số căn nằm ở từng lựa chọn. */}
                  <SelectValue>{(v: string) => v === TAT_CA ? `Mọi ${chuThuong(nhan)}` : NHAN_DAC_DIEM[truc][v] ?? v}</SelectValue>
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                  <SelectGroup>
                    {items.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {phu && (
                <FieldDescription id={moTa} className="text-xs tabular-nums">
                  {`Có giá trị ${fmtInt(phu[truc].x)} / ${fmtInt(phu[truc].y)} tin`}
                </FieldDescription>
              )}
            </Field>
          )
        })}
      </div>
    </>
  )
}

/** Các dòng «Đang ẩn N tin chưa có <đặc điểm>» của những ô đang lọc. */
function dongDangAn(thamSo: ThamSoDeal, dacDiem?: DacDiemTrang): { k: string; chu: string }[] {
  const phu = dacDiem?.co ? dacDiem.phu : null
  if (!phu) return []
  return LOC_DAC_DIEM.filter(({ thamSo: k }) => thamSo[k])
    .map(({ thamSo: k, truc, nhan }) => ({ k, chu: `Đang ẩn ${fmtInt(phu[truc].y - phu[truc].x)} tin chưa có ${chuThuong(nhan)}` }))
}

function DealsBoLoc({ thamSo, cay, dacDiem, onDoi }: { thamSo: ThamSoDeal; cay: NutViTri[] | null; dacDiem?: DacDiemTrang; onDoi: (p: Partial<ThamSoDeal>) => void }) {
  const items = useMemo(() => (cay ?? []).map(sangNut), [cay])
  const moTaViTri = useId()
  const viTri = thamSo.project ? `project:${thamSo.project}` : thamSo.location ? `area:${thamSo.location}` : ""
  const coLoc = Boolean(viTri || thamSo.type || LOC_DAC_DIEM.some(({ thamSo: k }) => thamSo[k]))
  const dangAn = dongDangAn(thamSo, dacDiem)
  const chonViTri = (v: string) => {
    const [loai, ma] = v.split(":")
    onDoi({ location: loai === "area" ? ma : null, project: loai === "project" ? ma : null, page: 1 })
  }
  return (
    <div className="flex flex-wrap items-start gap-x-1 gap-y-2 sm:gap-x-2" data-deals-bo-loc="">
      <Tabs value={thamSo.kind} onValueChange={(v) => onDoi({ kind: v as KindDeal, location: null, project: null, page: 1 })}>
        <TabsList>
          <TabsTrigger value="sale">Bán</TabsTrigger>
          <TabsTrigger value="rent">Cho thuê</TabsTrigger>
        </TabsList>
      </Tabs>
      {cay ? <Cascader
        items={items}
        value={viTri}
        onValueChange={chonViTri}
        selectable={(n) => !n.value.startsWith("nhom:")}
        searchScope="global"
        labels={CHU_CAY}
      >
        {/* 390 px: tên dài cắt bằng «…» để hàng đầu giữ một dòng (AC-8); mở ô thấy đủ tên. */}
        <CascaderTrigger aria-label="Chọn vị trí" className="max-sm:max-w-[5.9rem]" render={<Button variant="outline" size="sm" />}>
          <CascaderValue placeholder="Mọi vị trí" display="leaf" />
        </CascaderTrigger>
        <CascaderContent className="w-80">
          <CascaderPanel>
            <CascaderNav>
              <CascaderInput />
            </CascaderNav>
            {viTri ? (
              <p data-deals-vi-tri-du className="text-muted-foreground px-3 pt-2 text-xs">
                Đang chọn: <CascaderValue className="text-foreground inline text-clip whitespace-normal">{(chon) => chon[0]?.label}</CascaderValue>
              </p>
            ) : null}
            <CascaderBreadcrumb />
            <CascaderEmpty />
            <CascaderList>
              <CascaderItems />
            </CascaderList>
            <CascaderStatus />
          </CascaderPanel>
        </CascaderContent>
      </Cascader> : (
        <>
          <Button variant="outline" size="sm" disabled aria-label="Chọn vị trí" aria-describedby={moTaViTri}>{viTri ? "Vị trí đang chọn" : "Mọi vị trí"}</Button>
          <span id={moTaViTri} className="text-muted-foreground text-xs">Danh sách vị trí hiện lại sau khi bấm Thử lại.</span>
        </>
      )}
      <Select
        value={thamSo.type ?? TAT_CA}
        items={O_LOAI}
        onValueChange={(v) => onDoi({ type: v === TAT_CA ? null : String(v), page: 1 })}
      >
        <SelectTrigger size="sm" aria-label="Loại hình">
          <SelectValue>
            {(v: string) => v === TAT_CA
              ? <><span className="sm:hidden">Mọi loại</span><span className="max-sm:hidden">Mọi loại hình</span></>
              : O_LOAI.find((o) => o.value === v)?.label ?? v}
          </SelectValue>
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          <SelectGroup>
            {O_LOAI.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectGroup>
        </SelectContent>
      </Select>
      <DealsBoLocDacDiem thamSo={thamSo} dacDiem={dacDiem} onDoi={onDoi} />
      {coLoc && (
        <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1">
          <Button variant="ghost" size="sm" onClick={() => onDoi(XOA_LOC)}>Xoá bộ lọc</Button>
          {dangAn.map(({ k, chu }) => <p key={k} className="text-muted-foreground text-xs tabular-nums">{chu}</p>)}
        </div>
      )}
    </div>
  )
}

/**
 * Thanh lọc đứng cạnh khung lỗi của danh sách. Khung lỗi chỉ tự hết khi đổi đường dẫn gốc, không hết khi đổi tham số,
 * nên đổi điều kiện ở đây tải lại cả trang để đọc lại danh sách theo điều kiện mới.
 */
export function DealsBoLocKhiLoi({ thamSo, dacDiem, di = (url) => window.location.assign(url) }: { thamSo: ThamSoDeal; dacDiem?: DacDiemTrang; di?: (url: string) => void }) {
  return <DealsBoLoc thamSo={thamSo} cay={null} dacDiem={dacDiem} onDoi={(p) => di(urlThamSoDeal({ ...thamSo, ...p }))} />
}

type DealsGridProps = {
  rows: DealHang[]
  /** Tab «Cần xác minh» trên toàn tập (CG10 Hỏi-3): tổng số căn và các căn của tab; vắng → tab đếm trong `rows` như cũ. */
  xacMinh?: { tong: number; rows: DealHang[] }
  moBanDau?: string | null
  locBanDau?: FilterQuery
  xemNoiDung: boolean
  mayThu: boolean
  /** offerId → thẻ Ghép căn còn chờ (OD1 · ĐC7); vắng ở cloud. */
  choGhep?: Record<string, number[]>
  /** Danh sách đọc theo trang ở máy chủ (CG3); vắng → bảng lọc, phân trang ở trình duyệt như cũ. */
  trang?: TrangDeal
  /** Đổi điều kiện trên URL; chỉ có khi có `trang`. */
  onDoi?: (p: Partial<ThamSoDeal>) => void
  dangChuyen?: boolean
  /** Server action đọc «Căn cùng tiêu chí» trên toàn tập đã lọc (CG17); chỉ dùng khi có `trang`. */
  taiCung?: (offerId: string, thamSo: Partial<ThamSoDeal>, chiPhuong: boolean) => Promise<KetQuaCung | null>
  /** Server action đọc mục «Tin cùng căn» của sheet (GT19). */
  taiTinCungCan?: TaiTinCungCan
  /** Mở một căn không có trên trang đang xem: sang trang một căn (CG17 AC-6). */
  onMoNgoai?: (id: string) => void
}

/** Danh sách đọc ở máy chủ: mọi điều kiện đi qua URL, bảng mờ đi trong lúc chờ trang mới. */
export function DealsGridTrang(props: DealsGridProps) {
  const router = useRouter()
  const [dangChuyen, chuyenTrang] = useTransition()
  const { trang } = props
  if (!trang) return <DealsGrid {...props} />
  const onDoi = (p: Partial<ThamSoDeal>) => chuyenTrang(() => router.push(urlThamSoDeal({ ...trang.thamSo, ...p }), { scroll: false }))
  const onMoNgoai = (id: string) => router.push(`/ops/deals/${encodeURIComponent(id)}`)
  return <DealsGrid {...props} onDoi={onDoi} dangChuyen={dangChuyen} onMoNgoai={onMoNgoai} />
}

export function DealsGrid({ rows: tho, moBanDau = null, locBanDau, xemNoiDung, mayThu, choGhep = KHONG_CHO_GHEP, xacMinh, trang, onDoi, dangChuyen = false, taiCung, taiTinCungCan, onMoNgoai }: DealsGridProps) {
  const dacDiemTin = trang?.dacDiemTin
  const rows = useMemo<DealHangGhep[]>(() => tho.map((d) => {
    const ghep = choGhep[d.offerId], dacDiem = dacDiemTin?.[d.offerId]
    return ghep || dacDiem ? { ...d, ...(ghep ? { choGhep: ghep } : {}), ...(dacDiem ? { dacDiem } : {}) } : d
  }), [tho, choGhep, dacDiemTin])
  // Căn của tab «Cần xác minh» khi đếm trên toàn tập; sheet mở được cả căn chỉ có ở tab này.
  const xmRows = useMemo<DealHangGhep[] | null>(() => xacMinh?.rows ?? null, [xacMinh])
  const moDuoc = useMemo(() => (xmRows ? [...rows, ...xmRows.filter((x) => !rows.some((d) => d.offerId === x.offerId))] : rows), [rows, xmRows])
  const [tab, setTab] = useState<Tab>("all")
  const [query, setQuery] = useState<FilterQuery>(() => locBanDau ?? createFilterQuery())
  // Nút Back khôi phục trang từ bộ đệm router, prop là của lần tải đầu; `datMo` chỉ đổi URL, nên URL mới biết căn đang xem.
  const thamSo = useSearchParams()
  const canBanDau = thamSo ? thamSo.get("can") : moBanDau
  const [moId, setMoId] = useState<string | null>(canBanDau)
  // Hàng vừa xem giữ nền chọn sau khi đóng sheet, để mắt về đúng chỗ đang duyệt.
  const [vuaXem, setVuaXem] = useState<string | null>(canBanDau)
  const [sorting, setSorting] = useState<SortingState>([])
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 15 })

  const fields = useMemo(() => truongLoc(rows, xemNoiDung && mayThu), [rows, xemNoiDung, mayThu])
  const quaLoc = useMemo(() => rows.filter(hopBoLoc(query)), [rows, query])
  const xmLoc = useMemo(() => (xmRows ? xmRows.filter(hopBoLoc(query)) : null), [xmRows, query])
  const dem = useMemo(() => {
    const c: Record<Tab, number> = { all: quaLoc.length, du: 0, "xac-minh": 0, thieu: 0 }
    for (const d of quaLoc) c[tabCua(d)]++
    if (xacMinh && xmLoc) c["xac-minh"] = flattenFilterConditions(query).some((k) => k.values.length > 0) ? xmLoc.length : xacMinh.tong
    return c
  }, [quaLoc, xmLoc, xacMinh, query])
  const data = useMemo(() => (tab === "all" ? quaLoc : tab === "xac-minh" && xmLoc ? xmLoc : quaLoc.filter((d) => tabCua(d) === tab)), [quaLoc, xmLoc, tab])

  // Vai Người xem không có liên hệ: bỏ hẳn cột, không ghi «Chưa có SĐT» vì căn không thiếu số.
  const cot = useMemo(() => (xemNoiDung ? COLUMNS : COLUMNS.filter((c) => c.id !== "goi")), [xemNoiDung])
  const cotHien = useMemo(() => (trang ? cotTheoTrang(cot, trang.tabDong) : cot), [cot, trang])
  const khoMan = useSyncExternalStore(theoDoiKhoMan, docKhoMan, () => "xl" as KhoMan)
  const trangHien: PaginationState = trang ? { pageIndex: trang.page - 1, pageSize: trang.thamSo.size } : pagination
  const table = useTable({
    features: dataGridFeatures,
    columns: cotHien,
    data: trang ? rows : data,
    getRowId: (d) => d.offerId,
    enableRowSelection: true,
    manualPagination: Boolean(trang),
    ...(trang ? { rowCount: trang.tong } : {}),
    state: { pagination: trangHien, sorting, rowSelection: vuaXem ? { [vuaXem]: true } : {}, columnVisibility: trang ? AN_THEO_KHO[khoMan] : {} },
    onPaginationChange: trang
      ? (u) => {
          const moi = typeof u === "function" ? u(trangHien) : u
          onDoi?.({ page: moi.pageSize === trangHien.pageSize ? moi.pageIndex + 1 : 1, size: moi.pageSize })
        }
      : setPagination,
    onSortingChange: setSorting,
  })
  const tabHien: Tab = trang ? trang.thamSo.tab : tab
  const demHien = trang ? trang.dem : dem
  const coLocMay = Boolean(trang && (trang.thamSo.location || trang.thamSo.project || trang.thamSo.type || LOC_DAC_DIEM.some(({ thamSo: k }) => trang.thamSo[k])))

  // Thứ tự chuyển căn trong sheet: đúng thứ tự đang thấy (lọc + sắp), không chỉ trang hiện tại.
  const thuTu = table.getSortedRowModel().rows.map((r) => r.original)
  const viTri = thuTu.findIndex((d) => d.offerId === moId)
  const mo = moDuoc.find((d) => d.offerId === moId) ?? null
  const thamSoTrang = trang?.thamSo
  const tai = useMemo<TaiCung | undefined>(
    () => (thamSoTrang && taiCung ? (id, chiPhuong) => taiCung(id, thamSoTrang, chiPhuong) : undefined),
    [thamSoTrang, taiCung],
  )

  const datMo = (id: string | null) => {
    setMoId(id)
    if (id) setVuaXem(id)
    const u = new URL(window.location.href)
    if (id) u.searchParams.set("can", id)
    else u.searchParams.delete("can")
    window.history.replaceState(null, "", u)
  }
  // Mở một căn từ sheet: căn nằm ngoài lọc đang bật vẫn mở được, bảng chỉ dời trang khi căn có trong bảng.
  const moCan = (id: string) => {
    // Danh sách theo trang: căn cùng tiêu chí nằm ở trang khác không có dữ liệu đầy đủ ở đây → mở trang một căn.
    if (trang && !moDuoc.some((d) => d.offerId === id) && onMoNgoai) return onMoNgoai(id)
    datMo(id)
    const i = thuTu.findIndex((d) => d.offerId === id)
    if (i >= 0) setPagination((p) => ({ ...p, pageIndex: Math.floor(i / p.pageSize) }))
  }
  const chuyen = (buoc: 1 | -1) => {
    const ke = viTri >= 0 ? thuTu[viTri + buoc] : undefined
    if (ke) moCan(ke.offerId)
  }

  return (
    <>
      <DataGrid
        table={table}
        recordCount={trang ? trang.tong : data.length}
        isLoading={dangChuyen}
        emptyMessage={
          trang ? (
            <div className="flex flex-col items-center gap-2 py-4" data-deals-trong={tabHien !== "all" && trang.dem.all > 0 ? "tab" : coLocMay ? "loc" : "tap"}>
              {tabHien !== "all" && trang.dem.all > 0 ? (
                <>
                  <span>Mục này chưa có căn.</span>
                  <Button variant="outline" size="sm" onClick={() => onDoi?.({ tab: "all", page: 1 })}>Xem tất cả</Button>
                </>
              ) : coLocMay ? (
                <>
                  <span>{LOC_DAC_DIEM.some(({ thamSo: k }) => trang.thamSo[k]) ? "Không căn nào khớp hướng, tầm nhìn, nội thất, pháp lý đã chọn." : "Không có căn nào khớp bộ lọc."}</span>
                  <Button variant="outline" size="sm" onClick={() => onDoi?.(XOA_LOC)}>Xoá bộ lọc</Button>
                </>
              ) : (
                <>
                  <span>Chưa có căn nào trong danh sách.</span>
                  <Button variant="outline" size="sm" nativeButton={false} render={<Link prefetch={false} href="/ops/quality" />}>Xem chất lượng dữ liệu</Button>
                </>
              )}
            </div>
          ) : quaLoc.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-4">
              <span>Không có căn nào khớp bộ lọc.</span>
              <Button variant="outline" size="sm" onClick={() => setQuery(createFilterQuery())}>Xoá bộ lọc</Button>
            </div>
          ) : "Mục này chưa có căn."
        }
        i18n={DATA_GRID_VI}
        onRowClick={(d) => datMo(d.offerId)}
        tableLayout={{ dense: true, headerSticky: true }}
      >
        <Frame variant="default" spacing="sm" className="w-full">
          <FrameHeader data-truong-loc={fields.map((f) => f.id).join(" ")} className="flex flex-row flex-wrap items-center justify-between gap-3">
            {trang && onDoi && <div className="w-full"><DealsBoLoc thamSo={trang.thamSo} cay={trang.cay} dacDiem={trang.dacDiem} onDoi={onDoi} /></div>}
            <Tabs
              className="max-w-full min-w-0"
              value={tabHien}
              onValueChange={(v) => {
                if (trang) return onDoi?.({ tab: v as Tab, page: 1 })
                setTab(v as Tab)
                setPagination((p) => ({ ...p, pageIndex: 0 }))
              }}
            >
              <TabsList variant="line" className="no-scrollbar max-w-full justify-start gap-5 overflow-x-auto">
                {TABS.map((t) => (
                  <TabsTrigger key={t.value} value={t.value} className="flex-none gap-1.5 px-1 text-sm">
                    {t.label}
                    <Badge variant="outline" radius="full" className="tabular-nums">{fmtInt(demHien[t.value])}</Badge>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            {!trang && (
              <Filters
                fields={fields}
                query={query}
                onQueryChange={(q) => {
                  setQuery(q)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
                labels={FILTER_LABELS_VI}
                operatorLabels={FILTER_OPERATORS_VI}
                showClear
              />
            )}
          </FrameHeader>
          <FramePanel className="p-0! shadow-none!">
            <DataGridScrollArea>
              <DataGridTable />
            </DataGridScrollArea>
          </FramePanel>
          <FrameFooter>
            <DataGridPagination {...(trang ? {
              sizes: [...CO_TRANG_DEAL],
              info: `${fmtInt(trang.tong === 0 ? 0 : (trang.page - 1) * trang.thamSo.size + 1)}–${fmtInt(Math.min(trang.page * trang.thamSo.size, trang.tong))} / ${fmtInt(trang.tong)}`,
            } : {})} />
          </FrameFooter>
        </Frame>
      </DataGrid>
      <DealSheet d={mo} rows={rows} cung={mo ? trang?.cungTieuChi?.[mo.offerId] : undefined} tai={tai} taiTinCungCan={taiTinCungCan} choGhep={mo?.choGhep} xemNoiDung={xemNoiDung} mayThu={mayThu} viTri={viTri} tong={thuTu.length} onChuyen={chuyen} onMoCan={moCan} onOpenChange={(o) => !o && datMo(null)} />
    </>
  )
}
