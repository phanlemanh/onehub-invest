"use client"

// chuyển thể từ @reui/solution-dev-ops-1 (columns.tsx: dải lịch sử chạy + HoverCard; job-sheet.tsx: ngăn chi tiết), đặt trong
// StatusGrid sẵn có của trang. Khác bản gốc: dải theo NGÀY (7 ô) thay 20 lượt cuối, không nút chạy lại, không nhật ký thô
// (có thể mang tên nguồn thật), thêm hàng «Chưa đo». Chỉ đọc.
import { useMemo, useState } from "react"
import { ActivityIcon, CircleAlertIcon, RotateCwIcon } from "lucide-react"

import type { InsightColumn } from "@/components/insight/insight-grid"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge, type BadgeProps } from "@/components/reui/badge"
import { DataGridColumnHeader } from "@/components/reui/data-grid/data-grid-column-header"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Skeleton } from "@/components/ui/skeleton"
import { fmtInt } from "@/lib/format"
import {
  bayNgay, chuBuoc, chuChay, chuLuc, chuNgay, chuThoiLuong, demKetQua, nguonThieuSo, SO_CU_PHUT,
  type KetQuaLuot, type NgayChay, type SoLuotChay, type SoLuotChayKetQua, type TacVuChay, type TacVuChuaDo,
} from "@/lib/luot-chay"
import { sourceLabel, type SourceRoles } from "@/lib/source-labels"
import { cn } from "@/lib/utils"

import { LuotChayNgan } from "./luot-chay-ngan"
import { SectionHeader } from "./section"
import { StatusGrid, type StatusTab } from "./status-grid"

const TIEU_DE = "Lượt chạy 7 ngày"
const MO_TA = "Mỗi tác vụ một hàng: chạy lúc nào, bao lâu, hỏng ở bước nào. Bấm tên tác vụ để xem từng lượt."

export const KET_QUA: Record<KetQuaLuot, { label: string; variant: NonNullable<BadgeProps["variant"]> }> = {
  ok: { label: "Xong", variant: "success-light" },
  failed: { label: "Hỏng", variant: "destructive-light" },
  incomplete: { label: "Dừng giữa chừng", variant: "warning-light" },
  open: { label: "Đang chạy", variant: "outline" },
}
const O_NGAY: Record<NgayChay["muc"], string> = {
  hong: "bg-destructive",
  "do-dang": "bg-warning",
  dat: "bg-success",
  "dang-chay": "bg-info",
  "khong-luot": "bg-muted-foreground/25",
  "chua-ghi-gio": "border border-dashed border-muted-foreground/40",
}
const LY_DO: Record<TacVuChuaDo["lyDo"], string> = {
  "chua-ghi-gio": "Nhật ký chưa ghi giờ từng bước",
  "canh-rieng": "Chạy quá dày, có cảnh báo riêng",
  "khi-can": "Chỉ chạy khi cơ sở dữ liệu chưa lên",
  "lien-tuc": "Chạy liên tục, không chia lượt",
}

/** Khoá sắp xếp của tác vụ không thuộc nguồn nào: đứng sau mọi mã S0x. */
const HE_THONG_CUOI = "S99"

type Hang = { loai: "do"; t: TacVuChay; hong: number; doDang: number } | { loai: "chua-do"; t: TacVuChuaDo }

/** Lịch chưa ghi sổ, hay tác vụ trong danh mục mà sổ chưa có dòng nào ghi giờ. */
const chuaDo = (h: Hang): boolean => h.loai === "chua-do" || h.t.coGioTu === null
const mucHang = (h: Hang): number => (h.loai === "chua-do" || chuaDo(h) ? 4 : h.hong ? 0 : h.doDang ? 1 : h.t.luot.length ? 2 : 3)
const TABS: StatusTab<Hang>[] = [
  { value: "hong", label: "Có lượt hỏng", tone: "bg-destructive", match: (h) => h.loai === "do" && h.hong > 0 },
  { value: "do-dang", label: "Dừng giữa chừng", tone: "bg-warning", match: (h) => h.loai === "do" && h.doDang > 0 },
  { value: "on", label: "Không hỏng, không dừng", tone: "bg-success", match: (h) => mucHang(h) === 2 },
  { value: "khong-luot", label: "Không có lượt", tone: "bg-muted-foreground/40", match: (h) => mucHang(h) === 3 },
  { value: "chua-do", label: "Chưa đo", tone: "bg-muted-foreground/40", match: chuaDo },
]

function chuNgayChay(n: NgayChay): string {
  if (n.muc === "chua-ghi-gio") return "chưa ghi giờ"
  if (!n.luot) return "không có lượt"
  const xau = [n.hong ? `${fmtInt(n.hong)} hỏng` : "", n.doDang ? `${fmtInt(n.doDang)} dừng giữa chừng` : ""].filter(Boolean)
  return [`${fmtInt(n.luot)} lượt`, ...xau].join(", ")
}

