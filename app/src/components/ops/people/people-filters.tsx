"use client"

import { useId, useMemo, useTransition, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { RotateCwIcon, SearchIcon } from "lucide-react"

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
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { fmtInt } from "@/lib/format"
import type { MucKhu } from "@/lib/ops/people-loc"
import { hrefLoc, KHU_CHUA_BIET, LOC_TRONG, type LienHeLoc, type LocMoiGioi } from "@/lib/ops/people-loc-url"

const TAT_CA = "all"
const bo = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D")
const nguoi = (n: number) => `${fmtInt(n)} người`

const CHU_KHU = {
  search: () => "Tìm thị trường, phường",
  back: "Quay lại",
  empty: "Không có khu khớp.",
  loading: "Đang tải",
  rootLevel: "Thị trường",
  itemCount: () => "có phường",
}
const CHU_DU_AN = { ...CHU_KHU, search: () => "Tìm dự án", empty: "Không có dự án khớp.", rootLevel: "Dự án", itemCount: () => "" }

const O_HOAT_DONG = [
  { value: TAT_CA, label: "Mọi mức hoạt động" },
  { value: "active", label: "Đang hoạt động" },
]
const O_LIEN_HE: { value: LienHeLoc | typeof TAT_CA; label: string }[] = [
  { value: TAT_CA, label: "Mọi liên hệ" },
  { value: "verified", label: "Số xác minh" },
  { value: "inferred", label: "Số suy ra" },
  { value: "none", label: "Chưa có số" },
]

/** Cây khu: thị trường → phường (chọn được cả hai cấp), mục cuối «Chưa biết khu (N người)». */
function cayKhu(muc: MucKhu): CascaderNode[] {
  return [
    { value: TAT_CA, label: "Mọi khu", count: 0 },
    ...muc.thiTruong.map((t) => ({
      value: t.id,
      label: t.ten,
      count: 0,
      description: nguoi(t.soNguoi),
      keywords: [bo(t.ten)],
      children: t.phuong.map((p) => ({ value: p.id, label: p.ten, count: 0, description: nguoi(p.soNguoi), keywords: [bo(p.ten)] })),
    })),
    { value: KHU_CHUA_BIET, label: `Chưa biết khu (${nguoi(muc.chuaBietKhu)})`, count: 0 },
  ]
}

function ChonCay({
  items,
  value,
  labels,
  nhan,
  rong,
  onChon,
}: {
  items: CascaderNode[]
  value: string
  labels: typeof CHU_KHU
  nhan: string
  rong: string
  onChon: (v: string | null) => void
}) {
  return (
    <Cascader
      items={items}
      value={value}
      onValueChange={(v: string) => onChon(v === TAT_CA || v === "" ? null : v)}
      searchScope="global"
      // Thị trường (nút có phường con) chọn được như phường: lọc thị trường là lọc hợp lệ (AC-3).
      selectable="any"
      labels={labels}
    >
      {/* 390 px: tên dài cắt bằng «…» để hàng lọc không đẩy trang (khuôn /ops/deals). */}
      <CascaderTrigger aria-label={nhan} className="max-sm:max-w-[7.5rem]" render={<Button variant="outline" size="sm" />}>
        <CascaderValue placeholder={rong} display="leaf" />
      </CascaderTrigger>
      <CascaderContent className="w-80">
        <CascaderPanel>
          <CascaderNav>
            <CascaderInput />
          </CascaderNav>
          <CascaderBreadcrumb />
          <CascaderEmpty />
          <CascaderList>
            <CascaderItems />
          </CascaderList>
          <CascaderStatus />
        </CascaderPanel>
      </CascaderContent>
    </Cascader>
  )
}

function ChonMot({
  nhan,
  value,
  items,
  onChon,
}: {
  nhan: string
  value: string
  items: { value: string; label: string }[]
  onChon: (v: string | null) => void
}) {
  return (
    <Select value={value} items={items} onValueChange={(v) => onChon(v === TAT_CA ? null : String(v))}>
      <SelectTrigger size="sm" aria-label={nhan}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" alignItemWithTrigger={false}>
        <SelectGroup>
          {items.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}

function CongTac({ nhan, checked, onDoi }: { nhan: string; checked: boolean; onDoi: (v: boolean) => void }) {
  const id = useId()
  return (
    <div className="flex items-center gap-2">
      <Switch id={id} size="sm" checked={checked} onCheckedChange={onDoi} />
      <Label htmlFor={id} className="text-sm font-normal">
        {nhan}
      </Label>
    </div>
  )
}

/**
 * Bộ lọc danh sách môi giới (NG3, khuôn bộ lọc theo URL của /ops/deals): mọi điều kiện nằm trên URL, mỗi lần đổi đẩy
 * `hrefLoc` (về trang 1). Mục lọc khu ghi số người do máy chủ đếm; `null` khi câu mục lọc lỗi — ô ấy tắt, các ô khác vẫn
 * đổi được. Ô dự án là vùng máy chủ riêng (`oDuAn`, xem `LocDuAn`): câu mục lọc dự án chậm (AC-3, Known limits) nên không
 * giữ khung trang. Vai Người xem: không lọc liên hệ (`coLienHe`), không ô tìm (`coTim`).
 */
export function PeopleFilters({
  loc,
  sources,
  mucKhu,
  oDuAn,
  coTim,
  coLienHe,
}: {
  loc: LocMoiGioi
  sources: string[]
  mucKhu: MucKhu | null
  oDuAn: ReactNode
  coTim: boolean
  coLienHe: boolean
}) {
  const router = useRouter()
  const [, chuyen] = useTransition()
  const di = (doi: Partial<LocMoiGioi>) => chuyen(() => router.push(hrefLoc({ ...loc, person: null }, doi), { scroll: false }))
  const khu = useMemo(() => (mucKhu ? cayKhu(mucKhu) : null), [mucKhu])
  const nguon = [{ value: TAT_CA, label: "Mọi nguồn" }, ...sources.map((s) => ({ value: s, label: s }))]
  const coLoc =
    Boolean(loc.source || loc.q || loc.area || loc.project || loc.activity || loc.brokers || loc.empty) || (coLienHe && loc.contact !== null)

  return (
    <div className="flex w-full flex-col gap-3" data-people-filters="">
      <div className="flex flex-wrap items-center gap-2">
        <ChonMot nhan="Nguồn" value={loc.source ?? TAT_CA} items={nguon} onChon={(v) => di({ source: v })} />
        {khu ? (
          <ChonCay items={khu} value={loc.area ?? ""} labels={CHU_KHU} nhan="Khu" rong="Mọi khu" onChon={(v) => di({ area: v })} />
        ) : (
          <OLoi what="khu" />
        )}
        {oDuAn}
        <ChonMot nhan="Hoạt động" value={loc.activity ? "active" : TAT_CA} items={O_HOAT_DONG} onChon={(v) => di({ activity: v === "active" })} />
        {coLienHe && (
          <ChonMot nhan="Liên hệ" value={loc.contact ?? TAT_CA} items={O_LIEN_HE} onChon={(v) => di({ contact: v as LienHeLoc | null })} />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <CongTac nhan="Chỉ môi giới" checked={loc.brokers} onDoi={(v) => di({ brokers: v })} />
        <CongTac nhan="Hiện cả người 0 tin" checked={loc.empty} onDoi={(v) => di({ empty: v })} />
        {coTim && (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              di({ q: String(new FormData(e.currentTarget).get("q") ?? "").trim() })
            }}
          >
            <InputGroup className="w-64 max-w-full">
              <InputGroupAddon>
                <SearchIcon aria-hidden="true" />
              </InputGroupAddon>
              <InputGroupInput name="q" defaultValue={loc.q} placeholder="Tên, tài khoản hoặc SĐT" aria-label="Tìm theo tên, tài khoản hoặc SĐT" />
            </InputGroup>
            <Button type="submit" variant="outline" size="sm">
              Tìm
            </Button>
          </form>
        )}
        {coLoc && (
          <Button variant="ghost" size="sm" onClick={() => di(LOC_TRONG)}>
            Xoá bộ lọc
          </Button>
        )}
      </div>
    </div>
  )
}

/**
 * Ô lọc dự án (vùng máy chủ riêng, dựng trong `<Suspense fallback={<LocDuAnCho />}>`). `mucDuAn` `null` khi câu mục lọc lỗi:
 * ô báo lỗi tại chỗ và «Thử lại» tải lại trang; các ô khác và bảng không đợi, không mất.
 */
export function LocDuAn({ loc, mucDuAn }: { loc: LocMoiGioi; mucDuAn: { id: string; ten: string; soNguoi: number }[] | null }) {
  const router = useRouter()
  const [, chuyen] = useTransition()
  const items = useMemo<CascaderNode[] | null>(
    () =>
      mucDuAn
        ? [
            { value: TAT_CA, label: "Mọi dự án", count: 0 },
            ...mucDuAn.map((d) => ({ value: d.id, label: d.ten, count: 0, description: nguoi(d.soNguoi), keywords: [bo(d.ten)] })),
          ]
        : null,
    [mucDuAn],
  )
  if (!items) return <OLoi what="dự án" />
  return (
    <ChonCay
      items={items}
      value={loc.project ?? ""}
      labels={CHU_DU_AN}
      nhan="Dự án"
      rong="Mọi dự án"
      onChon={(v) => chuyen(() => router.push(hrefLoc({ ...loc, person: null }, { project: v }), { scroll: false }))}
    />
  )
}

/** Khung chờ của ô lọc dự án, cùng chỗ với ô thật. */
export function LocDuAnCho() {
  return <Skeleton className="h-7 w-28" data-people-loc-du-an-cho="" aria-label="Đang tải mục lọc dự án" />
}

/** Ô lọc không đọc được mục lọc: báo lỗi tại chỗ, «Thử lại» tải lại trang; các ô khác và bảng không mất. */
function OLoi({ what }: { what: "khu" | "dự án" }) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => window.location.reload()}
      data-people-loc-du-an-loi={what === "dự án" ? "" : undefined}
      data-people-loc-khu-loi={what === "khu" ? "" : undefined}
    >
      <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
      Không tải được {what} · Thử lại
    </Button>
  )
}
