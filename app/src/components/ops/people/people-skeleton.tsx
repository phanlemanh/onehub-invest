import { Frame, FramePanel } from "@/components/reui/frame"
import { Skeleton } from "@/components/ui/skeleton"

/** Khung tải theo bố cục trang «Danh bạ người»: đầu trang + thanh lọc + bảng. */
export function PeopleSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Đang tải danh bạ người" data-people-skeleton="">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <Frame>
        <FramePanel className="flex flex-col gap-3">
          <Skeleton className="h-8 w-80 max-w-full" />
          {Array.from({ length: 10 }, (_, r) => (
            <Skeleton key={r} className="h-6 w-full" />
          ))}
        </FramePanel>
      </Frame>
    </div>
  )
}

/** Khung chờ riêng của hàng số (NG3): năm ô theo lưới của StatTiles. */
export function HangSoSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true" aria-label="Đang tải hàng số" data-people-cho="hang-so">
      {Array.from({ length: 5 }, (_, i) => (
        <Frame key={i}>
          <FramePanel className="flex flex-col gap-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-40 max-w-full" />
          </FramePanel>
        </Frame>
      ))}
    </div>
  )
}

/** Khung chờ riêng của bảng môi giới (NG3), đặt trong Frame «Người» dưới bộ lọc. */
export function DanhSachSkeleton() {
  return (
    <FramePanel className="flex flex-col gap-3" aria-busy="true" aria-label="Đang tải danh sách" data-people-cho="danh-sach">
      {Array.from({ length: 10 }, (_, r) => (
        <Skeleton key={r} className="h-6 w-full" />
      ))}
    </FramePanel>
  )
}
