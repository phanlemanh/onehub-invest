import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { marketsRoute } from "./routes/markets.js";
import { KIND, taoListingsRoute } from "./routes/listings.js";
import { SOURCE_HIDDEN } from "./contract/vocab.generated.js";
import { dealsRoute } from "./routes/deals.js";
import { assetStatsRoute } from "./routes/asset-stats.js";
import { priceStatsRoute } from "./routes/price-stats.js";
import { schemaListing } from "./contract/listing.js";
import { coverageRoute } from "./routes/coverage.js";
import { propertiesRoute } from "./routes/properties.js";
import { BUILDING_KEYS, LOOKUP_EXTRA_KEYS, UNIT_KEYS, schemaTu } from "./contract/property.js";
import { auth } from "./middleware/auth.js";
import { routeLayer } from "./middleware/route-layer.js";
import { layerGrant } from "./middleware/layer-grant.js";
import { quota } from "./middleware/quota.js";
import { DATA_LAYERS, lopCuaPathOpenapi } from "./contract/route-layers.js";
import { errorHandler } from "./middleware/error-handler.js";
import { ganTrangDocs } from "./docs/pages.js";

export const API_VERSION = "0.2.0";

/**
 * Dựng app. `dsNguonAn` = danh sách nguồn không hiển thị công khai (app mặc định dùng hằng sinh SOURCE_HIDDEN; không đặt giá
 * trị mặc định cho tham số — `undefined` phải là sổ hỏng, không được rơi về hằng sinh); sổ hỏng chỉ đóng
 * /v1/listings (503 HIDDEN_SOURCES_NOT_CONFIGURED, PB10), các route khác không đổi — test dựng app với sổ hỏng qua hàm này.
 */
