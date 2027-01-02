import { kiemQuyen } from "@/lib/ops-access"
import { soatLai } from "@/lib/ops/review-batches"
import { chayLo } from "@/lib/ops/review-batches-http"

export const dynamic = "force-dynamic"

/** POST /api/v1/ops/review/batches/<lô>/recheck: mở vòng soát thứ hai bằng mẫu mới và thẻ cài mới. Chỉ khi vòng một bắt thiếu thẻ cài. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const q = await kiemQuyen(req, "review.decide")
  if (!q.ok) return q.res
  const { id } = await params
  return chayLo((c) => soatLai(c, { id: q.nguoi!.id, actor: q.actor }, id))
}
