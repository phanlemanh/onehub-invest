import { createMiddleware } from "hono/factory";
import type { Pool } from "pg";

import { bamKhoa, loaiKhoa } from "../lib/khoa-khach.js";

/**
 * Xác thực khoá khách API — tra từ DB (PB14), đóng mặc định (PB3).
 *
 * Khoá nằm ở bốn bảng của migration 141 (PB13): `api_keys` chỉ giữ sha256 của khoá, `api_clients` (khách, `status`),
 * `api_agreements` (lớp và hạn mức đang hiệu lực). Không còn so chuỗi với biến môi trường `DATA_API_KEYS`.
 *
 * Chế độ (`DATA_API_AUTH`): vắng → «môi trường mở» (NODE_ENV development|test, không VERCEL — đúng luật PB3) chạy không
 * khoá, nơi khác tra DB · `db` → tra DB ở mọi nơi · `off` → không khoá, chỉ ở môi trường mở. Cấu hình sai (`off` ngoài môi
 * trường mở, giá trị lạ, `DATA_API_KEYS` còn đặt) → mọi đường dữ liệu 503 AUTH_NOT_CONFIGURED, `/health` 503, bản Node không
 * khởi động.
 */

/** Thông điệp ghim của cấu hình sai: gọi tên biến, không bao giờ in giá trị. */
export const MISCONFIGURED_MESSAGE =
  "Authentication is misconfigured: DATA_API_AUTH=off is allowed only with NODE_ENV=development or NODE_ENV=test (never on " +
  "Vercel), DATA_API_AUTH accepts only 'db' or 'off', and DATA_API_KEYS is no longer supported (API keys live in the api_keys " +
  "table — create one with `npm run khoa:tao`). With key checks on, DATA_API_ENVIRONMENT must be set to exactly 'test' (this " +
  "deployment serves the sample data in seed.sql) or 'live' (real data).";
/** Giữ tên cũ cho mã đang nhập hằng này (PB3). */
export const MISSING_KEYS_MESSAGE = MISCONFIGURED_MESSAGE;

export const KEY_STORE_MISSING_MESSAGE = "API key store is not set up: refusing to serve data.";
export const KEY_STORE_UNAVAILABLE_MESSAGE = "API key store is unavailable: refusing to serve data.";
export const UNAUTHORIZED_MESSAGE = "Invalid or missing API key";
/** PB31: khoá sai loại — lời nói rõ phải dùng bản nào (mã KEY_ENVIRONMENT_MISMATCH, 401). */
export const TEST_KEY_ON_LIVE_MESSAGE =
  "This is a test key (vnre_test_…): it works only on the sandbox deployment that serves sample data, not on live data.";
export const LIVE_KEY_ON_TEST_MESSAGE =
  "This is a live key: it works only on the live deployment. Use a test key (vnre_test_…) on the sandbox deployment.";
/** PB31: bản chạy và DB không cùng loại (mã DATASET_MISMATCH, 503). */
export const DATASET_MISMATCH_MESSAGE =
  "Deployment and database do not match: DATA_API_ENVIRONMENT=test needs the sample database (data-api/db/schema.sql + " +
  "seed.sql) and DATA_API_ENVIRONMENT=live must not point at it. Refusing to serve data.";

/** Hạn đệm kết quả tra khoá (ms). Thu hồi, tắt khách, đổi thoả thuận có hiệu lực chậm nhất sau chừng này — trần 60 s (PB14). */
export const KHOA_DEM_MS = 30_000;
export const KHOA_DEM_TOI_DA = 1_000;

export type AuthMode = "open" | "db" | "misconfigured";

/**
 * Bản chạy tự khai (PB31): `test` = bản mẫu trên dữ liệu `seed.sql`, chỉ nhận khoá thử; `live` = bản thật, chỉ nhận khoá thật.
 * Đúng hai giá trị, phân biệt hoa thường, không cắt khoảng trắng — mọi giá trị khác (vắng, rỗng, «TEST», « live ») là `null`.
 */
export type MoiTruongBan = "test" | "live";
export function moiTruongBan(env: NodeJS.ProcessEnv = process.env): MoiTruongBan | null {
  const v = env.DATA_API_ENVIRONMENT;
  return v === "test" || v === "live" ? v : null;
}

export function authMode(env: NodeJS.ProcessEnv = process.env): AuthMode {
  const moiTruongMo = (env.NODE_ENV === "development" || env.NODE_ENV === "test") && !env.VERCEL;
  if ((env.DATA_API_KEYS ?? "").trim() !== "") return "misconfigured";
  const v = env.DATA_API_AUTH;
  let mode: AuthMode;
  if (v === undefined || v === "") mode = moiTruongMo ? "open" : "db";
  else if (v === "db") mode = "db";
  else if (v === "off") mode = moiTruongMo ? "open" : "misconfigured";
  else mode = "misconfigured";
  // Chế độ tra DB mà bản không khai rõ là mẫu hay thật → đóng (PB31, giữ fail-closed của PB3, PB14).
  if (mode === "db" && moiTruongBan(env) === null) return "misconfigured";
  return mode;
}

