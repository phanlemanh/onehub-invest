import type { Context } from "hono";
import type { Pool } from "pg";

import { pool } from "../db/client.js";
import type { ApiKeyContext } from "../middleware/auth.js";
import { ngayVN } from "../middleware/quota.js";

/**
 * Liên hệ người bán trong tin (PB18, ROADMAP §3 mục 65 câu 6–9). Chỉ khoá có lớp L3; hạn mức tin có liên hệ mỗi ngày theo khách
 * (`daily_contact_quota`), giành nguyên tử dưới khoá tư vấn theo khách — cùng khuôn hạn mức lượt gọi (PB15). Vượt hạn mức hay
 * đếm lỗi: tin vẫn trả, không khối (câu 8). Đọc người bán bằng MỘT câu cột viết tên tường minh và cùng điều kiện nguồn hiển thị
 * (PB7) — không `to_jsonb`, không `SELECT *`: cột lạ (ngày sinh, giới tính, mã tài khoản nhắn tin) không bao giờ tới đầu ra.
 */
const E164 = /^\+84[0-9]{9}$/;

export type ListAgent = { memberFullName: string | null; memberPreferredPhone: string | null; phoneBasis: "posted" | "linked" | null };
type KetNoi = Pick<Pool, "connect">;
type Dong = Record<string, unknown>;

const CAU_GIANH = `
WITH khac AS (
  SELECT coalesce(sum(u.contact_listings), 0)::int AS n
    FROM api_usage_daily u JOIN api_keys k ON k.id = u.key_id
   WHERE k.client_id = $2 AND u.day = $3::date AND u.key_id <> $1),
 cua AS (
  SELECT coalesce((SELECT contact_listings FROM api_usage_daily WHERE key_id = $1 AND day = $3::date), 0) AS n),
 lay AS (SELECT greatest(0, least($5::int, $4::int - (SELECT n FROM khac) - (SELECT n FROM cua))) AS n)
INSERT INTO api_usage_daily AS t (key_id, day, contact_listings)
SELECT $1, $3::date, (SELECT n FROM lay) WHERE (SELECT n FROM lay) > 0
ON CONFLICT (key_id, day) DO UPDATE SET contact_listings = t.contact_listings + (SELECT n FROM lay), updated_at = now()
RETURNING (SELECT n FROM lay) AS lay, t.contact_listings + (SELECT n FROM khac) AS tong`;

/** Giành tối đa `can` tin có liên hệ hôm nay cho khách. Trả số giành được và tổng đã dùng sau lượt; lỗi ném lên người gọi. */
export async function giaLienHe(db: KetNoi, keyId: string, clientId: string, ngay: string, tran: number, can: number) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    await c.query("SELECT pg_advisory_xact_lock(hashtextextended('lh:' || $1, 15))", [clientId]);
    const r = await c.query(CAU_GIANH, [keyId, clientId, ngay, tran, can]);
    let tong: number;
    if (r.rows[0]) tong = Number(r.rows[0].tong);
    else {
      const d = await c.query(
        `SELECT coalesce(sum(u.contact_listings), 0)::int AS n FROM api_usage_daily u JOIN api_keys k ON k.id = u.key_id
          WHERE k.client_id = $1 AND u.day = $2::date`,
        [clientId, ngay],
      );
      tong = Number(d.rows[0].n);
    }
    await c.query("COMMIT");
    return { lay: r.rows[0] ? Number(r.rows[0].lay) : 0, tong };
  } catch (e) {
    await c.query("ROLLBACK").catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}

export function khoiLienHe(r: Dong): ListAgent | null {
  const ten = typeof r.seller_name === "string" && r.seller_name.trim() ? r.seller_name : null;
  const soGoc = typeof r.seller_phone === "string" ? r.seller_phone : null;
  const so = soGoc && E164.test(soGoc) ? soGoc : null;
  // Không tên và không số đúng khuôn = không có gì liên hệ được: không khối, không tính hạn mức (AC-4 «không gì»).
  if (!ten && !so) return null;
  return { memberFullName: ten, memberPreferredPhone: so, phoneBasis: so ? (r.seller_phone_inferred === true ? "linked" : "posted") : null };
}

/**
 * Gắn `listAgent` vào các phần tử trang (cùng thứ tự với `rows`) khi khoá có L3. `nguonHien` = điều kiện nguồn hiển thị của
 * route (bí danh `o`). Không L3, không thoả thuận, đếm lỗi → không gắn gì.
 */
export async function ganLienHe(c: Context, rows: Dong[], data: Record<string, unknown>[], nguonHien: string, db: KetNoi = pool, now: () => number = Date.now) {
  const k = c.get("apiKey") as ApiKeyContext | undefined;
  if (!k || !k.layers.includes("L3") || k.dailyContactQuota == null) return;
  const tran = k.dailyContactQuota;
  const ids = rows.filter((r) => r.kind !== "rent_st").map((r) => String(r.k));
  let khoi = new Map<string, ListAgent>();
  if (ids.length) {
    const q = await pool.query(
      `SELECT o.offer_id, o.seller_name, o.seller_phone, o.seller_phone_inferred FROM sale_offers o WHERE o.offer_id = ANY($1) AND ${nguonHien}`,
      [ids],
    );
    khoi = new Map(q.rows.flatMap((r) => { const b = khoiLienHe(r); return b ? [[String(r.offer_id), b] as [string, ListAgent]] : []; }));
  }
  const can = rows.filter((r) => r.kind !== "rent_st" && khoi.has(String(r.k)));
  let lay = 0;
  let tong: number | null = null;
  if (can.length) {
    try {
      ({ lay, tong } = await giaLienHe(db, k.keyId, k.clientId, ngayVN(now()), tran, can.length));
    } catch {
      console.error("[lien-he] không giành được hạn mức tin có liên hệ — trả tin không khối");
      lay = 0;
    }
  }
  const duoc = new Set(can.slice(0, lay).map((r) => String(r.k)));
  rows.forEach((r, i) => {
    const b = khoi.get(String(r.k));
    if (b && duoc.has(String(r.k))) data[i].listAgent = b;
  });
  c.header("X-Contact-Limit", String(tran));
  if (tong !== null) c.header("X-Contact-Remaining", String(Math.max(0, tran - tong)));
}