export function taoApp(dsNguonAn: unknown): Hono {
const app = new Hono();

app.use("*", logger());
app.use("*", cors({ origin: "*", exposeHeaders: ["X-RateLimit-Limit", "X-RateLimit-Remaining", "Retry-After"] }));
// PB29: bốn trang tài liệu /docs đăng ký TRƯỚC auth — handler trả HTML, không gọi next(), nên không tầng khoá, lớp, hạn mức
// nào chạy và không câu DB nào chạm. Dời xuống dưới auth là /docs đòi khoá (test docs.test.ts ca AC-1 chiều đỏ).
ganTrangDocs(app, API_VERSION);
app.use("*", auth);
// PB12: route xử lý chưa khai lớp trong data-api/src/contract/route-layers.ts → 503 (đóng mặc định). Sau auth.
app.use("*", routeLayer);
// PB14: lớp của đường không nằm trong thoả thuận của khoá → 403 LAYER_NOT_GRANTED. Sau routeLayer.
app.use("*", layerGrant);
// PB15: hạn mức lượt gọi mỗi ngày của khách (429 + Retry-After tới 0h giờ VN). Sau layerGrant — chỉ đếm lời gọi được phục vụ.
app.use("*", quota);

app.onError(errorHandler);

app.get("/health", (c) => c.json({ status: "ok", version: API_VERSION }));

app.route("/v1/markets", marketsRoute);
app.route("/v1/listings", taoListingsRoute(dsNguonAn));
app.route("/v1/deals", dealsRoute); // 410 — gộp vào /v1/listings?minBelowMedianPct=
app.route("/v1/asset-stats", assetStatsRoute); // 410 — đổi tên thành /v1/price-stats
app.route("/v1/price-stats", priceStatsRoute);
app.route("/v1/coverage", coverageRoute);
// Property = danh bạ nhà (toà, căn — UPI); KHÔNG phải resource Property của RESO (resource đó là một tin rao).
app.route("/v1/properties", propertiesRoute);

/** Gắn lớp dữ liệu vào từng path của tài liệu — đọc từ bảng route-layers.ts, không path nào ghi lớp tay (PB12). */
function ganLop(paths: Record<string, Record<string, unknown>>) {
  return Object.fromEntries(Object.entries(paths).map(([p, v]) => [p, { ...v, "x-data-layer": lopCuaPathOpenapi(p) }]));
}

app.get("/openapi.json", (c) => {
  return c.json({
    openapi: "3.1.0",
    info: {
      title: "OneHub Data API",
      description: "Real estate data API for Vietnam",
      version: API_VERSION,
      license: { name: "MIT" },
    },
    servers: [{ url: `http://localhost:${process.env.PORT ?? 3001}` }],
    "x-data-layers": DATA_LAYERS,
    paths: ganLop({
      "/health": { get: { summary: "Health check", responses: { 200: { description: "OK" } } } },
      "/v1/markets": { get: { summary: "List markets (id, name, countryCode, listingCount), most listings first", responses: { 200: { description: "Market list" } } } },
      "/v1/markets/{id}": { get: { summary: "One market (id, name, countryCode, listingCount)", responses: { 200: { description: "Market" }, 404: { description: "Not found" } } } },
      "/v1/markets/{id}/submarkets": { get: { summary: "Submarkets of a market (id, name, listingCount), by name", responses: { 200: { description: "Submarket list" } } } },
      "/v1/listings": { get: { summary: `Listings (RESO Property resource): ?kind=${KIND.join("|")}, market, area, bedroomsTotal, minBelowMedianPct, project, limit, offset`, responses: { 200: { description: "Listing list", content: { "application/json": { schema: { type: "object", properties: { data: { type: "array", items: { $ref: "#/components/schemas/Listing" } } } } } } }, 503: { description: "HIDDEN_SOURCES_NOT_CONFIGURED — hidden-source list unusable, listings closed" } } } },
      "/v1/listings/{listingKey}": { get: { summary: "One listing by listingKey", responses: { 200: { description: "Listing", content: { "application/json": { schema: { type: "object", properties: { data: { $ref: "#/components/schemas/Listing" } } } } } }, 404: { description: "Not found" }, 503: { description: "HIDDEN_SOURCES_NOT_CONFIGURED — hidden-source list unusable, listings closed" } } } },
      "/v1/price-stats": { get: { summary: "Price statistics by area (?area= or ?market=)", responses: { 200: { description: "Stats" } } } },
      "/v1/coverage": { get: { summary: "Data coverage", responses: { 200: { description: "Coverage" } } } },
      "/v1/properties": { get: { summary: "Property (danh bạ nhà): buildings of a project — ?project=<node id | project name>; units are never listed", responses: { 200: { description: "Building list" } } } },
      "/v1/properties/lookup": { get: { summary: "Property: look up ONE unit by ?project=&building=&unitNumber= the caller already knows", responses: { 200: { description: "Zero or one unit" } } } },
      "/v1/properties/{universalPropertyId}": { get: { summary: "Property: one building by UniversalPropertyId", responses: { 200: { description: "Building" } } } },
      "/v1/properties/{universalPropertyId}/units/{unitKey}": { get: { summary: "Property: one unit by its opaque unitKey", responses: { 200: { description: "Unit" } } } },
    }),
    components: {
      schemas: {
        // Sinh từ data-api/src/contract/property.ts — nguồn duy nhất của khoá phần tử Property.
        PropertyBuilding: schemaTu(BUILDING_KEYS),
        PropertyUnit: schemaTu([...BUILDING_KEYS, ...UNIT_KEYS]),
        PropertyUnitLookup: schemaTu([...BUILDING_KEYS, ...UNIT_KEYS, ...LOOKUP_EXTRA_KEYS]),
        // Sinh từ data-api/src/contract/listing.ts — nguồn duy nhất của khoá phần tử Listing.
        Listing: schemaListing(),
      },
    },
  });
});

app.notFound((c) => c.json({ error: { code: "NOT_FOUND", message: "Endpoint not found" } }, 404));
return app;
}

const app = taoApp(SOURCE_HIDDEN);
export default app;
