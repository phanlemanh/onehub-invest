import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import { marketsRoute } from "./routes/markets.js";
import { taoListingsRoute } from "./routes/listings.js";
import { SOURCE_HIDDEN } from "./contract/vocab.generated.js";
import { dealsRoute } from "./routes/deals.js";
import { assetStatsRoute } from "./routes/asset-stats.js";
import { priceStatsRoute } from "./routes/price-stats.js";
import { coverageRoute } from "./routes/coverage.js";
import { propertiesRoute } from "./routes/properties.js";
import { projectsRoute } from "./routes/projects.js";
import { meRoute } from "./routes/me.js";
import { auth } from "./middleware/auth.js";
import { routeLayer } from "./middleware/route-layer.js";
import { layerGrant } from "./middleware/layer-grant.js";
import { quota } from "./middleware/quota.js";
import { API_VERSION, taoTaiLieuOpenapi } from "./contract/openapi.js";
import { errorHandler } from "./middleware/error-handler.js";
import { ganTrangDocs } from "./docs/pages.js";

export { API_VERSION };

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
app.route("/v1/projects", projectsRoute);
// PB28: đường tài khoản — khoá đang gọi xem lớp, trần, lượt hôm nay của khách, hạn khoá. Đòi khoá như mọi đường; không trừ lượt
// (khai ở ACCOUNT_ROUTES của contract/route-layers.ts, middleware quota đọc).
app.route("/v1/me", meRoute);

// PB27: tài liệu dựng ở contract/openapi.ts, đọc process.env lúc phục vụ (PUBLIC_URL đổi không cần nạp lại module).
app.get("/openapi.json", (c) => c.json(taoTaiLieuOpenapi(process.env)));

app.notFound((c) => c.json({ error: { code: "NOT_FOUND", message: "Endpoint not found" } }, 404));
return app;
}

const app = taoApp(SOURCE_HIDDEN);
export default app;