/** Khoá đã xác thực, gắn vào ngữ cảnh Hono (`c.get("apiKey")`) cho lớp (PB14), hạn mức (PB15), liên hệ người bán (PB18). */
export interface ApiKeyContext {
  keyId: string;
  clientId: string;
  kind: string;
  agreementId: string | null;
  layers: string[];
  dailyCallQuota: number | null;
  dailyContactQuota: number | null;
}

type Querier = Pick<Pool, "query">;

const CAU_TRA = `
SELECT k.id AS key_id, k.client_id, c.kind,
       a.id AS agreement_id, a.layers, a.daily_call_quota, a.daily_contact_quota
  FROM api_keys k
  JOIN api_clients c ON c.id = k.client_id
  LEFT JOIN LATERAL (
    SELECT x.id, x.layers, x.daily_call_quota, x.daily_contact_quota
      FROM api_agreements x
     WHERE x.client_id = k.client_id AND x.valid_from <= now() AND (x.valid_to IS NULL OR x.valid_to > now())
     ORDER BY x.valid_from DESC
     LIMIT 1) a ON true
 WHERE k.key_hash = $1
   AND k.revoked_at IS NULL
   AND (k.expires_at IS NULL OR k.expires_at > now())
   AND c.status = 'active'`;

export class KeyStoreError extends Error {
  constructor(readonly code: "AUTH_NOT_CONFIGURED" | "AUTH_UNAVAILABLE") {
    super(code);
  }
}

/** Tra một khoá đã băm. `null` = không dùng được (lạ, thu hồi, quá hạn, khách tắt). Lỗi kho → KeyStoreError. */
export async function traKhoa(db: Querier, keyHash: string): Promise<ApiKeyContext | null> {
  let rows: Record<string, unknown>[];
  try {
    rows = (await db.query(CAU_TRA, [keyHash])).rows;
  } catch (e) {
    const code = (e as { code?: string }).code;
    // 42P01 bảng không có · 42703 cột không có: kho khoá chưa dựng (chưa áp 141) — cấu hình, không phải sự cố tạm.
    throw new KeyStoreError(code === "42P01" || code === "42703" ? "AUTH_NOT_CONFIGURED" : "AUTH_UNAVAILABLE");
  }
  const r = rows[0];
  if (!r) return null;
  return {
    keyId: String(r.key_id),
    clientId: String(r.client_id),
    kind: String(r.kind),
    agreementId: r.agreement_id == null ? null : String(r.agreement_id),
    layers: Array.isArray(r.layers) ? (r.layers as string[]) : [],
    dailyCallQuota: r.daily_call_quota == null ? null : Number(r.daily_call_quota),
    dailyContactQuota: r.daily_contact_quota == null ? null : Number(r.daily_contact_quota),
  };
}

/**
 * Dấu DB (PB31): lược đồ mẫu `data-api/db/schema.sql` có bảng một dòng `data_api_dataset`, `seed.sql` chèn dòng `test`. DB thật
 * dựng từ migration không có bảng này. Trả `test` khi có dòng `test`, `live` khi bảng vắng (42P01) hay rỗng; lỗi khác →
 * KeyStoreError AUTH_UNAVAILABLE.
 */
export async function docDauDb(db: Querier): Promise<"test" | "live"> {
  try {
    const r = await db.query("SELECT environment FROM data_api_dataset LIMIT 1");
    return r.rows[0]?.environment === "test" ? "test" : "live";
  } catch (e) {
    if ((e as { code?: string }).code === "42P01") return "live";
    throw new KeyStoreError("AUTH_UNAVAILABLE");
  }
}

/** Đệm dấu DB suốt đời tiến trình — chỉ nhớ kết quả KHỚP với bản chạy, lệch hay lỗi thì lời gọi sau đọc lại. */
export function taoDemDauDb() {
  let khop: "test" | "live" | null = null;
  return {
    async kiem(layDb: () => Promise<Querier>, ban: "test" | "live"): Promise<boolean> {
      if (khop === ban) return true;
      const dau = await docDauDb(await layDb());
      if (dau !== ban) return false;
      khop = dau;
      return true;
    },
    xoa() {
      khop = null;
    },
  };
}

/** Đệm theo băm khoá, hạn `ttlMs`, tối đa `toiDa` mục (đầy thì bỏ mục cũ nhất). Đệm cả «không dùng được»; không đệm lỗi. */
export function taoDemKhoa(ttlMs = KHOA_DEM_MS, toiDa = KHOA_DEM_TOI_DA, now: () => number = Date.now) {
  const dem = new Map<string, { het: number; v: ApiKeyContext | null }>();
  return {
    lay(h: string): ApiKeyContext | null | undefined {
      const m = dem.get(h);
      if (!m) return undefined;
      if (m.het <= now()) {
        dem.delete(h);
        return undefined;
      }
      return m.v;
    },
    dat(h: string, v: ApiKeyContext | null) {
      dem.delete(h);
      if (dem.size >= toiDa) {
        const cu = dem.keys().next().value;
        if (cu !== undefined) dem.delete(cu);
      }
      dem.set(h, { het: now() + ttlMs, v });
    },
    xoa() {
      dem.clear();
    },
    get kichThuoc() {
      return dem.size;
    },
  };
}

