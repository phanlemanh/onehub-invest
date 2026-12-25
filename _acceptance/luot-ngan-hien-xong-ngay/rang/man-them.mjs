// man-them.mjs — BT33 E8: nạp nhật ký do scripts/cloud-sync.sh in vào sổ của bản chạy, bằng bộ nạp thật. Gọi qua man-them.sh. Lượt S03 đêm dở hai
// bước đã có sẵn trong man-nap.mjs của BT6b.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";

import { MUC } from "../../../pipeline/so-luot-chay/job-theo-lich.mjs";
import { napJob } from "../../../pipeline/so-luot-chay/nap.mjs";
import { sinhLogDongBo } from "../../../pipeline/scripts/so-luot-chay-cloud-sync-gia.mjs";

const pg = createRequire(new URL("../../../pipeline/package.json", import.meta.url))("pg");
const url = process.env.DATABASE_URL ?? "";
if (!/@127\.0\.0\.1:\d+\/oneinvest_suite_lco_man$/.test(url) || url.includes(":5433/")) { console.error("man-them: chỉ chạy trên cụm dùng một lần"); process.exit(2); }
const db = new pg.Client({ connectionString: url });
await db.connect();
const tam = mkdtempSync(path.join(os.tmpdir(), "bt33-man-"));
try {
  const log = path.join(tam, "cloud-sync.log");
  writeFileSync(log, sinhLogDongBo("du", { lui: 45 * 60_000 }) + sinhLogDongBo("mot-buoc"));
  const { them } = await napJob(db, MUC.find((m) => m.schedule === "cloud-sync"), { log });
  if (them !== 12) throw new Error(`man-them: nạp ${them}, đợi 12 dòng`);
  const { rows } = await db.query("SELECT status, steps_seen FROM job_runs WHERE schedule = 'cloud-sync' ORDER BY started_at DESC LIMIT 2");
  if (JSON.stringify(rows) !== '[{"status":"ok","steps_seen":1},{"status":"ok","steps_seen":11}]') throw new Error(`man-them: sổ của bản chạy ra ${JSON.stringify(rows)}`);
  console.log("man-them: Đồng bộ máy chủ thêm 2 lượt, lượt mới nhất một bước là ok");
} finally {
  await db.end();
  rmSync(tam, { recursive: true, force: true });
}
