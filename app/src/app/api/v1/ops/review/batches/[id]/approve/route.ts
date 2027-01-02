import { kiemQuyen } from "@/lib/ops-access"
import { chapThuanLo } from "@/lib/ops/review-batches"
import { chayLo } from "@/lib/ops/review-batches-http"

export const dynamic = "force-dynamic"

/** POST /api/v1/ops/review/batches/<lô>/approve: ghi các đề xuất còn đủ điều kiện của lô đã đạt, trong một giao dịch. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const q = await kiemQuyen(req, "review.decide")
  if (!q.ok) return q.res
  const { id } = await params
  return chayLo((c) => chapThuanLo(c, { id: q.nguoi!.id, actor: q.actor }, id))
}