function docKhoa(authHeader: string, xApiKey: string): string {
  // Giữ đúng hai lối của PB3: `Authorization: Bearer <khoá>`, nếu không thì `X-API-Key`.
  return (authHeader.startsWith("Bearer ") ? authHeader.slice(7) : xApiKey).trim();
}

/**
 * Dựng middleware xác thực. `layDb` trả pool (nạp lười — chế độ mở và cấu hình sai không chạm DB), `dem` đệm tra khoá,
 * `dauDb` đệm dấu DB, `loai` đọc loại khoá từ tiền tố (PB31; test thay bản hỏng cho chiều đỏ).
 */
export function taoAuth(
  layDb: () => Promise<Querier>,
  dem = taoDemKhoa(),
  dauDb: Pick<ReturnType<typeof taoDemDauDb>, "kiem"> = taoDemDauDb(),
  loai: (khoa: string) => "test" | "live" | null = loaiKhoa,
) {
  return createMiddleware<{ Variables: { apiKey: ApiKeyContext } }>(async (c, next) => {
    const path = c.req.path;
    // Tài liệu tĩnh, không mang dữ liệu: luôn phục vụ.
    if (path === "/openapi.json") return next();

    const mode = authMode();
    if (mode === "misconfigured") {
      const error = { code: "AUTH_NOT_CONFIGURED", message: MISCONFIGURED_MESSAGE };
      if (path === "/health") return c.json({ status: "misconfigured", error }, 503);
      return c.json({ error }, 503);
    }
    if (mode === "open" || path === "/health") return next();

    const khoa = docKhoa(c.req.header("authorization") ?? "", c.req.header("x-api-key") ?? "");
    if (!khoa) return c.json({ error: { code: "UNAUTHORIZED", message: UNAUTHORIZED_MESSAGE } }, 401);

    // PB31 — thứ tự: tiền tố khoá (không chạm DB, đứng TRƯỚC đệm khoá) → dấu DB → băm và tra khoá. Chuỗi không mang họ
    // vnre_live_ hay vnre_test_ (kể cả khoá họ cũ trước PB36) không bao giờ là khoá (mọi khoá sinh bằng taoKhoa) → 401
    // UNAUTHORIZED như trước PB31, nhưng không đọc DB: DB lỗi thì chuỗi lạ vẫn 401, không 503 (AC-4). authMode đã bảo đảm bản
    // tự khai ở chế độ db.
    const ban = moiTruongBan() as MoiTruongBan;
    const loaiCuaKhoa = loai(khoa);
    if (loaiCuaKhoa === null) return c.json({ error: { code: "UNAUTHORIZED", message: UNAUTHORIZED_MESSAGE } }, 401);
    if (loaiCuaKhoa !== null && loaiCuaKhoa !== ban) {
      const message = loaiCuaKhoa === "test" ? TEST_KEY_ON_LIVE_MESSAGE : LIVE_KEY_ON_TEST_MESSAGE;
      return c.json({ error: { code: "KEY_ENVIRONMENT_MISMATCH", message } }, 401);
    }
    let khop: boolean;
    try {
      khop = await dauDb.kiem(layDb, ban);
    } catch {
      return c.json({ error: { code: "AUTH_UNAVAILABLE", message: KEY_STORE_UNAVAILABLE_MESSAGE } }, 503);
    }
    if (!khop) return c.json({ error: { code: "DATASET_MISMATCH", message: DATASET_MISMATCH_MESSAGE } }, 503);

    const h = bamKhoa(khoa);
    let k = dem.lay(h);
    if (k === undefined) {
      try {
        k = await traKhoa(await layDb(), h);
      } catch (e) {
        const code = e instanceof KeyStoreError ? e.code : "AUTH_UNAVAILABLE";
        const message = code === "AUTH_NOT_CONFIGURED" ? KEY_STORE_MISSING_MESSAGE : KEY_STORE_UNAVAILABLE_MESSAGE;
        return c.json({ error: { code, message } }, 503);
      }
      dem.dat(h, k);
    }
    if (!k) return c.json({ error: { code: "UNAUTHORIZED", message: UNAUTHORIZED_MESSAGE } }, 401);
    c.set("apiKey", k);
    return next();
  });
}

export const demKhoaMacDinh = taoDemKhoa();
export const demDauDbMacDinh = taoDemDauDb();
export const auth = taoAuth(async () => (await import("../db/client.js")).pool, demKhoaMacDinh, demDauDbMacDinh);
