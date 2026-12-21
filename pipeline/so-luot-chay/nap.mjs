#!/usr/bin/env node
// nap.mjs — nạp dòng `JOB STEP` của các job khai ở job.mjs vào sổ lượt chạy (BT5 so-luot-chay-s06, bảng của migration 178).
//   node pipeline/so-luot-chay/nap.mjs [--thu] [--log <tệp>]
// Chỉ mở log để đọc. Đọc trọn tệp mỗi lượt và lọc dòng đã có theo nội dung, nên chết giữa chừng hay log bị cắt thì lượt sau vẫn đúng.
// `--thu` chạy trọn rồi ROLLBACK. Cần DATABASE_URL: thiếu thì dừng, không rơi về DB máy thu (chay.sh đặt giá trị mặc định cho launchd).
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import pg from "pg";

import { docLog } from "./doc.mjs";
import { ganLuot } from "./gom.mjs";
import { JOBS } from "./job.mjs";

const TEP_NAY = fileURLToPath(import.meta.url);
const GOC = path.resolve(path.dirname(TEP_NAY), "../..");
const khoaDong = (r) => `${r.lineHash}#${r.repeatNo}`;

const CHEN_BUOC = `INSERT INTO job_step_runs
  (job, source_code, step, step_no, steps_expected, exit_code, duration_seconds, fast_run, started_at, ended_at, run_key, log_file, log_offset, line_hash, repeat_no)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) ON CONFLICT DO NOTHING`;
const LUOT_CUOI = `SELECT run_key, ended_at, (SELECT max(step_no) FROM job_step_runs x WHERE x.job = c.job AND x.run_key = c.run_key) AS step_no
  FROM job_step_runs c WHERE job = $1 ORDER BY id DESC LIMIT 1`;

/** Nạp một job trong một giao dịch. Trả số dòng bước đã thêm. */
export async function napJob(client, khai, { log, thu = false }) {
  const { job, source, steps } = khai;
  await client.query("BEGIN");
  try {
    // Khoá trước, đọc log sau: đọc log trước thì lượt chờ khoá có thể cầm bản log cũ hơn sổ và gom sai lượt.
    await client.query("SELECT pg_advisory_xact_lock(hashtext('so-luot-chay'))");
    const { rows } = docLog(readFileSync(log), job);
    const daCo = (await client.query('SELECT line_hash AS "lineHash", repeat_no AS "repeatNo", run_key FROM job_step_runs WHERE job = $1', [job])).rows;
    const daNap = new Set(daCo.map(khoaDong));
    const [cuoi] = (await client.query(LUOT_CUOI, [job])).rows;
    const moi = ganLuot(rows.filter((r) => !daNap.has(khoaDong(r))), {
      steps,
      cuoi: cuoi ? { runKey: cuoi.run_key, stepNo: cuoi.step_no, endedAt: cuoi.ended_at } : null,
      daCo: new Set(daCo.map((r) => r.run_key)),
    });
    let them = 0;
    for (const r of moi) {
      const kq = await client.query(CHEN_BUOC, [job, source, r.step, r.stepNo, r.stepsExpected, r.exitCode, r.seconds, r.fastRun,
        r.startedAt, r.endedAt, r.runKey, path.basename(log), r.offset, r.lineHash, r.repeatNo]);
      them += kq.rowCount;
    }
    await client.query(thu ? "ROLLBACK" : "COMMIT");
    return { them };
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

async function main() {
  const { values } = parseArgs({ options: { thu: { type: "boolean", default: false }, log: { type: "string" } } });
  if (!process.env.DATABASE_URL) {
    console.error("nap: thiếu DATABASE_URL");
    return 1;
  }
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    for (const khai of JOBS) {
      const { them } = await napJob(client, khai, { log: values.log ?? path.join(GOC, khai.log), thu: values.thu });
      console.log(`${values.thu ? "chạy thử, không ghi — " : ""}${khai.job}: thêm ${them} dòng bước`);
    }
    return 0;
  } finally {
    await client.end();
  }
}

// launchd gọi qua symlink ~/dev/one-invest: so chuỗi thô thì main không chạy và lượt thoát 0 im lặng.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(TEP_NAY)) process.exitCode = await main();
