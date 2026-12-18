import { Suspense } from "react"
import type { Metadata } from "next"

import { PeopleContent } from "@/components/ops/people/people-content"
import { PeopleSkeleton } from "@/components/ops/people/people-skeleton"
import { RegionError } from "@/components/states/region-error"
import { getSessionUser } from "@/lib/auth"
import { canAccessOps } from "@/lib/ops-access"
import { parseLocMoiGioi } from "@/lib/ops/people-loc-url"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Danh bạ người" }

/**
 * /ops/people «Danh bạ người» (`danh-ba-nguoi-tren-ops`): người đăng tin theo nguồn S0x, số tin, bí danh; 100 người mỗi
 * trang (`?source=`, `?q=`, `?page=`). Chỉ ở máy thu; vai Người xem không thấy giá trị bí danh.
 * Có bảng NG1: danh sách môi giới (`danh-sach-moi-gioi`) thêm `?area= ?project= ?activity= ?contact= ?brokers= ?empty=
 * ?person=`; giá trị lạ bỏ lọc ấy (`parseLocMoiGioi`).
 */
export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>
}) {
  const user = await getSessionUser()
  if (!user || !canAccessOps(user)) {
    return <p className="text-muted-foreground p-8 text-sm">Cần đăng nhập ops.</p>
  }
  const sp = await searchParams
  const loc = parseLocMoiGioi(sp)
  loc.q = loc.q.slice(0, 100)
  return (
    <RegionError what="danh bạ người">
      <Suspense fallback={<PeopleSkeleton />}>
        <PeopleContent user={user} loc={loc} />
      </Suspense>
    </RegionError>
  )
}
