import { kiemQuyen } from "@/lib/ops-access"
import { danhSachLo, moLo } from "@/lib/ops/review-batches"
import { chayLo, thanJson } from "@/lib/ops/review-batches-http"

export const dynamic = "force-dynamic"

/** GET /api/v1/ops/review/batches: lô mở được, lô đã quyết, và đề xuất ngoài lô kèm lý do (NB5). Quyền `review.decide`, không bearer. */
export async function GET(req: Request) {
  const q = await kiemQuyen(req, "review.decide")
  if (!q.ok) return q.res
  return chayLo(danhSachLo, { doc: true })
}

/** POST { field, promptVersion }: mở lô và rút mẫu. 201 lô mới, 200 lô đang chờ sẵn có, 409 ô đóng hay thiếu nguồn thẻ cài. */
export async function POST(req: Request) {
  const q = await kiemQuyen(req, "review.decide")
  if (!q.ok) return q.res
  const b = await thanJson(req)
  return chayLo((c) => moLo(c, { id: q.nguoi!.id, actor: q.actor }, b?.field, b?.promptVersion), { ma: (kq) => (kq.created ? 201 : 200) })
}
