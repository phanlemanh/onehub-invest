import { kiemQuyen } from "@/lib/ops-access"
import { baiCuaDong } from "@/lib/ops/review-batches"
import { chayLo, soTrenDuong } from "@/lib/ops/review-batches-http"
import { loadReviewMedia } from "@/lib/ops/review-media"

export const dynamic = "force-dynamic"

/** GET /api/v1/ops/review/batches/<lô>/rows/<n>/post: chữ bài và ảnh của một dòng, không kèm giá trị hay mã đề xuất để thẻ cài không tự lộ. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const q = await kiemQuyen(req, "review.decide")
  if (!q.ok) return q.res
  const { id, n } = await params
  return chayLo(async (c) => {
    const so = soTrenDuong(n)
    const { text, offerId } = await baiCuaDong(c, id, so)
    const media = await loadReviewMedia([{ id: so, item_type: "agent_output", evidence: { offer_id: offerId } }], q.nguoi, (t, v) => c.query(t, v))
    return { text, images: media[so]?.offer ?? [] }
  }, { doc: true })
}
