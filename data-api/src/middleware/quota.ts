import { createMiddleware } from "hono/factory";
import type { Pool } from "pg";

import type { ApiKeyContext } from "./auth.js";

/**
 * Hạn mức lượt gọi mỗi ngày (PB15). Gắn SAU `layerGrant`: chỉ lời gọi có khoá hợp lệ, đã qua lớp, mới đếm.
 *
 * - Trần = `daily_call_quota` của thoả thuận đang hiệu lực của KHÁCH (PB13 Hỏi-3), áp lên tổng lượt hôm nay của mọi khoá của
 *   khách; ghi theo khoá vào `api_usage_daily` (PK key_id, day).
 * - Ngày = ngày lịch giờ Việt Nam (UTC+7, không đổi giờ mùa).
 * - Một câu nguyên tử: cùng khoá thì `ON CONFLICT DO UPDATE` khoá dòng và đọc bản mới nhất của `calls`; khác khoá của cùng khách
 *   đọc theo ảnh chụp đầu câu (có thể vượt trần tối đa số khoá − 1 lượt khi gọi cùng giây — design §2.2).
 * - Chỉ đếm lượt được phục vụ: lời gọi vượt trần trả 429 và không tăng `calls`.
 * - Câu đếm lỗi → 503 USAGE_UNAVAILABLE (hạn mức là lớp chặn lấy số hàng loạt, ROADMAP §3 mục 65 — không mở cửa khi đếm hỏng).
 */
export const DAILY_QUOTA_EXCEEDED = "DAILY_QUOTA_EXCEEDED";
export const USAGE_UNAVAILABLE = "USAGE_UNAVAILABLE";
const LECH_VN_MS = 7 * 3600_000;
const NGAY_MS = 86_400_000;

/** Ngày giờ VN (YYYY-MM-DD) của một thời điểm. */
export function ngayVN(ms: number): string {
  return new Date(ms + LECH_VN_MS).toISOString().slice(0, 10);
}

/** Số giây tới 00:00 giờ VN kế tiếp (≥ 1). */
export function giayToiNuaDemVN(ms: number): number {
  const vn = ms + LECH_VN_MS;
  const nuaDemKe = (Math.floor(vn / NGAY_MS) + 1) * NGAY_MS;
  return Math.max(1, Math.ceil((nuaDemKe - vn) / 1000));
}

const CAU_DEM = `
WITH khac AS (
  SELECT coalesce(sum(u.calls), 0)::int AS n
    FROM api_usage_daily u JOIN api_keys k ON k.id = u.key_id
   WHERE k.client_id = $2 AND u.day = $3::date AND u.key_id <> $1)
INSERT INTO api_usage_daily AS t (key_id, day, calls)
SELECT $1, $3::date, 1 FROM khac WHERE khac.n < $4
ON CONFLICT (key_id, day) DO UPDATE
   SET calls = t.calls + 1, updated_at = now()
 WHERE t.calls + (SELECT n FROM khac) < $4
RETURNING t.calls + (SELECT n FROM khac) AS tong`;

type Querier = Pick<Pool, "query">;

/** Tăng đếm nếu còn dưới trần. Trả tổng lượt hôm nay của khách sau lượt này, hoặc `null` khi đã chạm trần. */
export async function demLuot(db: Querier, keyId: string, clientId: string, ngay: string, tran: number): Promise<number | null> {
  const r = await db.query(CAU_DEM, [keyId, clientId, ngay, tran]);
  return r.rows[0] ? Number(r.rows[0].tong) : null;
}

export function taoQuota(layDb: () => Promise<Querier>, now: () => number = Date.now) {
  return createMiddleware<{ Variables: { apiKey: ApiKeyContext } }>(async (c, next) => {
    const k = c.get("apiKey");
    if (!k || k.dailyCallQuota == null) return next();
    const tran = k.dailyCallQuota;
    const t = now();
    let tong: number | null;
    try {
      tong = await demLuot(await layDb(), k.keyId, k.clientId, ngayVN(t), tran);
    } catch {
      return c.json({ error: { code: USAGE_UNAVAILABLE, message: "Usage counter is unavailable: refusing to serve data." } }, 503);
    }
    if (tong === null) {
      c.header("X-RateLimit-Limit", String(tran));
      c.header("X-RateLimit-Remaining", "0");
      c.header("Retry-After", String(giayToiNuaDemVN(t)));
      return c.json(
        { error: { code: DAILY_QUOTA_EXCEEDED, message: "Daily call quota exceeded; retry after 00:00 Asia/Ho_Chi_Minh" } },
        429,
      );
    }
    await next();
    c.header("X-RateLimit-Limit", String(tran));
    c.header("X-RateLimit-Remaining", String(Math.max(0, tran - tong)));
  });
}

export const quota = taoQuota(async () => (await import("../db/client.js")).pool);
