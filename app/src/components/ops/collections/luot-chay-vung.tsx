import { Suspense } from "react"

import { pool } from "@/lib/db"
import { docSoLuotChayAnToan } from "@/lib/luot-chay-doc"
import type { SourceRoles } from "@/lib/source-labels"

import { LuotChay, LuotChayDangTai } from "./luot-chay"

async function Doc({ nowMs, roles }: { nowMs: number; roles: SourceRoles }) {
  return <LuotChay ketQua={await docSoLuotChayAnToan(pool, nowMs)} roles={roles} />
}

/** Vùng «Lượt chạy 7 ngày» của máy thu: đọc sổ trong Suspense riêng, nên sổ chậm hay hỏng không giữ chân các vùng khác. */
export function LuotChayVung(props: { nowMs: number; roles: SourceRoles }) {
  return (
    <Suspense fallback={<LuotChayDangTai />}>
      <Doc {...props} />
    </Suspense>
  )
}
