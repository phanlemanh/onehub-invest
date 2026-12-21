"use client"

// NK2 thước vận hành nguồn kho — khối «Nguồn kho» của /ops/collections, khung theo @reui/solution-dev-ops-6 (dải đầu
// SectionHeader + panel). Mỗi nguồn họ kho một FramePanel trong lưới: lần thu gần nhất, dòng nạp, biến động, tổng dòng,
// cảnh báo kèm câu lý do. Đỏ → vàng → đạt → mờ (thứ tự do lib/nguon-kho.ts xếp). Chỉ đọc.
import { CircleAlertIcon, DatabaseIcon, RotateCwIcon } from "lucide-react"

import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge, type BadgeProps } from "@/components/reui/badge"
import { Frame, FramePanel } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { fmtInt, fmtPct, fmtVnDateTime } from "@/lib/format"
import { sourceStatusLabel } from "@/lib/source-status-labels"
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

/** `stale`: bản tin máy thu cũ — nhãn và số giữ nguyên, chữ mờ, «Đạt» không còn xanh (ADR-0014, như lưới Khoá an toàn). */
function TheKho({ t, stale }: { t: TheNguonKho; stale: boolean }) {
  const nhan = NHAN[t.status]
  return (
    <FramePanel className={cn("flex min-w-0 flex-col gap-3", (stale || t.status === "skip") && "text-muted-foreground")} data-nguon-kho-the={t.code} data-status={t.status}>
      <div className="flex min-w-0 items-center gap-2">
        <span className="text-foreground text-sm font-semibold tracking-tight">{t.code}</span>
        <span className="text-muted-foreground truncate text-xs">{sourceStatusLabel(t.trangThaiNguon).label}</span>
        <Badge variant={stale && t.status === "pass" ? "secondary" : nhan.variant} className="ms-auto">{nhan.label}</Badge>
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
      ) : t.status === "skip" ? (
        <p className="text-xs">Không đo: mã nguồn đang «{sourceStatusLabel(t.trangThaiNguon).label}»</p>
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

export function NguonKho({ ketQua, cloud = false, stale = false }: { ketQua: NguonKhoKetQua; cloud?: boolean; stale?: boolean }) {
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
              {/* Tải lại cả trang như các vùng Ops khác: khối lỗi đọc nằm ở máy chủ, và trang này còn được dựng không router. */}
              <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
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
          {ketQua.data.the.map((t) => <TheKho key={t.code} t={t} stale={stale} />)}
        </div>
      )}
    </Frame>
  )
}

