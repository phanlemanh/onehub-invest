import { Hono } from "hono";
import type { Pool } from "pg";

import { moiTruongBan, UNAUTHORIZED_MESSAGE, type ApiKeyContext, type MoiTruongBan } from "../middleware/auth.js";
import { giayToiNuaDemVN, ngayVN, USAGE_UNAVAILABLE } from "../middleware/quota.js";

/**
 * `GET /v1/me` (PB28, hồ sơ data-api-v1-me): khoá đang gọi tự xem lớp dữ liệu được mở, trần lượt gọi và trần tin có liên hệ
 * mỗi ngày, lượt khách đã dùng hôm nay (giờ VN), số còn lại và hạn của khoá.
 *
 * - KHÔNG đọc khoá lần thứ hai: không đọc header, không băm, không tra băm khoá. Chỉ đọc ngữ cảnh `apiKey` mà middleware
 *   `auth` đã gắn (lớp, trần lấy từ đó — cùng số mà các đường dữ liệu đang áp, kể cả độ trễ đệm 30 s của PB14).
 * - Hai câu đọc theo mã: tổng lượt hôm nay của KHÁCH (mọi khoá, như trần PB15 và hạn mức liên hệ PB18) và `expires_at` của
 *   chính khoá theo mã khoá đã xác thực.
 * - Không ăn vào hạn mức lượt gọi (Hỏi-1): middleware `quota` bỏ qua đường thuộc `ACCOUNT_ROUTES` (contract/route-layers.ts).
 * - `environment` (PB31): `test` ở bản mẫu, `live` ở bản thật — đọc từ DATA_API_ENVIRONMENT; auth đã chặn khoá khác loại, nên
 *   đây cũng là loại của khoá đang gọi.
 * - Thân trả về là MỘT object literal đúng 12 đường lá; không bao giờ có khoá, băm, tiền tố, mã khoá, mã khách, mã thoả
 *   thuận, tên tổ chức, người liên hệ hay gì của khách khác (AC-5).
 */

export const TIME_ZONE = "Asia/Ho_Chi_Minh";

const CAU_LUOT = `
SELECT coalesce(sum(u.calls), 0)::int AS calls, coalesce(sum(u.contact_listings), 0)::int AS contact_listings
  FROM api_usage_daily u JOIN api_keys k ON k.id = u.key_id
 WHERE k.client_id = $1 AND u.day = $2::date`;
const CAU_HAN = `SELECT expires_at FROM api_keys WHERE id = $1`;

type Querier = Pick<Pool, "query">;

/** Số còn lại: trần − đã dùng, kẹp về 0 (trần bị hạ giữa ngày dưới số đã dùng không cho số âm); không có trần → null. */
export const conLai = (tran: number | null, daDung: number): number | null => (tran == null ? null : Math.max(0, tran - daDung));

export function taoMeRoute(
  layDb: () => Promise<Querier>,
  now: () => number = Date.now,
  moiTruong: () => MoiTruongBan | null = moiTruongBan,
): Hono {
  const r = new Hono<{ Variables: { apiKey: ApiKeyContext } }>();
  r.get("/", async (c) => {
    const k = c.get("apiKey");
    // Chế độ mở (dev/test không khoá) không có ngữ cảnh khoá: không có gì để tả → 401 như khoá thiếu.
    if (!k) return c.json({ error: { code: "UNAUTHORIZED", message: UNAUTHORIZED_MESSAGE } }, 401);
    const t = now();
    const day = ngayVN(t);
    let calls: number;
    let contactListings: number;
    let expiresAt: string | null;
    try {
      const db = await layDb();
      const luot = (await db.query(CAU_LUOT, [k.clientId, day])).rows[0] ?? {};
      calls = Number(luot.calls ?? 0);
      contactListings = Number(luot.contact_listings ?? 0);
      const han = (await db.query(CAU_HAN, [k.keyId])).rows[0];
      const e = han?.expires_at;
      expiresAt = e == null ? null : new Date(e as string | Date).toISOString();
    } catch {
      return c.json({ error: { code: USAGE_UNAVAILABLE, message: "Usage counter is unavailable." } }, 503);
    }
    // giayToiNuaDemVN làm tròn LÊN giây, nên t + giây rơi trong [nửa đêm, nửa đêm + 1 s); nửa đêm là giây chẵn → cắt về giây.
    const resetsAt = new Date(Math.floor((t + giayToiNuaDemVN(t) * 1000) / 1000) * 1000).toISOString();
    return c.json({
      data: {
        environment: moiTruong(),
        layers: [...k.layers],
        quota: { dailyCalls: k.dailyCallQuota, dailyContactListings: k.dailyContactQuota },
        usage: {
          day,
          timeZone: TIME_ZONE,
          calls,
          contactListings,
          callsRemaining: conLai(k.dailyCallQuota, calls),
          contactListingsRemaining: conLai(k.dailyContactQuota, contactListings),
          resetsAt,
        },
        key: { expiresAt },
      },
    });
  });
  return r as unknown as Hono;
}

export const meRoute = taoMeRoute(async () => (await import("../db/client.js")).pool);
