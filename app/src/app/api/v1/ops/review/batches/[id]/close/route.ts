import { kiemQuyen } from "@/lib/ops-access"
import { chotLo } from "@/lib/ops/review-batches"
import { chayLo, thanJson } from "@/lib/ops/review-batches-http"

export const dynamic = "force-dynamic"

/** POST /api/v1/ops/review/batches/<lô>/close { round }: chốt vòng soát. Máy chủ tự đếm từ dấu đã lưu; 409 khi thiếu trang, đã chốt hay máy khách tự khai số. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const q = await kiemQuyen(req, "review.decide")
  if (!q.ok) return q.res
  const { id } = await params
  const b = await thanJson(req)
  return chayLo((c) => chotLo(c, { id: q.nguoi!.id, actor: q.actor }, id, b))
}
