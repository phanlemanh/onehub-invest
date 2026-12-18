import { Suspense } from "react"

import type { SourceNameEntry } from "@/lib/mask-source-names"
import type { TrangThaiLoc } from "@/lib/ops/people-ho-so"

import { VungBangChung } from "./person-bang-chung"
import { VungChanDung } from "./person-chan-dung"
import { VungHangSo } from "./person-hang-so"
import { VungLichSu } from "./person-lich-su"
import { VungLienHe } from "./person-lien-he"
import { VungSkeleton } from "./person-skeleton"
import { VungTin } from "./person-tin"
import { VungHoatDong } from "./person-vung-hoat-dong"

export type PersonBodyProps = {
  partyKey: string
  source: string
  xem: boolean
  entries: SourceNameEntry[]
  loc: { tt: TrangThaiLoc; trang: number }
}

/**
 * Thân hồ sơ một người (NG2), dùng chung cho trang và sheet xem nhanh của NG3 (cùng lý do DealBody). Bảy vùng, mỗi vùng tự
 * đọc, tự bắt lỗi và có khung chờ riêng. Từ `lg`: hàng số trải ngang; vùng hoạt động cạnh cột bên (liên hệ, chân dung); danh
 * sách tin, lịch sử, bằng chứng trải ngang (bảng mười cột cần bề rộng). Hẹp hơn: một cột, liên hệ đứng đầu.
 */
export function PersonBody({ partyKey, source, xem, entries, loc }: PersonBodyProps) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" data-ho-so-than={partyKey}>
      <div className="flex min-w-0 flex-col gap-6 lg:col-start-2 lg:row-start-2">
        <Suspense fallback={<VungSkeleton vung="lien-he" />}>
          <VungLienHe partyKey={partyKey} source={source} xem={xem} entries={entries} />
        </Suspense>
        <Suspense fallback={<VungSkeleton vung="chan-dung" />}>
          <VungChanDung partyKey={partyKey} />
        </Suspense>
      </div>
      <div className="min-w-0 lg:col-span-2 lg:row-start-1">
        <Suspense fallback={<VungSkeleton vung="hang-so" />}>
          <VungHangSo partyKey={partyKey} />
        </Suspense>
      </div>
      <div className="min-w-0 lg:col-start-1 lg:row-start-2">
        <Suspense fallback={<VungSkeleton vung="vung-hoat-dong" />}>
          <VungHoatDong partyKey={partyKey} />
        </Suspense>
      </div>
      <div className="flex min-w-0 flex-col gap-6 lg:col-span-2 lg:row-start-3">
        <Suspense fallback={<VungSkeleton vung="danh-sach-tin" />}>
          <VungTin partyKey={partyKey} loc={loc} />
        </Suspense>
        <Suspense fallback={<VungSkeleton vung="lich-su" />}>
          <VungLichSu partyKey={partyKey} />
        </Suspense>
        <Suspense fallback={<VungSkeleton vung="bang-chung" />}>
          <VungBangChung partyKey={partyKey} xem={xem} entries={entries} />
        </Suspense>
      </div>
    </div>
  )
}
