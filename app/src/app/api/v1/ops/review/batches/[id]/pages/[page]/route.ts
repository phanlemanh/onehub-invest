import { kiemQuyen } from "@/lib/ops-access"
import { luuTrang } from "@/lib/ops/review-batches"
import { chayLo, soTrenDuong, thanJson } from "@/lib/ops/review-batches-http"

export const dynamic = "force-dynamic"

/** PUT /api/v1/ops/review/batches/<lô>/pages/<trang> { round, flagged, seen }: lưu dấu Sai của trang và đánh dấu đã soát. 204; 409 khi sai vòng, đã chốt hay người khác vừa sửa. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string; page: string }> }) {
  const q = await kiemQuyen(req, "review.decide")
  if (!q.ok) return q.res
  const { id, page } = await params
  const b = await thanJson(req)
  return chayLo((c) => luuTrang(c, { id: q.nguoi!.id, actor: q.actor }, id, soTrenDuong(page), b), { ma: () => 204 })
}
