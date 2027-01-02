/** Khung chung của chín đường `/api/v1/ops/review/batches/**` (NB5): chỉ ở máy thu, một giao dịch cho mỗi lời gọi, lỗi ra đúng mã. Quyền xét ở từng route. */
import { NextResponse } from "next/server"
import type { PoolClient } from "pg"

import { trongGiaoDich } from "../audit"
import { TuChoi } from "./review-batches"

/** Hết giờ chờ khoá, khoá vòng, và trạng thái lô vừa bị người khác đổi: thử lại được. */
const THU_LAI = new Set(["55P03", "40P01", "40001", "55000", "23505"])

export async function chayLo<T>(viec: (c: PoolClient) => Promise<T>, tra: { doc?: boolean; ma?: (kq: T) => number } = {}): Promise<Response> {
  if (process.env.VERCEL === "1") return NextResponse.json({ error: "Chỉ ở máy thu: hàng duyệt không rời máy thu" }, { status: 503 })
  try {
    const kq = await trongGiaoDich(async (c) => {
      await c.query(tra.doc ? "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY" : "SET LOCAL lock_timeout = '5s'")
      return viec(c)
    })
    const ma = tra.ma?.(kq) ?? 200
    return ma === 204 ? new Response(null, { status: 204 }) : NextResponse.json(kq, { status: ma })
  } catch (e) {
    if (e instanceof TuChoi) return NextResponse.json({ error: e.message, ...(e.reason && { reason: e.reason }) }, { status: e.status })
    if (THU_LAI.has((e as { code?: string }).code ?? "")) return NextResponse.json({ error: "Người khác đang thao tác trên lô này. Thử lại.", reason: "thu-lai" }, { status: 409 })
    console.error("review batch failed:", e instanceof Error ? e.message : e)
    return NextResponse.json({ error: "Không thực hiện được. Chưa có gì được ghi." }, { status: 500 })
  }
}

/** Số nguyên dương trên đường dẫn; sai khuôn thì 404 như dòng không có. */
export function soTrenDuong(s: string): number {
  if (!/^[1-9]\d{0,5}$/.test(s)) throw new TuChoi(404, "Không có dòng hay trang này")
  return Number(s)
}
/** Thân JSON là object; khác thì null. */
export async function thanJson(req: Request): Promise<Record<string, unknown> | null> {
  const b: unknown = await req.json().catch(() => null)
  return b && typeof b === "object" && !Array.isArray(b) ? (b as Record<string, unknown>) : null
}
