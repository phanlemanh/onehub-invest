import { createMiddleware } from "hono/factory";
import type { Pool } from "pg";

import { ACCOUNT_ROUTES } from "../contract/route-layers.js";
import type { ApiKeyContext } from "./auth.js";

/**
 * Hạn mức lượt gọi mỗi ngày (PB15). Gắn SAU `layerGrant`: chỉ lời gọi có khoá hợp lệ, đã qua lớp, mới đếm.
 *
 * - Trần = `daily_call_quota` của thoả thuận đang hiệu lực của KHÁCH (PB13 Hỏi-3), áp lên tổng lượt hôm nay của mọi khoá của
 *   khách; ghi theo khoá vào `api_usage_daily` (PK key_id, day).
 * - Ngày = ngày lịch giờ Việt Nam (UTC+7, không đổi giờ mùa).
 * - Mỗi lời gọi: một giao dịch giữ khoá tư vấn theo khách (`pg_advisory_xact_lock`), rồi một câu đếm. Câu đếm chạy sau khi giữ
 *   khoá nên ảnh chụp của nó thấy mọi lượt đã commit của khách — trần chính xác cả khi nhiều khoá của khách gọi đồng thời.
 * - Chỉ đếm lượt được phục vụ: lời gọi vượt trần trả 429 và không tăng `calls`.
 * - Câu đếm lỗi → 503 USAGE_UNAVAILABLE (hạn mức là lớp chặn lấy số hàng loạt, ROADMAP §3 mục 65 — không mở cửa khi đếm hỏng).
 * - Đường tài khoản (`ACCOUNT_ROUTES`, PB28 Hỏi-1) không đếm và không chặn: so nguyên khoá route mà `routeLayer` ghi.
 */
export const DAILY_QUOTA_EXCEEDED = "DAILY_QUOTA_EXCEEDED";
export const USAGE_UNAVAILABLE = "USAGE_UNAVAILABLE";
const LECH_VN_MS = 7 * 3600_000;
const NGAY_MS = 86_400_000;
/** Trần chờ khoá của một lời gọi (ms). */
export const CHO_KHOA_MS = 2000;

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

type KetNoi = Pick<Pool, "connect">;

/** Tăng đếm nếu còn dưới trần. Trả tổng lượt hôm nay của khách sau lượt này, hoặc `null` khi đã chạm trần. */
export async function demLuot(db: KetNoi, keyId: string, clientId: string, ngay: string, tran: number): Promise<number | null> {
  const c = await db.connect();
  try {
    // Chờ khoá quá trần thì lỗi → 503: lời gọi không giữ kết nối của pool vô hạn khi một giao dịch khác của cùng khách bị treo.
    await c.query(`BEGIN; SET LOCAL lock_timeout = ${CHO_KHOA_MS}`);
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 15))", [clientId]);
    const r = await c.query(CAU_DEM, [keyId, clientId, ngay, tran]);
    await c.query("COMMIT");
    return r.rows[0] ? Number(r.rows[0].tong) : null;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}

export function taoQuota(layDb: () => Promise<KetNoi>, now: () => number = Date.now) {
  return createMiddleware<{ Variables: { apiKey: ApiKeyContext; routeKey: string } }>(async (c, next) => {
    const rk = c.get("routeKey");
    if (rk !== undefined && ACCOUNT_ROUTES.has(rk)) return next();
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
