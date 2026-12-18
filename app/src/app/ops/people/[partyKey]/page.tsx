import { Suspense } from "react"
import type { Metadata } from "next"

import { PersonContent } from "@/components/ops/people/person-content"
import { PersonSkeleton } from "@/components/ops/people/person-skeleton"
import { RegionError } from "@/components/states/region-error"
import { getSessionUser } from "@/lib/auth"
import { canAccessOps } from "@/lib/ops-access"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Hồ sơ người" }

/** /ops/people/[partyKey] «Hồ sơ người» (NG2): hồ sơ 360 một người trong danh bạ, `?tt=` lọc trạng thái tin, `?trang=` trang tin. Chỉ ở máy thu. */
export default async function PersonPage({
  params,
  searchParams,
}: {
  params: Promise<{ partyKey: string }>
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  const user = await getSessionUser()
  if (!user || !canAccessOps(user)) {
    return <p className="text-muted-foreground p-8 text-sm">Cần đăng nhập ops.</p>
  }
  const { partyKey } = await params
  const sp = (await searchParams) ?? {}
  const mot = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)
  return (
    <RegionError what="người trong danh bạ">
      <Suspense fallback={<PersonSkeleton />}>
        <PersonContent user={user} partyKey={partyKey} tt={mot(sp.tt)} trang={mot(sp.trang)} />
      </Suspense>
    </RegionError>
  )
}
