import type { PoolClient } from "pg";

import { ghiAuditTrong, trongGiaoDich } from "./audit";
import { pool } from "./db";
import { bamKhoa, taoKhoa, tienToKhoa } from "./khoa-khach";
import type { HanhDong } from "./ops-access";

/**
 * Khách API trên Ops (PB16 ops-khach-api): đọc và ghi bốn bảng của migration 141 (PB13) — khách, thoả thuận, khoá băm, lượt
 * dùng ngày. Bảng có trên máy thu và DB thử; cloud chưa áp 141 (cần lời riêng của Mạnh) → đọc trả `null`, ghi trả 503.
 * Không bao giờ đọc hay trả `key_hash`; khoá thô chỉ ở thân trả về của create, issue_key, rotate_key.
 */

export const LOP = ["L0", "L1", "L2", "L3"] as const;
/** Ân hạn của khoá cũ khi xoay (giờ) — Hỏi-1 của PB16, khuyến nghị 24. */
export const AN_HAN_XOAY_GIO = 24;
/** Mặc định theo loại khách — ROADMAP §3 mục 65 câu 5 (lượt gọi), câu 8 (tin có liên hệ), câu 7c (L0–L3). */
export const MAC_DINH = {
  internal: { dailyCallQuota: 50_000, dailyContactQuota: 20_000 },
  partner: { dailyCallQuota: 5_000, dailyContactQuota: 2_000 },
} as const;

export type TrangThaiKhoa = "dung" | "thu-hoi" | "qua-han";
export type KhoaHang = {
  id: string;
  prefix: string;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  revokedBy: string | null;
  trangThai: TrangThaiKhoa;
};
export type KhachHang = {
  id: string;
  orgName: string;
  kind: "internal" | "partner";
  status: "active" | "disabled";
  contactName: string | null;
  contactEmail: string | null;
  agreementId: string | null;
  layers: string[] | null;
  dailyCallQuota: number | null;
  dailyContactQuota: number | null;
  callsToday: number;
  contactToday: number;
  keys: KhoaHang[];
  dangHoatDong: boolean;
};
export type DanhSachKhach = { khach: KhachHang[]; dangHoatDong: number };

type Doc = Pick<PoolClient, "query">;

export async function coKhoKhach(db: Doc = pool): Promise<boolean> {
  const r = await db.query(
    "SELECT to_regclass('api_clients') IS NOT NULL AND to_regclass('api_agreements') IS NOT NULL AND to_regclass('api_keys') IS NOT NULL AND to_regclass('api_usage_daily') IS NOT NULL AS co",
  );
  return r.rows[0]?.co === true;
}

const iso = (v: unknown) => (v == null ? null : new Date(v as string).toISOString());

/** Danh sách khách cho trang. `null` khi nơi đang chạy chưa có bốn bảng. Lượt dùng tính theo ngày giờ VN. */
export async function docKhachApi(db: Doc = pool): Promise<DanhSachKhach | null> {
  if (!(await coKhoKhach(db))) return null;
  const k = await db.query(`
    SELECT c.id, c.org_name, c.kind, c.status, c.contact_name, c.contact_email,
           a.id AS agreement_id, a.layers, a.daily_call_quota, a.daily_contact_quota,
           coalesce(u.calls, 0)::int AS calls_today, coalesce(u.contact, 0)::int AS contact_today
      FROM api_clients c
      LEFT JOIN LATERAL (
        SELECT x.id, x.layers, x.daily_call_quota, x.daily_contact_quota FROM api_agreements x
         WHERE x.client_id = c.id AND x.valid_from <= now() AND (x.valid_to IS NULL OR x.valid_to > now())
         ORDER BY x.valid_from DESC LIMIT 1) a ON true
      LEFT JOIN LATERAL (
        SELECT sum(d.calls) AS calls, sum(d.contact_listings) AS contact FROM api_usage_daily d JOIN api_keys kk ON kk.id = d.key_id
         WHERE kk.client_id = c.id AND d.day = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) u ON true
     ORDER BY c.created_at DESC, c.id`);
  const keys = await db.query(`
    SELECT id, client_id, key_prefix, created_at, expires_at, revoked_at, revoked_by,
           CASE WHEN revoked_at IS NOT NULL THEN 'thu-hoi' WHEN expires_at IS NOT NULL AND expires_at <= now() THEN 'qua-han' ELSE 'dung' END AS trang_thai
      FROM api_keys ORDER BY created_at DESC, id`);
  const theoKhach = new Map<string, KhoaHang[]>();
  for (const r of keys.rows) {
    const ds = theoKhach.get(String(r.client_id)) ?? [];
    ds.push({
      id: String(r.id),
      prefix: String(r.key_prefix),
      createdAt: iso(r.created_at) as string,
      expiresAt: iso(r.expires_at),
      revokedAt: iso(r.revoked_at),
      revokedBy: r.revoked_by ?? null,
      trangThai: r.trang_thai as TrangThaiKhoa,
    });
    theoKhach.set(String(r.client_id), ds);
  }
  const khach: KhachHang[] = k.rows.map((r) => {
    const ks = theoKhach.get(String(r.id)) ?? [];
    const dangHoatDong = r.status === "active" && r.agreement_id != null && ks.some((x) => x.trangThai === "dung");
    return {
      id: String(r.id),
      orgName: String(r.org_name),
      kind: r.kind,
      status: r.status,
      contactName: r.contact_name ?? null,
      contactEmail: r.contact_email ?? null,
      agreementId: r.agreement_id == null ? null : String(r.agreement_id),
      layers: r.layers ?? null,
      dailyCallQuota: r.daily_call_quota == null ? null : Number(r.daily_call_quota),
      dailyContactQuota: r.daily_contact_quota == null ? null : Number(r.daily_contact_quota),
      callsToday: Number(r.calls_today),
      contactToday: Number(r.contact_today),
      keys: ks,
      dangHoatDong,
    };
  });
  return { khach, dangHoatDong: khach.filter((x) => x.dangHoatDong).length };
}

