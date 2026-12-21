import { Frame, FramePanel } from "@/components/reui/frame"
import { Skeleton } from "@/components/ui/skeleton"

import { TIEU_DE_VUNG, VungKhung, type MaVung } from "./person-vung"

/** Khung chờ của một vùng, đúng lưới của vùng ấy (AC-8: mỗi vùng một khung chờ riêng). */
export function VungSkeleton({ vung }: { vung: MaVung }) {
  if (vung === "hang-so") {
    return (
      <section className="flex flex-col gap-3" data-ho-so-cho={vung} aria-busy="true" aria-label={TIEU_DE_VUNG[vung]}>
        <Skeleton className="h-5 w-32" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Frame key={i}>
              <FramePanel className="flex flex-col gap-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-16" />
              </FramePanel>
            </Frame>
          ))}
        </div>
      </section>
    )
  }
  const dong = vung === "danh-sach-tin" ? 8 : vung === "lien-he" || vung === "chan-dung" ? 5 : 4
  return (
    <div data-ho-so-cho={vung} aria-busy="true">
      <VungKhung vung={vung}>
        <div className="flex flex-col gap-3">
          {vung === "vung-hoat-dong" && <Skeleton className="h-64 w-full" />}
          {Array.from({ length: dong }, (_, i) => (
            <Skeleton key={i} className="h-5 w-full" />
          ))}
        </div>
      </VungKhung>
    </div>
  )
}

/** Khung chờ cả trang trước khi biết người là ai (đầu trang + hai cột). */
export function PersonSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-16 w-full" />
      <VungSkeleton vung="hang-so" />
    </div>
  )
}
