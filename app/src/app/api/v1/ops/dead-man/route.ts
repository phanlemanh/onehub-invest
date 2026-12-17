import { kiemTokenMay } from "@/lib/token-may"

import { traThan } from "./chon-truong"

export const dynamic = "force-dynamic"

/**
 * GET /api/v1/ops/dead-man — VH4: job lịch ngoài máy (GitHub Actions) đọc mốc đẩy facts và trạng thái S03. Chỉ token máy
 * scope `ops:dead-man` (bearer chung OPS_API_TOKEN → 403); thân đúng `{ pushed_at, s03: { connected, down_since } }`.
 */
export async function GET(req: Request) {
  const t = await kiemTokenMay(req, "ops:dead-man")
  if (!t.ok) return t.res
  return traThan()
}
