/**
 * Bảng đường → lớp dữ liệu (PB12) — nguồn DUY NHẤT. Middleware `routeLayer`, `/openapi.json` và test cùng đọc tệp này;
 * không tệp nào khác trong `src/` được gán lớp cho một đường.
 *
 * Lớp theo thoả thuận khách API (ROADMAP §3 mục 65): L0 danh mục · L1 thị trường tổng hợp · L2 tin rao từng tin ·
 * L3 liên hệ người bán. L3 là khối trường `listAgent` NẰM TRONG tin rao (gắn ở mức trường, PB18), không phải một đường,
 * nên không có dòng nào của bảng mang L3. `none` = đường không mang dữ liệu (kiểm sức khoẻ, tài liệu, đường đã gỡ 410).
 *
 * Khoá = `"<method> <path>"` đúng như `app.routes` của Hono (vd `"GET /v1/markets/:id"`, `"ALL /v1/deals/*"`). Thêm một
 * đường mới mà không thêm dòng ở đây → đường đó trả 503 ROUTE_LAYER_NOT_DECLARED (đóng mặc định).
 */

export type DataLayer = "L0" | "L1" | "L2" | "none";

/** Mô tả bốn lớp thoả thuận (in vào `/openapi.json` dưới `x-data-layers`). */
export const DATA_LAYERS = {
  L0: "Catalog: markets, submarkets and the property directory (buildings, units the caller already knows)",
  L1: "Aggregated market data: price statistics and data coverage",
  L2: "Individual listings",
  L3: "Seller contact fields inside a listing (field-level, never a route)",
} as const;

/** Lớp của từng đường (Hỏi-1, lối A — Mạnh duyệt Cổng Phạm vi 29/11). */
export const ROUTE_LAYERS: Readonly<Record<string, DataLayer>> = {
  "GET /health": "none",
  "GET /openapi.json": "none",
  "GET /docs": "none",
  "GET /docs/quickstart": "none",
  "GET /docs/authentication": "none",
  "GET /docs/reference": "none",
  "GET /docs/*": "none",
  "GET /v1/markets/:id/insights": "none",
  "ALL /v1/deals/*": "none",
  "ALL /v1/asset-stats/*": "none",
  // PB28: đường tài khoản (xem ACCOUNT_ROUTES dưới) — không mang dữ liệu BĐS, vẫn đòi khoá.
  "GET /v1/me": "none",
  "GET /v1/markets": "L0",
  "GET /v1/markets/:id": "L0",
  "GET /v1/markets/:id/submarkets": "L0",
  "GET /v1/properties": "L0",
  "GET /v1/properties/lookup": "L0",
  "GET /v1/properties/:upi": "L0",
  "GET /v1/properties/:upi/units/:unitKey": "L0",
  "GET /v1/projects": "L0",
  "GET /v1/projects/:id": "L0",
  "GET /v1/price-stats": "L1",
  "GET /v1/coverage": "L1",
  "GET /v1/listings": "L2",
  "GET /v1/listings/:listingKey": "L2",
};

/**
 * Đường tài khoản (PB28, hồ sơ data-api-v1-me): đường về CHÍNH khoá đang gọi, không mang dữ liệu BĐS — lớp `none` nhưng vẫn
 * đòi khoá, và KHÔNG ăn vào hạn mức lượt gọi (Hỏi-1, Mạnh duyệt 12/12). Nguồn DUY NHẤT của ngoại lệ ấy: middleware `quota`
 * so nguyên khoá route (`routeKey` do `routeLayer` ghi) với tập này — không so chuỗi đường dẫn — và `/openapi.json` đọc nó
 * để giữ yêu cầu khoá. Mọi phần tử phải có lớp `none` trong `ROUTE_LAYERS` (test v1-me.test.ts).
 */
export const ACCOUNT_ROUTES: ReadonlySet<string> = new Set(["GET /v1/me"]);

/** Thân trả về khi một đường chưa khai lớp (thông điệp ghim — không nêu đường, không nêu khoá). */
export const ROUTE_LAYER_NOT_DECLARED = {
  code: "ROUTE_LAYER_NOT_DECLARED",
  message: "This endpoint has no data layer declared in data-api/src/contract/route-layers.ts: refusing to serve it.",
} as const;

/** Khoá bảng của một route Hono. */
export const khoaRoute = (method: string, path: string) => `${method} ${path}`;

/** Lớp của route, hoặc `undefined` khi bảng không khai. */
export const lopCuaRoute = (method: string, path: string): DataLayer | undefined =>
  Object.prototype.hasOwnProperty.call(ROUTE_LAYERS, khoaRoute(method, path)) ? ROUTE_LAYERS[khoaRoute(method, path)] : undefined;

/** Chuẩn hoá đường để khớp Hono (`:upi`) với OpenAPI (`{universalPropertyId}`) không theo tên tham số. */
export const chuanHoaDuong = (p: string) => p.replace(/:[A-Za-z0-9_]+/g, "{}").replace(/\{[^}]*\}/g, "{}");

/** Lớp của một path OpenAPI (method GET) theo bảng, hoặc `undefined`. */
export function lopCuaPathOpenapi(path: string, method = "GET"): DataLayer | undefined {
  const dich = chuanHoaDuong(path);
  for (const [khoa, lop] of Object.entries(ROUTE_LAYERS)) {
    const [m, p] = khoa.split(" ");
    if ((m === method.toUpperCase() || m === "ALL") && chuanHoaDuong(p) === dich) return lop;
  }
  return undefined;
}
