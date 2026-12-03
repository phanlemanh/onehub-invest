#!/usr/bin/env node
// GT8 (ro-quang-cao-ngoai-so-tin) E8 ui-check: nạp khối facts do 600 sinh (app/tests/fixtures/data-flow-ro-quang-cao.json) vào
// data_flow_snapshot của cụm DB dùng một lần, cho cả ba cửa sổ, để /ops/data-flow vẽ đúng khối ấy. Chỉ nhận DB oneinvest_suite_<…>.
//   bash db/db-thu.sh oneinvest_suite_gt8_ui --chay-trong bash -c 'node pipeline/scripts/gt8-ui-seed.mjs && …'
import { readFileSync } from "node:fs";
import { join } from "node:path";

import pg from "pg";

const URL_DB = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(URL_DB)) {
  console.error("gt8-ui-seed: cần DB oneinvest_suite_<…> của db-thu --chay-trong");
  process.exit(2);
}
const facts = readFileSync(join(import.meta.dirname, "../../app/tests/fixtures/data-flow-ro-quang-cao.json"), "utf8");
const c = new pg.Client({ connectionString: URL_DB });
await c.connect();
try {
  for (const w of ["7d", "30d", "all"]) {
    await c.query(
      `INSERT INTO data_flow_snapshot (time_window, computed_at, facts) VALUES ($1, now(), $2::jsonb)
       ON CONFLICT (time_window) DO UPDATE SET computed_at = now(), facts = EXCLUDED.facts`,
      [w, facts],
    );
  }
  console.log("gt8-ui-seed: đã nạp khối data-flow của fixture GT8 cho 7d, 30d, all");
} finally {
  await c.end();
}