// ── Ghi ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

export const HANH_DONG: Record<string, HanhDong> = {
  create: "api_client.create",
  issue_key: "api_client.issue_key",
  rotate_key: "api_client.rotate_key",
  revoke_key: "api_client.revoke_key",
  agreement: "api_client.agreement",
  disable: "api_client.disable",
  enable: "api_client.enable",
};

export class LoiVao extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
  }
}

const chuoi = (v: unknown) => (typeof v === "string" ? v.trim() : "");
/** Số nguyên vừa cột int4; ngoài khoảng → NaN, ô kiểm trả 400 thay vì để Postgres ném. */
const soNguyen = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && Math.abs(v) <= 2_147_483_647 ? v : NaN);
const KHUON_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function docLop(v: unknown): string[] {
  if (!Array.isArray(v) || v.length === 0) throw new LoiVao("LAYERS_EMPTY", "Chọn ít nhất một lớp dữ liệu.");
  const ds = v.map(String);
  if (!ds.every((x) => (LOP as readonly string[]).includes(x))) throw new LoiVao("LAYERS_UNKNOWN", "Lớp dữ liệu chỉ nhận L0, L1, L2, L3.");
  if (new Set(ds).size !== ds.length) throw new LoiVao("LAYERS_DUPLICATE", "Lớp dữ liệu bị trùng.");
  return LOP.filter((x) => ds.includes(x));
}

async function khoaMoi(c: PoolClient, clientId: string, nguoi: string, expiresAt: string | null) {
  const khoa = taoKhoa();
  const r = await c.query(
    "INSERT INTO api_keys (client_id, key_prefix, key_hash, created_by, expires_at) VALUES ($1, $2, $3, $4, $5) RETURNING id",
    [clientId, tienToKhoa(khoa), bamKhoa(khoa), nguoi, expiresAt],
  );
  return { khoa, keyId: String(r.rows[0].id), prefix: tienToKhoa(khoa) };
}

async function khachCo(c: PoolClient, clientId: string) {
  if (!KHUON_UUID.test(clientId)) throw new LoiVao("CLIENT_NOT_FOUND", "Không có khách này.");
  const r = await c.query("SELECT id, status FROM api_clients WHERE id = $1 FOR UPDATE", [clientId]);
  if (!r.rows[0]) throw new LoiVao("CLIENT_NOT_FOUND", "Không có khách này.");
  return r.rows[0] as { id: string; status: string };
}

async function khoaCuaKhach(c: PoolClient, clientId: string, keyId: string) {
  if (!KHUON_UUID.test(keyId)) throw new LoiVao("KEY_NOT_FOUND", "Không có khoá này.");
  const r = await c.query("SELECT id, key_prefix, revoked_at FROM api_keys WHERE id = $1 AND client_id = $2 FOR UPDATE", [keyId, clientId]);
  if (!r.rows[0]) throw new LoiVao("KEY_NOT_FOUND", "Không có khoá này ở khách này.");
  return r.rows[0] as { id: string; key_prefix: string; revoked_at: string | null };
}

export type KetQuaGhi = { clientId?: string; keyId?: string; key?: string; prefix?: string };

/**
 * Một thao tác ghi trong MỘT giao dịch, cùng đúng một dòng `ops_audit` (`api_client.<action>`). Chi tiết audit chỉ mang mã
 * khách, mã khoá, tiền tố, lớp, hạn mức — không bao giờ khoá thô.
 */
