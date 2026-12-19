"use client"

import { useCallback, type ReactNode } from "react"
import Link from "next/link"
import { ChevronLeftIcon, ChevronRightIcon, InfoIcon, SearchXIcon, UsersIcon } from "lucide-react"

import { LocalOnlyAlert } from "@/components/ops/local-only-alert"
import { PageHeader } from "@/components/page/page-header"
import { Alert, AlertDescription, AlertTitle } from "@/components/reui/alert"
import { Badge } from "@/components/reui/badge"
import { Frame, FrameDescription, FrameFooter, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { fmtInt } from "@/lib/format"
import type { LocNguoi, TongQuan } from "@/lib/ops/people"
import type { MucKhu } from "@/lib/ops/people-loc"
import { hrefLoc, type LocMoiGioi } from "@/lib/ops/people-loc-url"

import { PeopleFilter } from "./people-filter"
import { PeopleFilters } from "./people-filters"
import { PeopleMoiGioiTable } from "./people-moi-gioi-table"
import { BO_DU_AN, BO_TIM, CHUA_CO_NG1, CHUA_CO_NG1_MO, chuaAiKhop, LENH_DUNG, XEP_THEO_KHU, type HangMoiGioi, type HangNguoi } from "./people-text"
import { PeopleTable } from "./people-table"

/**
 * /ops/people «Danh bạ người» (`danh-ba-nguoi-tren-ops`) — người bán theo nguồn S0x, số tin đã đăng, bí danh; nhãn
 * môi giới là suy luận chỉ hiển thị. Chỉ ở máy thu: trên cloud trang dừng ở cảnh báo, không truy vấn danh bạ.
 */

export const CRUMBS = [{ label: "Vận hành", href: "/ops" }, { label: "Danh bạ người" }]
const DESCRIPTION = "Người đăng tin theo từng nguồn, số tin đã đăng và các bí danh. Nhãn môi giới là suy luận, không lưu."

export type PeopleProps =
  | { mode: "cloud" }
  | {
      mode: "local"
      /** Vai xem được bí danh mới có ô tìm (che-tim-bi-danh-viewer). */
      coTim: boolean
      /** Vai không xem được bí danh đã gõ ?q= — máy chủ đã bỏ, trang báo một dòng. */
      boTim: boolean
      tong: TongQuan
      loc: LocNguoi
      rows: HangNguoi[]
      total: number
      page: number
      pages: number
      /** DB chưa có bảng NG1: danh sách như trước vòng NG3, kèm Alert «Chưa có số tổng hợp». */
      chuaCoNg1?: boolean
    }
  | {
      /** Đường NG3 (bảng NG1 có): hàng số và danh sách là hai vùng máy chủ, mỗi vùng tự bắt lỗi, khung chờ riêng. */
      mode: "moi-gioi"
      tong: TongQuan
      loc: LocMoiGioi
      coTim: boolean
      coLienHe: boolean
      /** Đang xếp theo «Điểm theo khu» (lọc khu hay dự án, vai Vận hành). */
      theoKhu: boolean
      mucKhu: MucKhu | null
      /** Ô lọc dự án: vùng máy chủ riêng có khung chờ (câu mục lọc dự án chậm, AC-3 Known limits). */
      oDuAn: ReactNode
      hangSo: ReactNode
      danhSach: ReactNode
    }

/** Đường dẫn giữ lọc, đổi trang. */
function trang(loc: LocNguoi, page: number): string {
  const p = new URLSearchParams()
  if (loc.source) p.set("source", loc.source)
  if (loc.q.trim()) p.set("q", loc.q.trim())
  if (page > 1) p.set("page", String(page))
  const s = p.toString()
  return s ? `/ops/people?${s}` : "/ops/people"
}

function DanhBaRong() {
  return (
    <Empty className="border" data-people-empty="danh-ba">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Danh bạ người chưa có ai</EmptyTitle>
        <EmptyDescription>
          Dựng danh bạ từ tin đã nạp bằng lệnh <code className="font-mono text-xs">{LENH_DUNG}</code> trên máy thu.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function LocRong() {
  return (
    <Empty data-people-empty="loc">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Không có người khớp bộ lọc</EmptyTitle>
        <EmptyDescription>Đổi nguồn hoặc chữ tìm, hay xem lại toàn bộ danh bạ.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/ops/people" />}>
          Xoá lọc
        </Button>
      </EmptyContent>
    </Empty>
  )
}

export function PeopleView(props: PeopleProps) {
  if (props.mode === "cloud") {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader crumbs={CRUMBS} title="Danh bạ người" stats={[]} description={DESCRIPTION} />
        <LocalOnlyAlert title="Chỉ ở máy thu">
          Danh bạ người chỉ nằm ở máy thu, không lên máy chủ. Mở cổng Ops trên máy thu để xem.
        </LocalOnlyAlert>
      </div>
    )
  }
  if (props.mode === "moi-gioi") return <MoiGioiView {...props} />
  const { tong, loc, rows, total, page, pages, coTim, boTim, chuaCoNg1 } = props
  const stats =
    tong.nguoi > 0
      ? [
          `${fmtInt(tong.nguoi)} người đang dùng`,
          `${fmtInt(tong.vaiSong)} vai Người đăng`,
          tong.theoNguon.map((n) => `${n.source} ${fmtInt(n.nguoi)}`).join(" · "),
        ]
      : []
  return (
    <div className="flex flex-col gap-6">
      <PageHeader crumbs={CRUMBS} title="Danh bạ người" stats={stats} description={DESCRIPTION} />
      {chuaCoNg1 && (
        <Alert variant="info" data-people-chua-ng1="">
          <InfoIcon aria-hidden="true" />
          <AlertTitle>{CHUA_CO_NG1}</AlertTitle>
          <AlertDescription>
            <p>{CHUA_CO_NG1_MO}</p>
          </AlertDescription>
        </Alert>
      )}
      {tong.nguoi === 0 ? (
        <DanhBaRong />
      ) : (
        <Frame spacing="default" className="w-full min-w-0">
          <FrameHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-0.5">
              <FrameTitle role="heading" aria-level={2}>Người</FrameTitle>
              <FrameDescription>{coTim ? "Người có SĐT lên trước, rồi đến người nhiều tin hơn." : "Xếp theo số tin đã đăng, nhiều nhất trước."}</FrameDescription>
            </div>
            <PeopleFilter sources={tong.theoNguon.map((n) => n.source)} source={loc.source} q={loc.q} coTim={coTim} />
          </FrameHeader>
          <FramePanel className="flex flex-col gap-3">
            {boTim && (
              <p className="text-muted-foreground text-sm" data-people-bo-tim="">
                {BO_TIM}
              </p>
            )}
            {total === 0 ? <LocRong /> : <PeopleTable rows={rows} />}
          </FramePanel>
          {total > 0 && (
            <FrameFooter className="flex-row flex-wrap items-center justify-between gap-2">
              <span className="text-muted-foreground text-sm tabular-nums" data-people-trang="">
                Trang {fmtInt(page)}/{fmtInt(pages)} · {fmtInt(total)} người khớp
              </span>
              <div className="flex items-center gap-2">
                {page > 1 && (
                  <Button variant="outline" size="sm" nativeButton={false} render={<Link href={trang(loc, page - 1)} />}>
                    <ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
                    Trang trước
                  </Button>
                )}
                {page < pages && (
                  <Button variant="outline" size="sm" nativeButton={false} render={<Link href={trang(loc, page + 1)} />}>
                    Trang sau
                    <ChevronRightIcon data-icon="inline-end" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </FrameFooter>
          )}
        </Frame>
      )}
    </div>
  )
}

function statsCua(tong: TongQuan): string[] {
  return tong.nguoi > 0
    ? [
        `${fmtInt(tong.nguoi)} người đang dùng`,
        `${fmtInt(tong.vaiSong)} vai Người đăng`,
        tong.theoNguon.map((n) => `${n.source} ${fmtInt(n.nguoi)}`).join(" · "),
      ]
    : []
}

/** Trang theo đường NG3: đầu trang, vùng hàng số, rồi Frame «Người» có bộ lọc và vùng danh sách. */
function MoiGioiView(props: Extract<PeopleProps, { mode: "moi-gioi" }>) {
  const { tong, loc, coTim, coLienHe, theoKhu, mucKhu, oDuAn, hangSo, danhSach } = props
  return (
    <div className="flex flex-col gap-6">
      <PageHeader crumbs={CRUMBS} title="Danh bạ người" stats={statsCua(tong)} description={DESCRIPTION} />
      {tong.nguoi === 0 ? (
        <DanhBaRong />
      ) : (
        <>
          {hangSo}
          <Frame spacing="default" className="w-full min-w-0">
            <FrameHeader className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <FrameTitle role="heading" aria-level={2}>Người</FrameTitle>
                  <FrameDescription>
                    {!coLienHe
                      ? "Xếp theo số tin sống, nhiều nhất trước."
                      : theoKhu
                        ? "Xếp theo điểm tiềm năng nhân tỉ lệ tin sống nằm trong khu, dự án đã lọc."
                        : "Xếp theo điểm tiềm năng, cao nhất trước."}
                  </FrameDescription>
                </div>
                {theoKhu && (
                  <Badge variant="info-light" data-people-theo-khu="">
                    {XEP_THEO_KHU}
                  </Badge>
                )}
              </div>
              <PeopleFilters
                loc={loc}
                sources={tong.theoNguon.map((n) => n.source)}
                mucKhu={mucKhu}
                oDuAn={oDuAn}
                coTim={coTim}
                coLienHe={coLienHe}
              />
            </FrameHeader>
            {danhSach}
          </Frame>
        </>
      )}
    </div>
  )
}

function LocRongMoiGioi({ source }: { source: string | null }) {
  return (
    <Empty data-people-empty="loc">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchXIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>Không có người khớp bộ lọc</EmptyTitle>
        <EmptyDescription>
          {source ? `${chuaAiKhop(source)} với bộ lọc này. Đổi lọc khác hay xem mọi nguồn.` : "Đổi khu, dự án, liên hệ hay chữ tìm, hoặc xem lại toàn bộ danh bạ."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="outline" size="sm" nativeButton={false} render={<Link href="/ops/people" />}>
          Xoá lọc
        </Button>
      </EmptyContent>
    </Empty>
  )
}

/**
 * Nội dung vùng danh sách (NG3), dựng sau khi máy chủ đọc xong: bảng một trang (thứ tự của máy chủ), lời danh sách rỗng,
 * phân trang giữ lọc. Bấm tên đẩy `?person=` để mở sheet xem nhanh.
 */
export function DanhSachMoiGioi({
  rows,
  total,
  page,
  pages,
  loc,
  coDiem,
  boTim,
  boDuAn = false,
}: {
  rows: HangMoiGioi[]
  total: number
  page: number
  pages: number
  loc: LocMoiGioi
  coDiem: boolean
  boTim: boolean
  /** «Chưa biết khu» cùng dự án: báo đã bỏ lọc dự án. */
  boDuAn?: boolean
}) {
  const hrefNguoi = useCallback((k: string) => hrefLoc({ ...loc, page }, { person: k }), [loc, page])
  return (
    <>
      <FramePanel className="flex flex-col gap-3" data-people-vung="danh-sach">
        {boTim && (
          <p className="text-muted-foreground text-sm" data-people-bo-tim="">
            {BO_TIM}
          </p>
        )}
        {boDuAn && (
          <p className="text-muted-foreground text-sm" data-people-bo-du-an="">
            {BO_DU_AN}
          </p>
        )}
        {total === 0 ? <LocRongMoiGioi source={loc.source} /> : <PeopleMoiGioiTable rows={rows} coDiem={coDiem} hrefNguoi={hrefNguoi} />}
      </FramePanel>
      {total > 0 && (
        <FrameFooter className="flex-row flex-wrap items-center justify-between gap-2">
          <span className="text-muted-foreground text-sm tabular-nums" data-people-trang="">
            Trang {fmtInt(page)}/{fmtInt(pages)} · {fmtInt(total)} người khớp
          </span>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href={hrefLoc({ ...loc, person: null }, { page: page - 1 })} />}>
                <ChevronLeftIcon data-icon="inline-start" aria-hidden="true" />
                Trang trước
              </Button>
            )}
            {page < pages && (
              <Button variant="outline" size="sm" nativeButton={false} render={<Link href={hrefLoc({ ...loc, person: null }, { page: page + 1 })} />}>
                Trang sau
                <ChevronRightIcon data-icon="inline-end" aria-hidden="true" />
              </Button>
            )}
          </div>
        </FrameFooter>
      )}
    </>
  )
}
