import type { ReactNode } from "react"

import { Frame, FrameDescription, FrameHeader, FramePanel, FrameTitle } from "@/components/reui/frame"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { CHUA_BIET } from "@/lib/ops/people-ho-so"

import { VungLoi } from "./person-vung-loi"

/** Bảy vùng của hồ sơ một người (NG2), theo thứ tự đọc; mã vùng ghi ở `data-ho-so-vung`. */
export const TIEU_DE_VUNG = {
  "lien-he": "Liên hệ",
  "hang-so": "Số hoạt động",
  "vung-hoat-dong": "Vùng hoạt động",
  "danh-sach-tin": "Danh sách tin",
  "lich-su": "Lịch sử hoạt động",
  "chan-dung": "Chân dung",
  "bang-chung": "Bằng chứng",
} as const

export type MaVung = keyof typeof TIEU_DE_VUNG

/** Khung một vùng: Frame có tiêu đề (h2) và mô tả một dòng; `id` để bản đồ, liên kết trỏ tới. */
export function VungKhung({ vung, mo, children, id }: { vung: MaVung; mo?: string; children: ReactNode; id?: string }) {
  return (
    <Frame spacing="default" className="w-full min-w-0" data-ho-so-vung={vung} id={id}>
      <FrameHeader>
        <FrameTitle role="heading" aria-level={2}>{TIEU_DE_VUNG[vung]}</FrameTitle>
        {mo && <FrameDescription>{mo}</FrameDescription>}
      </FrameHeader>
      <FramePanel>{children}</FramePanel>
    </Frame>
  )
}

/** Vùng đọc lỗi: khung vẫn đứng, trong khung là lỗi kèm Thử lại (AC-8). */
export function VungHong({ vung }: { vung: MaVung }) {
  return (
    <VungKhung vung={vung}>
      <VungLoi what={TIEU_DE_VUNG[vung].toLowerCase()} />
    </VungKhung>
  )
}

/** Ô thiếu dữ liệu: chữ «chưa biết», không để ô trống câm. */
export function ChuaBiet() {
  return <span className="text-muted-foreground">{CHUA_BIET}</span>
}

/** Trạng thái trống trong một vùng: tiêu đề, một dòng, tuỳ chọn một hành động. */
export function VungTrong({ tieuDe, mo, children }: { tieuDe: string; mo?: string; children?: ReactNode }) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{tieuDe}</EmptyTitle>
        {mo && <EmptyDescription>{mo}</EmptyDescription>}
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  )
}

/** Một dòng nhãn và giá trị trong danh sách `dl`. */
export function Dong({ nhan, children }: { nhan: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm" data-ho-so-dong={nhan}>
      <dt className="text-muted-foreground shrink-0">{nhan}</dt>
      <dd className="min-w-0 text-end wrap-anywhere">{children}</dd>
    </div>
  )
}
