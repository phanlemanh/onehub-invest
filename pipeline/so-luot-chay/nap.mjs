#!/usr/bin/env node
// nap.mjs — nạp dòng `JOB STEP` của các job khai ở job.mjs vào sổ lượt chạy (BT5 so-luot-chay-s06, bảng của migration 178).
//   node pipeline/so-luot-chay/nap.mjs [--thu | --kiem] [--log <tệp>]
// Chỉ mở log để đọc. Đọc trọn tệp mỗi lượt và lọc dòng đã có theo nội dung, nên chết giữa chừng hay log bị cắt thì lượt sau vẫn đúng.
// `--thu` chạy trọn rồi ROLLBACK; `--kiem` không nạp, chỉ so sổ với log (kiem.mjs).
// Mã thoát: 0 bình thường · 1 lỗi khác, gồm DB không nối được, `--kiem` thấy thiếu dòng · 2 log vắng hoặc chưa áp 178 · 3 có dòng không đọc
// được hay bước lạ MỚI (mỗi dòng chỉ báo ở lượt thấy lần đầu, vì job chạy 15 phút một lần).
// Cần DATABASE_URL: thiếu thì dừng, không rơi về DB máy thu (chay.sh đặt giá trị mặc định cho launchd).
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import pg from "pg";

import { docLog } from "./doc.mjs";
import { ganLuot } from "./gom.mjs";
import { JOBS } from "./job.mjs";
import { kiem, phanTram } from "./kiem.mjs";

const TEP_NAY = fileURLToPath(import.meta.url);
const GOC = path.resolve(path.dirname(TEP_NAY), "../..");
const khoaDong = (r) => `${r.lineHash}#${r.repeatNo}`;

const CHEN_BUOC = `INSERT INTO job_step_runs
  (job, source_code, step, step_no, steps_expected, exit_code, duration_seconds, fast_run, started_at, ended_at, run_key, log_file, log_offset, line_hash, repeat_no)
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15) ON CONFLICT DO NOTHING`;
const CHEN_LOI = `INSERT INTO job_step_rejects (job, log_file, line_head, line_hash, repeat_no) VALUES ($1, $2, $3, $4, $5) ON CONFLICT DO NOTHING`;
const LUOT_CUOI = `SELECT run_key, ended_at, (SELECT max(step_no) FROM job_step_runs x WHERE x.job = c.job AND x.run_key = c.run_key) AS step_no
  FROM job_step_runs c WHERE job = $1 ORDER BY id DESC LIMIT 1`;

/** Lỗi biết trước, in đúng câu và thoát đúng mã, không kèm vết lỗi. */
class LoiBiet extends Error {
  constructor(cau, ma) {
    super(cau);
    this.ma = ma;
  }
}

async function doiDaAp(client) {
  const { rows } = await client.query("SELECT to_regclass('job_step_runs') IS NOT NULL AS co");
  if (!rows[0].co) throw new LoiBiet("chưa áp 178 (db/migrations/178_so_luot_chay.sql)", 2);
}

