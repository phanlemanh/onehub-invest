"use client"

// NK2 thước vận hành nguồn kho — khối «Nguồn kho» của /ops/collections, khung theo @reui/solution-dev-ops-6 (dải đầu
// SectionHeader + panel). Mỗi nguồn họ kho một FramePanel trong lưới: lần thu gần nhất, dòng nạp, biến động, tổng dòng,
// cảnh báo kèm câu lý do. Đỏ → vàng → đạt → mờ (thứ tự do lib/nguon-kho.ts xếp). Chỉ đọc.
import { useRouter } from "next/navigation"
import { CircleAlertIcon, DatabaseIcon, RotateCwIcon } from "lucide-react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge, type BadgeProps } from "@/components/reui/badge"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { fmtInt, fmtPct, fmtVnDateTime } from "@/lib/format"
import type { NguonKhoKetQua, TheNguonKho } from "@/lib/nguon-kho"
import { cn } from "@/lib/utils"

import { SectionHeader } from "./section"

const TIEU_DE = "Nguồn kho"
const MO_TA = "Mỗi nguồn danh mục một thẻ: lần thu gần nhất, dòng đã nạp, biến động so với lần trước."
const LENH_DO = "node pipeline/do-lam-giau.mjs --write"

const NHAN: Record<TheNguonKho["status"], { label: string; variant: NonNullable<BadgeProps["variant"]> }> = {
  fail: { label: "Cần xử lý", variant: "destructive-light" },
  warn: { label: "Cảnh báo", variant: "warning-light" },
  pass: { label: "Đạt", variant: "success-light" },
  skip: { label: "Không đo", variant: "secondary" },
}

function chuBienDong(t: TheNguonKho): string {
  if (!t.bienDong) return t.lanThu ? "chưa có lần trước để so" : "—"
  const { dong, tiLe } = t.bienDong
  const dau = dong > 0 ? "+" : dong < 0 ? "−" : "±"
  return `${dau}${fmtInt(Math.abs(dong))} dòng${tiLe === null ? "" : ` (${dau}${fmtPct(Math.abs(tiLe))})`}`
}

function TheKho({ t }: { t: TheNguonKho }) {
  const nhan = NHAN[t.status]
  return (
    <FramePanel className={cn("flex min-w-0 flex-col gap-3", t.status === "skip" && "text-muted-foreground")} data-nguon-kho-the={t.code} data-status={t.status}>
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-foreground text-sm font-semibold tracking-tight">{t.code}</span>
        <span className="text-muted-foreground truncate text-xs">{t.trangThaiNguon}</span>
        <Badge variant={nhan.variant} className="ms-auto">{nhan.label}</Badge>
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <dt className="text-muted-foreground text-xs">Lần thu gần nhất</dt>
        <dd className="text-end text-xs tabular-nums">{t.lanGan ? fmtVnDateTime(t.lanGan.luc) : "chưa có"}</dd>
        <dt className="text-muted-foreground text-xs">Dòng nạp lần đó</dt>
        <dd className="text-end font-medium tabular-nums">{t.lanGan ? fmtInt(t.lanGan.dong) : "—"}</dd>
        <dt className="text-muted-foreground text-xs">So lần trước</dt>
        <dd className="text-end tabular-nums">{chuBienDong(t)}</dd>
        <dt className="text-muted-foreground text-xs">Tổng dòng · {fmtInt(t.bangKhai)} bảng nạp</dt>
        <dd className="text-end tabular-nums">{fmtInt(t.tongDong)}</dd>
      </dl>
      {t.canhBao.length ? (
        <ul className="flex flex-col gap-1">
          {t.canhBao.map((c) => (
            <li key={c.ma} className="flex items-start gap-2 text-xs" data-canh-bao={c.ma}>
              <Badge variant={c.muc === "do" ? "destructive-light" : "warning-light"} className="shrink-0">{c.muc === "do" ? "Đỏ" : "Vàng"}</Badge>
              <span className="min-w-0 pt-0.5">{c.lyDo}</span>
            </li>
          ))}
        </ul>
      ) : t.status === "skip" && t.lyDo ? (
        <p className="text-xs">Không đo: {t.lyDo}</p>
      ) : null}
    </FramePanel>
  )
}

/** Dòng giờ đo; trên cloud nói rõ độ trễ của đường đồng bộ. */
function MoTa({ doLuc, cloud }: { doLuc: string | null; cloud: boolean }) {
  return (
    <span className="flex flex-col gap-0.5">
      <span>{MO_TA}</span>
      {doLuc ? (
        <span className="tabular-nums" data-nguon-kho-do-luc="">
          Đo lúc {fmtVnDateTime(doLuc)}{cloud ? " · máy chủ thấy số sau lượt đồng bộ kế, trễ tới khoảng 75 phút" : ""}
        </span>
      ) : null}
    </span>
  )
}

export function NguonKho({ ketQua, cloud = false }: { ketQua: NguonKhoKetQua; cloud?: boolean }) {
  const router = useRouter()
  const doLuc = ketQua.ok ? ketQua.data.doLuc : null
  return (
    <Frame id="nguon-kho" spacing="default" className="w-full min-w-0 scroll-mt-4" data-nguon-kho="">
      <SectionHeader title={TIEU_DE} description={<MoTa doLuc={doLuc} cloud={cloud} />} />
      {!ketQua.ok ? (
        <FramePanel>
          <Alert variant="destructive" data-nguon-kho-loi="">
            <CircleAlertIcon aria-hidden="true" />
            <AlertTitle>Không đọc được số đo nguồn kho</AlertTitle>
            <AlertDescription>Thử lại sau giây lát; nếu vẫn lỗi, kiểm tác vụ đo giờ ở máy thu.</AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm" onClick={() => router.refresh()}>
                <RotateCwIcon data-icon="inline-start" aria-hidden="true" />
                Thử lại
              </Button>
            </AlertAction>
          </Alert>
        </FramePanel>
      ) : !ketQua.data.the.length ? (
        <FramePanel>
          <Empty data-nguon-kho-trong="">
            <EmptyHeader>
              <EmptyMedia variant="icon"><DatabaseIcon aria-hidden="true" /></EmptyMedia>
              <EmptyTitle>Chưa có số đo nguồn kho</EmptyTitle>
              <EmptyDescription>
                Tác vụ đo giờ ghi số sau lượt chạy kế. Chạy ngay ở máy thu: <code className="font-mono text-xs">{LENH_DO}</code>
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </FramePanel>
      ) : (
        <div className="grid grid-cols-1 gap-1 md:grid-cols-2 xl:grid-cols-3">
          {ketQua.data.the.map((t) => <TheKho key={t.code} t={t} />)}
        </div>
      )}
    </Frame>
  )
}

/** Khung chờ cùng bố cục (lưới ba thẻ). */
export function NguonKhoSkeleton() {
  return (
    <Frame spacing="default" className="w-full min-w-0" data-nguon-kho-dang-tai="">
      <SectionHeader title={TIEU_DE} description={MO_TA} />
      <div className="grid grid-cols-1 gap-1 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <FramePanel key={i} className="flex flex-col gap-3">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-16 w-full" />
          </FramePanel>
        ))}
      </div>
    </Frame>
  )
}