function DaiNgay({ t, nowMs, onMo }: { t: TacVuChay; nowMs: number; onMo: () => void }) {
  const ngay = bayNgay(t, nowMs)
  return (
    <HoverCard>
      <HoverCardTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            className="-ms-2.5"
            onClick={onMo}
            aria-label={`${t.ten}, bảy ngày: ${ngay.map((n) => `${chuNgay(n.ngay)} ${chuNgayChay(n)}`).join("; ")}`}
          />
        }
      >
        {ngay.map((n) => <span key={n.ngay} aria-hidden="true" data-ngay={n.ngay} data-muc={n.muc} className={cn("h-5 w-2 rounded-full", O_NGAY[n.muc])} />)}
      </HoverCardTrigger>
      <HoverCardContent align="start" className="flex flex-col gap-1.5 text-xs">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 tabular-nums">
          {[...ngay].reverse().map((n) => (
            <div key={n.ngay} className="contents">
              <dt className="text-muted-foreground">{chuNgay(n.ngay)}</dt>
              <dd className="text-end">{chuNgayChay(n)}</dd>
            </div>
          ))}
        </dl>
      </HoverCardContent>
    </HoverCard>
  )
}

/** Lượt xấu gần nhất, kèm bước: câu người vận hành cần đọc trước tiên. */
function LuotXau({ h }: { h: Extract<Hang, { loai: "do" }> }) {
  const l = h.t.luot.find((x) => x.ketQua === "failed") ?? h.t.luot.find((x) => x.ketQua === "incomplete")
  if (!l) return <span className="text-muted-foreground">Không có</span>
  return (
    <div className="flex min-w-0 flex-col items-start gap-1 whitespace-normal">
      <span className="flex flex-wrap gap-1">
        {h.hong ? <Badge variant="destructive-light">{fmtInt(h.hong)} hỏng</Badge> : null}
        {h.doDang ? <Badge variant="warning-light">{fmtInt(h.doDang)} dừng giữa chừng</Badge> : null}
      </span>
      <span className="text-muted-foreground text-xs" data-buoc-hong="">
        {chuLuc(l.luc)}, {l.ketQua === "failed" ? "hỏng ở" : "dừng sau"} {chuBuoc(l)}
      </span>
    </div>
  )
}

