import { kiemQuyen } from "@/lib/ops-access"
import { chiTietLo } from "@/lib/ops/review-batches"
import { chayLo } from "@/lib/ops/review-batches-http"

export const dynamic = "force-dynamic"

/** GET /api/v1/ops/review/batches/<lô>: mọi dòng của vòng soát hiện tại, trang đã soát, kết quả khi đã chốt. Không nói dòng nào là thẻ cài trước khi chốt. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const q = await kiemQuyen(req, "review.decide")
  if (!q.ok) return q.res
  const { id } = await params
  return chayLo((c) => chiTietLo(c, id), { doc: true })
}
