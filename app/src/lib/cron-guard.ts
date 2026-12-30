import { createHash, timingSafeEqual } from "node:crypto"

/** Khoá cron ngắn hơn mức này coi như chưa đặt (Vercel khuyên ít nhất 16 ký tự). */
const DAI_TOI_THIEU = 16

const bam = (s: string) => createHash("sha256").update(s).digest()

/**
 * Cổng của route do Vercel cron gọi (HT114): Vercel tự gửi `Authorization: Bearer <CRON_SECRET>`. Môi trường chưa đặt khoá
 * → 503; header thiếu hay lệch → 401. Không phiên người, không OPS_API_TOKEN, không đọc cơ sở dữ liệu.
 */
export function kiemCron(req: Request): { ok: true } | { ok: false; res: Response } {
  const khoa = process.env.CRON_SECRET
  if (!khoa || khoa.length < DAI_TOI_THIEU) return { ok: false, res: Response.json({ error: "not_configured" }, { status: 503 }) }
  // So băm nên hai vế luôn cùng độ dài.
  if (!timingSafeEqual(bam(req.headers.get("authorization") ?? ""), bam(`Bearer ${khoa}`)))
    return { ok: false, res: Response.json({ error: "unauthorized" }, { status: 401 }) }
  return { ok: true }
}
