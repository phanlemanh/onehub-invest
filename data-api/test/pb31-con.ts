/**
 * PB31 — tiến trình con của `khoa-thu.test.ts`: một bản chạy data-api trên đúng DB của `DATABASE_URL` (DB mẫu hay DB lượt),
 * vì các route đọc pool mặc định của `src/db/client.ts` — một tiến trình chỉ trỏ được một DB.
 *
 * Đầu vào: biến `PB31_CA` (JSON) — `goi`: danh sách lời gọi `{ p, h?, hong? }` (`hong` = pool ném lỗi kết nối 08006 ở lời gọi
 * ấy), `pha`: bản hỏng cho chiều đỏ (`tien-to-khop` · `tien-to-nguoc` · `chuoi-la-that` · `dau-khop` · `dau-truoc` ·
 * `me-live`). Bản chạy khai loại bằng `DATA_API_ENVIRONMENT` của tiến trình.
 * Đầu ra: một dòng `KQ <json>` — mỗi lời gọi `{ status, than, traKhoa, soCau }`: số câu có tên bảng `api_keys` và tổng số câu
 * đi qua pool trong lời gọi ấy.
 */
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";

const ca = JSON.parse(process.env.PB31_CA ?? "{}") as {
  goi: { p: string; h?: Record<string, string>; hong?: boolean }[];
  pha?: string | null;
};

const { pool } = await import("../src/db/client.js");
let hong = false;
let traKhoa = 0;
let soCau = 0;
const queryGoc = pool.query.bind(pool);
const connectGoc = pool.connect.bind(pool);
const loiKetNoi = () => Object.assign(new Error("PB31 pool hỏng"), { code: "08006" });
(pool as any).query = (...a: unknown[]) => {
  const s = typeof a[0] === "string" ? a[0] : String((a[0] as { text?: string })?.text ?? "");
  soCau += 1;
  if (/\bapi_keys\b/.test(s)) traKhoa += 1;
  if (hong) return Promise.reject(loiKetNoi());
  return (queryGoc as any)(...a);
};
(pool as any).connect = (...a: unknown[]) => {
  soCau += 1;
  if (hong) return Promise.reject(loiKetNoi());
  return (connectGoc as any)(...a);
};

const authMod = await import("../src/middleware/auth.js");
const kk = await import("../src/lib/khoa-khach.js");
const { taoRouteLayer } = await import("../src/middleware/route-layer.js");
const { lopCuaRoute } = await import("../src/contract/route-layers.js");
const { layerGrant } = await import("../src/middleware/layer-grant.js");
const { quota } = await import("../src/middleware/quota.js");
const { marketsRoute } = await import("../src/routes/markets.js");
const { taoListingsRoute } = await import("../src/routes/listings.js");
const { SOURCE_HIDDEN } = await import("../src/contract/vocab.generated.js");
const { taoMeRoute } = await import("../src/routes/me.js");

const ban = () => authMod.moiTruongBan() as "test" | "live";
const pha = ca.pha ?? null;
// Bản hỏng của hàm loại khoá: «khớp» = khoá họ vnre_ luôn cùng loại với bản · «ngược» = đảo test↔live · «chuỗi lạ là thật» =
// mọi chuỗi không mang vnre_test_ coi là khoá thật.
const nguoc = (k: string): "test" | "live" | null => {
  const l = kk.loaiKhoa(k);
  return l === null ? null : l === "test" ? "live" : "test";
};
const loai: (k: string) => "test" | "live" | null =
  pha === "tien-to-khop" ? (k) => (k.startsWith("vnre_") ? ban() : null)
  : pha === "tien-to-nguoc" ? nguoc
  : pha === "chuoi-la-that" ? (k) => (k.startsWith("vnre_test_") ? "test" : "live")
  : kk.loaiKhoa;
const dauDb = pha === "dau-khop" ? { kiem: async () => true } : authMod.taoDemDauDb();
const layDb = async () => pool;

const a = new Hono();
if (pha === "dau-truoc") {
  // Bản hỏng: đọc dấu DB TRƯỚC khi đọc khoá — lời gọi không khoá cũng chạm DB.
  a.use("*", createMiddleware(async (c, next) => {
    try {
      await authMod.docDauDb(pool);
    } catch {
      return c.json({ error: { code: "AUTH_UNAVAILABLE", message: authMod.KEY_STORE_UNAVAILABLE_MESSAGE } }, 503);
    }
    return next();
  }));
}
a.use("*", authMod.taoAuth(layDb, authMod.taoDemKhoa(), dauDb, loai));
a.use("*", taoRouteLayer(lopCuaRoute));
a.use("*", layerGrant);
a.use("*", quota);
a.route("/v1/markets", marketsRoute);
a.route("/v1/listings", taoListingsRoute(SOURCE_HIDDEN));
a.route("/v1/me", taoMeRoute(layDb, Date.now, pha === "me-live" ? () => "live" : authMod.moiTruongBan));
a.notFound((c) => c.json({ error: { code: "NOT_FOUND", message: "Endpoint not found" } }, 404));

const kq: { status: number; than: unknown; traKhoa: number; soCau: number }[] = [];
for (const g of ca.goi) {
  hong = g.hong === true;
  const t0 = traKhoa;
  const c0 = soCau;
  const r = await a.request(g.p, { headers: g.h ?? {} });
  const vanBan = await r.text();
  let than: unknown = null;
  try {
    than = JSON.parse(vanBan);
  } catch {
    than = vanBan.slice(0, 200);
  }
  kq.push({ status: r.status, than, traKhoa: traKhoa - t0, soCau: soCau - c0 });
}
hong = false;
console.log(`KQ ${JSON.stringify(kq)}`);
await pool.end();
process.exit(0);
