import { createMiddleware } from "hono/factory";

import { khoaRoute, lopCuaRoute, ROUTE_LAYER_NOT_DECLARED, type DataLayer } from "../contract/route-layers.js";

/**
 * Đóng mặc định theo lớp (PB12): một lời gọi mà route xử lý khớp nó không khai lớp trong bảng `ROUTE_LAYERS` → 503
 * ROUTE_LAYER_NOT_DECLARED, handler không chạy. Gắn SAU `auth` (khoá sai vẫn 401 trước khi tra bảng).
 *
 * Route xử lý = phần tử của `c.req.matchedRoutes` có `handler.length < 2` — quy ước của chính Hono để tách middleware
 * (`(c, next)`) khỏi handler (`(c)`). `matchedRoutes` theo thứ tự đăng ký, và Hono chạy handler khớp ĐẦU TIÊN, nên:
 *  - lớp ghi vào ngữ cảnh `dataLayer` (để bước kiểm khoá theo lớp PB14 đọc) là lớp của route xử lý ĐẦU TIÊN — route thực chạy;
 *  - đóng khi BẤT KỲ route xử lý nào khớp lời gọi mà chưa khai lớp (PB12 vòng 3): đường tĩnh mới cạnh một đường có tham số
 *    (`/v1/properties/<mới>` cạnh `/:upi`) đóng dù đăng ký trước hay sau đường có tham số, không mượn lớp của đường kia.
 * Không khớp route xử lý nào → đi tiếp tới `notFound` (404) như cũ.
 * Cũng ghi `routeKey` (khoá bảng `"<method> <path>"` của route thực chạy) để `quota` nhận đường tài khoản (PB28).
 */
export function taoRouteLayer(lopCua: (method: string, path: string) => DataLayer | undefined = lopCuaRoute) {
  return createMiddleware<{ Variables: { dataLayer: DataLayer; routeKey: string } }>(async (c, next) => {
    const xuLy = c.req.matchedRoutes.filter((r) => r.handler.length < 2);
    const r = xuLy[0];
    if (!r) return next();
    const lop = xuLy.every((x) => lopCua(x.method, x.path) !== undefined) ? lopCua(r.method, r.path) : undefined;
    if (lop === undefined) return c.json({ error: { ...ROUTE_LAYER_NOT_DECLARED } }, 503);
    c.set("dataLayer", lop);
    c.set("routeKey", khoaRoute(r.method, r.path));
    return next();
  });
}

export const routeLayer = taoRouteLayer();
