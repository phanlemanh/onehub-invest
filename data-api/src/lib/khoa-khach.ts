import { createHash, randomBytes } from "node:crypto";

/**
 * Khuôn khoá của khách API (PB14, theo PB13 Hỏi-4: SHA-256 trần của khoá máy sinh 256 bit). Nguồn DUY NHẤT của khuôn: lệnh
 * `khoa:tao`, middleware `auth` và trang Ops (PB16) cùng theo các hàm này.
 *
 * - Khoá: `ohk_` + 43 ký tự base64url của 32 byte ngẫu nhiên (47 ký tự).
 * - `key_prefix` (lưu DB để owner nhận diện, không đủ để dùng): 12 ký tự đầu.
 * - `key_hash` (lưu DB): sha256 hex thường của khoá đầy đủ. DB không bao giờ giữ khoá thô.
 */
export const TIEN_TO_KHOA = "ohk_";
export const DO_DAI_TIEN_TO_LUU = 12;
export const KHUON_KHOA = /^ohk_[A-Za-z0-9_-]{43}$/;

export function taoKhoa(): string {
  return TIEN_TO_KHOA + randomBytes(32).toString("base64url");
}

export function bamKhoa(khoa: string): string {
  return createHash("sha256").update(khoa, "utf8").digest("hex");
}

export function tienToKhoa(khoa: string): string {
  return khoa.slice(0, DO_DAI_TIEN_TO_LUU);
}

/** Hạn mức mặc định theo loại khách (ROADMAP §3 mục 65 câu 5, 8 — chỉnh sau một tuần đo). */
export const HAN_MUC_MAC_DINH = {
  internal: { dailyCallQuota: 50_000, dailyContactQuota: 20_000 },
  partner: { dailyCallQuota: 5_000, dailyContactQuota: 2_000 },
} as const;
/** Lớp mặc định: L0–L3 cho cả nội bộ lẫn đối tác (mục 65 câu 7c); owner tắt bớt bằng thoả thuận mới. */
export const LOP_MAC_DINH = ["L0", "L1", "L2", "L3"] as const;

export interface TaoKhachVaKhoa {
  orgName: string;
  kind: "internal" | "partner";
  createdBy: string;
  layers?: readonly string[];
  dailyCallQuota?: number;
  dailyContactQuota?: number;
  expiresAt?: Date | null;
}

type GhiDb = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }> };

/**
 * Tạo một khách, một thoả thuận hiệu lực từ bây giờ và một khoá trong MỘT giao dịch; trả khoá thô đúng một lần cùng các mã.
 * DB chỉ nhận băm và tiền tố. Lệnh `khoa:tao` và test dùng chung hàm này (bên viết thật).
 */
export async function taoKhachVaKhoa(db: GhiDb, o: TaoKhachVaKhoa) {
  const mac = HAN_MUC_MAC_DINH[o.kind];
  const khoa = taoKhoa();
  await db.query("BEGIN");
  try {
    const c = await db.query(
      "INSERT INTO api_clients (org_name, kind, created_by) VALUES ($1, $2, $3) RETURNING id",
      [o.orgName, o.kind, o.createdBy],
    );
    const clientId = String(c.rows[0].id);
    const a = await db.query(
      `INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by)
       VALUES ($1, $2::text[], $3, $4, $5) RETURNING id`,
      [clientId, [...(o.layers ?? LOP_MAC_DINH)], o.dailyCallQuota ?? mac.dailyCallQuota, o.dailyContactQuota ?? mac.dailyContactQuota, o.createdBy],
    );
    const k = await db.query(
      "INSERT INTO api_keys (client_id, key_prefix, key_hash, created_by, expires_at) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [clientId, tienToKhoa(khoa), bamKhoa(khoa), o.createdBy, o.expiresAt ?? null],
    );
    await db.query("COMMIT");
    return { khoa, clientId, agreementId: String(a.rows[0].id), keyId: String(k.rows[0].id) };
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  }
}
