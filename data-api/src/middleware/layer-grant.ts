import { createMiddleware } from "hono/factory";

import type { DataLayer } from "../contract/route-layers.js";
import type { ApiKeyContext } from "./auth.js";

/**
 * Chặn theo lớp của thoả thuận (PB14). Gắn SAU `routeLayer` (PB12 đặt `dataLayer` của đường xử lý). Đường có lớp L0/L1/L2 mà
 * lớp đó không nằm trong thoả thuận đang hiệu lực của khoá → 403 LAYER_NOT_GRANTED, handler không chạy. Đường `none` không
 * xét lớp. Không có `apiKey` (chế độ mở, `/health`) → không xét.
 */
export const LAYER_NOT_GRANTED = "LAYER_NOT_GRANTED";

export const layerGrant = createMiddleware<{ Variables: { dataLayer: DataLayer; apiKey: ApiKeyContext } }>(async (c, next) => {
  const k = c.get("apiKey");
  const lop = c.get("dataLayer");
  if (!k || lop === undefined || lop === "none") return next();
  if (!k.layers.includes(lop)) {
    return c.json(
      { error: { code: LAYER_NOT_GRANTED, message: `This API key's agreement does not include data layer ${lop}` } },
      403,
    );
  }
  return next();
});
