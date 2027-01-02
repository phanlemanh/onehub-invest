// gio-chep.mjs — giờ của bản chép DB máy thu: bài S03 mới nhất nó có. Chỉ đọc.
import { createRequire } from "node:module";
const { Client } = createRequire(new URL("../../../app/package.json", import.meta.url))("pg");
const c = new Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
console.log((await c.query("SELECT max(captured_at) AS m FROM stg_zalo_posts")).rows[0].m.toISOString());
await c.end();
