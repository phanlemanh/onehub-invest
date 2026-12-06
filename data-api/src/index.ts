import { serve } from "@hono/node-server";

import app from "./app.js";
import { authMode, KEY_STORE_MISSING_MESSAGE, KEY_STORE_UNAVAILABLE_MESSAGE, MISCONFIGURED_MESSAGE } from "./middleware/auth.js";
import { listingKeySecret, MISSING_LISTING_KEY_MESSAGE } from "./lib/listing-key.js";

// Cấu hình xác thực sai: không khởi động (PB3, PB14). Middleware vẫn đóng mọi lời gọi cho lối vào không qua tệp này (Vercel).
const mode = authMode();
if (mode === "misconfigured") {
  console.error(MISCONFIGURED_MESSAGE);
  process.exit(1);
}
if (listingKeySecret() === null) {
  console.error(MISSING_LISTING_KEY_MESSAGE);
  process.exit(1);
}
// Chế độ tra DB: kho khoá phải có trước khi nghe cổng (PB14 — thay «danh sách khoá rỗng» của PB3).
if (mode === "db") {
  const { pool } = await import("./db/client.js");
  try {
    await pool.query("SELECT 1 FROM api_keys LIMIT 0");
  } catch (e) {
    const code = (e as { code?: string }).code;
    console.error(code === "42P01" || code === "42703" ? KEY_STORE_MISSING_MESSAGE : KEY_STORE_UNAVAILABLE_MESSAGE);
    process.exit(1);
  }
}

const port = Number(process.env.PORT ?? 3001);

console.log(`🚀 OneHub Data API running on :${port}`);

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Listening on http://localhost:${info.port}`);
});
