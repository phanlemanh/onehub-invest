import { Suspense } from "react"
import type { Metadata } from "next"
import { notFound } from "next/navigation"

import { ApiClientsContent } from "@/components/ops/api-clients/api-clients-content"
import { ApiClientsSkeleton } from "@/components/ops/api-clients/api-clients-skeleton"
import { RegionError } from "@/components/states/region-error"
import { getSessionUser } from "@/lib/auth"
import { BAC_VAI, QUYEN_OPS, vaiHieuLuc } from "@/lib/ops-access"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Khách API" }

/**
 * /ops/api-clients «Khách API» (PB16 ops-khach-api, ROADMAP §3 mục 65 câu 3, 4): owner tạo khách, cấp khoá (hiện một lần),
 * xoay, sửa thoả thuận; admin xem và thu hồi. Dưới admin → 404 như /ops/sources. Ghi qua POST /api/v1/ops/api-clients.
 */
export default async function ApiClientsPage() {
  const user = await getSessionUser()
  if (!user || BAC_VAI[vaiHieuLuc(user)] < BAC_VAI[QUYEN_OPS["api_client.read"].vai]) notFound()
  return (
    <RegionError what="danh sách khách API">
      <Suspense fallback={<ApiClientsSkeleton />}>
        <ApiClientsContent user={user} />
      </Suspense>
    </RegionError>
  )
}
