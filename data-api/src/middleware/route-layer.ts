import { createMiddleware } from "hono/factory";

import { lopCuaRoute, ROUTE_LAYER_NOT_DECLARED, type DataLayer } from "../contract/route-layers.js";

/**
 * Đóng mặc định theo lớp (PB12): route xử lý đã khớp mà bảng `ROUTE_LAYERS` không khai → 503 ROUTE_LAYER_NOT_DECLARED,
 * handler không chạy. Gắn SAU `auth` (khoá sai vẫn 401 trước khi tra bảng).
 *
 * Route xử lý = phần tử cuối của `c.req.matchedRoutes` có `handler.length < 2` — quy ước của chính Hono để tách middleware
 * (`(c, next)`) khỏi handler (`(c)`). Không khớp route xử lý nào → đi tiếp tới `notFound` (404) như cũ.
 * Lớp tìm được ghi vào ngữ cảnh `dataLayer` để bước kiểm khoá theo lớp (PB14) đọc.
 */
export const routeLayer = createMiddleware<{ Variables: { dataLayer: DataLayer } }>(async (c, next) => {
  const xuLy = c.req.matchedRoutes.filter((r) => r.handler.length < 2);
  const r = xuLy[xuLy.length - 1];
  if (!r) return next();
  const lop = lopCuaRoute(r.method, r.path);
  if (lop === undefined) return c.json({ error: { ...ROUTE_LAYER_NOT_DECLARED } }, 503);
  c.set("dataLayer", lop);
  return next();
});