/** Nạp một job trong một giao dịch. `loiMoi`, `buocLa` chỉ gồm dòng vào sổ ở chính lượt này; `ma` là 3 khi một trong hai khác rỗng. */
export async function napJob(client, khai, { log, thu = false }) {
  const { job, source, steps } = khai;
  await client.query("BEGIN");
  try {
    // Khoá trước, đọc log sau: đọc log trước thì lượt chờ khoá có thể cầm bản log cũ hơn sổ và gom sai lượt.
    await client.query("SELECT pg_advisory_xact_lock(hashtext('so-luot-chay'))");
    const { rows, rejects } = docLog(readFileSync(log), job);
    const daCo = (await client.query('SELECT line_hash AS "lineHash", repeat_no AS "repeatNo", run_key FROM job_step_runs WHERE job = $1', [job])).rows;
    const daNap = new Set(daCo.map(khoaDong));
    const [cuoi] = (await client.query(LUOT_CUOI, [job])).rows;
    const moi = ganLuot(rows.filter((r) => !daNap.has(khoaDong(r))), {
      steps,
      cuoi: cuoi ? { runKey: cuoi.run_key, stepNo: cuoi.step_no, endedAt: cuoi.ended_at } : null,
      daCo: new Set(daCo.map((r) => r.run_key)),
    });
    const ten = path.basename(log);
    const buocLa = new Set();
    const loiMoi = [];
    let them = 0;
    for (const r of moi) {
      const kq = await client.query(CHEN_BUOC, [job, source, r.step, r.stepNo, r.stepsExpected, r.exitCode, r.seconds, r.fastRun,
        r.startedAt, r.endedAt, r.runKey, ten, r.offset, r.lineHash, r.repeatNo]);
      them += kq.rowCount;
      if (r.stepNo === null) buocLa.add(r.step);
    }
    for (const l of rejects) {
      if ((await client.query(CHEN_LOI, [job, ten, l.head, l.lineHash, l.repeatNo])).rowCount) loiMoi.push(l);
    }
    await client.query(thu ? "ROLLBACK" : "COMMIT");
    return { them, buocLa: [...buocLa], loiMoi, ma: loiMoi.length || buocLa.size ? 3 : 0 };
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  }
}

async function motJob(client, khai, { kiemSo, log, thu }) {
  if (kiemSo) {
    const k = await kiem(client, khai, { log });
    if (k.trongLog === 0) console.error(`${khai.job}: không có dòng JOB STEP nào để so`);
    else console.log(`${khai.job}: trong log ${k.trongLog} · trong sổ ${k.trongSo} (${phanTram(k.trongSo, k.trongLog)}) · không đọc được ${k.khongDocDuoc}`);
    for (const d of k.thieu) console.error(`${khai.job}: ${d}`);
    return k.ma;
  }
  const { them, buocLa, loiMoi, ma } = await napJob(client, khai, { log, thu });
  console.log(`${thu ? "chạy thử, không ghi — " : ""}${khai.job}: thêm ${them} dòng bước`);
  for (const l of loiMoi) console.error(`${khai.job}: dòng ${l.lineNo} không đọc được: ${l.head}`);
  for (const b of buocLa) console.error(`${khai.job}: bước lạ: ${b}`);
  return ma;
}

async function main() {
  const { values } = parseArgs({ options: { thu: { type: "boolean", default: false }, kiem: { type: "boolean", default: false }, log: { type: "string" } } });
  if (!process.env.DATABASE_URL) throw new LoiBiet("thiếu DATABASE_URL", 1);
  let client;
  try {
    client = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
  } catch (e) {
    // Chỉ in mã lỗi: thông điệp gốc có thể mang chuỗi kết nối.
    throw new LoiBiet(`không nối được DB (${e.code ?? e.name})`, 1);
  }
  try {
    await doiDaAp(client);
    let ma = 0;
    for (const khai of JOBS) {
      const log = values.log ?? path.join(GOC, khai.log);
      // Job này hỏng thì job sau vẫn chạy; giữ mã khác 0 đầu tiên, như job_run của scripts/lib/job-step.sh.
      let maJob;
      try {
        maJob = await motJob(client, khai, { kiemSo: values.kiem, log, thu: values.thu });
      } catch (e) {
        if (e.path !== log) throw e;
        console.error(`so-luot-chay: log vắng: ${path.basename(log)} (${e.code})`);
        maJob = 2;
      }
      ma ||= maJob;
    }
    return ma;
  } finally {
    await client.end();
  }
}

// launchd gọi qua symlink ~/dev/one-invest: so chuỗi thô thì main không chạy và lượt thoát 0 im lặng.
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(TEP_NAY)) {
  try {
    process.exitCode = await main();
  } catch (e) {
    console.error(`so-luot-chay: ${e.message}`);
    process.exitCode = e.ma ?? 1;
  }
}
