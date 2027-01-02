#!/usr/bin/env node
// lo-thu.mjs <tệp>: dựng lô thử của hồ sơ áp NB6: một thẻ có thật ở lát hai-khu-truc, mọi ô «không nêu». Chỉ đọc DB. Thoát 0 đã ghi · 1 không có thẻ · 2 gọi sai.
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const tep = process.argv[2];
if (!tep || !process.env.DATABASE_URL) { console.error("dùng: DATABASE_URL=… node lo-thu.mjs <tệp>"); process.exit(2); }
const pg = createRequire(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../pipeline/package.json"))("pg");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL, options: "-c default_transaction_read_only=on" });
await c.connect();
try {
  const { rows: [t] } = await c.query("SELECT item_id::int AS id FROM eval_label_items WHERE lat = 'hai-khu-truc' AND ghep ->> 'trung_voi' IS NULL ORDER BY item_id LIMIT 1");
  if (!t) { console.error("lo-thu: lát hai-khu-truc không có thẻ nào"); process.exitCode = 1; } else {
    writeFileSync(tep, JSON.stringify({ batch_id: "nb6-thu", lat: "hai-khu-truc", model: "thu", prompt_version: "thu", autonomy_level: 2,
      items: [{ item_id: t.id, values: { building: { not_stated: true }, stack: { not_stated: true } }, reason: "Lô thử của hồ sơ áp NB6" }] }));
    console.log("lô thử: 1 thẻ, 2 ô không nêu");
  }
} finally { await c.end(); }