function Bang({ so, roles }: { so: SoLuotChay; roles: SourceRoles }) {
  const [mo, setMo] = useState<string | null>(null)
  const hang = useMemo<Hang[]>(
    () =>
      [
        ...so.tacVu.map((t): Hang => ({ loai: "do", t, hong: demKetQua(t, "failed"), doDang: demKetQua(t, "incomplete") })),
        ...so.chuaDo.map((t): Hang => ({ loai: "chua-do", t })),
      ].sort((a, b) => mucHang(a) - mucHang(b) || (a.t.nguon ?? HE_THONG_CUOI).localeCompare(b.t.nguon ?? HE_THONG_CUOI)),
    [so],
  )
  const columns = useMemo<InsightColumn<Hang>[]>(
    () => [
      {
        id: "tac-vu",
        accessorFn: (h) => `${h.t.nguon ?? HE_THONG_CUOI} ${h.t.ten}`,
        header: ({ column }) => <DataGridColumnHeader title="Tác vụ" column={column} />,
        cell: ({ row: { original: h } }) => (
          <div className="flex min-w-0 flex-col items-start gap-0.5">
            {h.loai === "do" ? (
              <Button variant="link" size="xs" className="-ms-2 text-sm" onClick={() => setMo(h.t.id)}>
                {h.t.ten}
              </Button>
            ) : (
              <span className="truncate font-medium">{h.t.ten}</span>
            )}
            <span className="text-muted-foreground truncate text-xs">{h.t.nguon ? sourceLabel(h.t.nguon, roles) : "Hệ thống"}</span>
          </div>
        ),
        size: 175,
        enableSorting: true,
      },
      {
        id: "bay-ngay",
        header: "7 ngày",
        cell: ({ row: { original: h } }) => (h.loai === "do" ? <DaiNgay t={h.t} nowMs={so.nowMs} onMo={() => setMo(h.t.id)} /> : <span className="text-muted-foreground">—</span>),
        size: 120,
      },
      {
        id: "gan-nhat",
        accessorFn: (h) => (h.loai === "do" ? (h.t.luot[0]?.luc ?? 0) : -1),
        header: ({ column }) => <DataGridColumnHeader title="Lượt gần nhất" column={column} />,
        cell: ({ row: { original: h } }) => {
          if (h.loai === "chua-do" || chuaDo(h)) return <Badge variant="outline">Chưa đo</Badge>
          const l = h.t.luot[0]
          if (!l) return <span className="text-muted-foreground">Không có lượt</span>
          return (
            <div className="flex flex-col items-start gap-1">
              <Badge variant={KET_QUA[l.ketQua].variant}>{KET_QUA[l.ketQua].label}</Badge>
              <span className="text-muted-foreground text-xs tabular-nums">{chuLuc(l.luc)} · {chuThoiLuong(l.giay)}</span>
              {l.chay ? <span className="text-muted-foreground text-xs whitespace-normal">{chuChay(l)}</span> : null}
            </div>
          )
        },
        size: 210,
        enableSorting: true,
      },
      {
        id: "so-luot",
        accessorFn: (h) => (h.loai === "do" ? h.t.luot.length : -1),
        header: ({ column }) => <DataGridColumnHeader title="Số lượt" column={column} />,
        cell: ({ row: { original: h } }) => (h.loai === "do" && !chuaDo(h) ? <span data-so-luot={h.t.id}>{fmtInt(h.t.luot.length)}</span> : <span className="text-muted-foreground">—</span>),
        size: 100,
        enableSorting: true,
        meta: { headerClassName: "text-end", cellClassName: "text-end tabular-nums" },
      },
      {
        id: "luot-xau",
        accessorFn: (h) => (h.loai === "do" ? h.hong * 1000 + h.doDang : -1),
        header: ({ column }) => <DataGridColumnHeader title="Lượt hỏng, dừng" column={column} />,
        cell: ({ row: { original: h } }) => (h.loai === "do" && !chuaDo(h) ? <LuotXau h={h} /> : <span className="text-muted-foreground text-xs whitespace-normal">{h.loai === "do" ? "Sổ chưa có lượt nào ghi giờ" : LY_DO[h.t.lyDo]}</span>),
        size: 330,
        enableSorting: true,
      },
    ],
    [roles, so.nowMs],
  )
  const thieu = nguonThieuSo(so)
  const coNetDut = so.tacVu.some((t) => bayNgay(t, so.nowMs).some((n) => n.muc === "chua-ghi-gio"))
  const cu = so.napLuc === null || so.nowMs - so.napLuc > SO_CU_PHUT * 60_000
  const chon = so.tacVu.find((t) => t.id === mo) ?? null
  return (
    <div className="flex min-w-0 flex-col gap-3" data-luot-chay="" data-so-cu={cu ? "" : undefined}>
      {cu ? (
        <Alert variant="warning">
          <CircleAlertIcon aria-hidden="true" />
          <AlertTitle>Sổ lượt chạy ngừng cập nhật</AlertTitle>
          <AlertDescription>
            {so.napLuc === null ? "" : `Lần nạp cuối ${chuLuc(so.napLuc)}. `}Bảng dưới là số cũ; kiểm tác vụ «Nạp sổ lượt chạy» ở máy thu.
          </AlertDescription>
        </Alert>
      ) : null}
      <StatusGrid
        id="luot-chay"
        title={TIEU_DE}
        description={MO_TA}
        data={hang}
        columns={columns}
        tabs={TABS}
        getRowId={(h) => (h.loai === "do" ? h.t.id : `chua-do:${h.t.id}`)}
        footnote={
          <>
            {so.napLuc === null ? "" : `Sổ nạp lúc ${chuLuc(so.napLuc)}. `}
            {thieu.chua.length ? `Chưa đo tác vụ nào của ${thieu.chua.join(", ")}. ` : ""}
            {thieu.motPhan.length ? `Mới đo một phần: ${thieu.motPhan.join(", ")}. ` : ""}
            {coNetDut ? "Ô nét đứt: ngày ấy nhật ký của tác vụ chưa ghi giờ." : ""}
          </>
        }
      />
      <LuotChayNgan t={chon} roles={roles} onOpenChange={(open) => (open ? undefined : setMo(null))} />
    </div>
  )
}

function Khung({ children }: { children: React.ReactNode }) {
  return (
    <Frame id="luot-chay" spacing="default" className="w-full min-w-0 scroll-mt-4">
      <SectionHeader title={TIEU_DE} description={MO_TA} />
      <FramePanel>{children}</FramePanel>
    </Frame>
  )
}

export function LuotChayDangTai() {
  return (
    <Khung>
      <div className="flex flex-col gap-3" aria-busy="true" aria-label="Đang tải lượt chạy">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="grid grid-cols-[2fr_2fr_1fr_3fr] gap-4">
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
        ))}
      </div>
    </Khung>
  )
}

export function LuotChay({ ketQua, roles = {} }: { ketQua: SoLuotChayKetQua; roles?: SourceRoles }) {
  if (!ketQua.ok) {
    return (
      <Khung>
        <Alert variant="destructive" data-luot-chay-loi="">
          <CircleAlertIcon aria-hidden="true" />
          <AlertTitle>Không đọc được sổ lượt chạy</AlertTitle>
          <AlertDescription>Thử lại sau giây lát; nếu vẫn lỗi, kiểm cơ sở dữ liệu của máy thu.</AlertDescription>
          <AlertAction>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
              Thử lại
            </Button>
          </AlertAction>
        </Alert>
      </Khung>
    )
  }
  if (ketQua.data.napLuc === null) {
    return (
      <Khung>
        <Empty data-luot-chay-trong="">
          <EmptyHeader>
            <EmptyMedia variant="icon"><ActivityIcon aria-hidden="true" /></EmptyMedia>
            <EmptyTitle>Chưa có lượt chạy nào trong 7 ngày</EmptyTitle>
            <EmptyDescription>Tác vụ «Nạp sổ lượt chạy» ghi sổ mỗi 15 phút.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>Tải lại</Button>
          </EmptyContent>
        </Empty>
      </Khung>
    )
  }
  return <Bang so={ketQua.data} roles={roles} />
}