export async function ghiKhachApi(action: string, body: Record<string, unknown>, actor: string, email: string): Promise<KetQuaGhi> {
  const hd = HANH_DONG[action];
  if (!hd) throw new LoiVao("UNKNOWN_ACTION", "Thao tác không có.");
  return trongGiaoDich(async (c) => {
    if (action === "create") {
      const orgName = chuoi(body.orgName);
      if (!orgName || orgName.length > 200) throw new LoiVao("ORG_NAME_INVALID", "Tên tổ chức cần 1–200 ký tự.");
      const kind = body.kind;
      if (kind !== "internal" && kind !== "partner") throw new LoiVao("KIND_INVALID", "Loại khách chỉ nhận nội bộ hoặc đối tác.");
      const mac = MAC_DINH[kind];
      const cl = await c.query(
        "INSERT INTO api_clients (org_name, kind, contact_name, contact_email, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING id",
        [orgName, kind, chuoi(body.contactName) || null, chuoi(body.contactEmail) || null, email],
      );
      const clientId = String(cl.rows[0].id);
      const ag = await c.query(
        "INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by) VALUES ($1, $2::text[], $3, $4, $5) RETURNING id",
        [clientId, [...LOP], mac.dailyCallQuota, mac.dailyContactQuota, email],
      );
      const k = await khoaMoi(c, clientId, email, null);
      await ghiAuditTrong(c, actor, hd, { clientId, kind, agreementId: String(ag.rows[0].id), keyId: k.keyId, prefix: k.prefix, layers: [...LOP], ...mac });
      return { clientId, keyId: k.keyId, key: k.khoa, prefix: k.prefix };
    }
    const clientId = chuoi(body.clientId);
    const khach = await khachCo(c, clientId);
    if (action === "issue_key") {
      const k = await khoaMoi(c, clientId, email, null);
      await ghiAuditTrong(c, actor, hd, { clientId, keyId: k.keyId, prefix: k.prefix });
      return { clientId, keyId: k.keyId, key: k.khoa, prefix: k.prefix };
    }
    if (action === "revoke_key" || action === "rotate_key") {
      const cu = await khoaCuaKhach(c, clientId, chuoi(body.keyId));
      if (cu.revoked_at) throw new LoiVao("KEY_ALREADY_REVOKED", "Khoá này đã thu hồi.");
      if (action === "revoke_key") {
        await c.query("UPDATE api_keys SET revoked_at = now(), revoked_by = $2 WHERE id = $1", [cu.id, email]);
        await ghiAuditTrong(c, actor, hd, { clientId, keyId: cu.id, prefix: cu.key_prefix });
        return { clientId, keyId: cu.id };
      }
      // Xoay (Hỏi-1, khuyến nghị ân hạn): khoá mới ngay, khoá cũ hết hạn sau ÂN_HẠN_XOAY (giữ hạn cũ nếu sớm hơn) — PB14 coi
      // khoá quá hạn như khoá thu hồi; muốn cắt ngay thì thu hồi khoá cũ.
      const k = await khoaMoi(c, clientId, email, null);
      const h = await c.query(
        `UPDATE api_keys SET expires_at = least(coalesce(expires_at, 'infinity'::timestamptz), now() + interval '${AN_HAN_XOAY_GIO} hours') WHERE id = $1 RETURNING expires_at`,
        [cu.id],
      );
      await ghiAuditTrong(c, actor, hd, { clientId, oldKeyId: cu.id, oldPrefix: cu.key_prefix, oldExpiresAt: iso(h.rows[0].expires_at), keyId: k.keyId, prefix: k.prefix });
      return { clientId, keyId: k.keyId, key: k.khoa, prefix: k.prefix };
    }
    if (action === "agreement") {
      const layers = docLop(body.layers);
      const goi = soNguyen(body.dailyCallQuota);
      const lienHe = soNguyen(body.dailyContactQuota);
      if (!(goi > 0)) throw new LoiVao("CALL_QUOTA_INVALID", "Hạn mức lượt gọi phải là số nguyên lớn hơn 0.");
      if (!(lienHe >= 0)) throw new LoiVao("CONTACT_QUOTA_INVALID", "Hạn mức tin có liên hệ phải là số nguyên không âm.");
      const cu = await c.query(
        // clock_timestamp ở cả hai câu: now() là giờ mở giao dịch, hai lượt lưu cùng lúc thì lượt sau đóng dòng ở giờ sớm hơn giờ mở của nó.
        "UPDATE api_agreements SET valid_to = clock_timestamp() WHERE client_id = $1 AND valid_to IS NULL RETURNING id, layers, daily_call_quota, daily_contact_quota",
        [clientId],
      );
      const moi = await c.query(
        "INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by, valid_from) VALUES ($1, $2::text[], $3, $4, $5, clock_timestamp()) RETURNING id",
        [clientId, layers, goi, lienHe, email],
      );
      const truoc = cu.rows[0]
        ? { agreementId: String(cu.rows[0].id), layers: cu.rows[0].layers, dailyCallQuota: cu.rows[0].daily_call_quota, dailyContactQuota: cu.rows[0].daily_contact_quota }
        : null;
      await ghiAuditTrong(c, actor, hd, { clientId, truoc, sau: { agreementId: String(moi.rows[0].id), layers, dailyCallQuota: goi, dailyContactQuota: lienHe } });
      return { clientId };
    }
    // disable / enable
    const status = action === "disable" ? "disabled" : "active";
    if (khach.status === status) throw new LoiVao("STATUS_UNCHANGED", action === "disable" ? "Khách đã tắt." : "Khách đang bật.");
    await c.query("UPDATE api_clients SET status = $2 WHERE id = $1", [clientId, status]);
    await ghiAuditTrong(c, actor, hd, { clientId, status });
    return { clientId };
  });
}
