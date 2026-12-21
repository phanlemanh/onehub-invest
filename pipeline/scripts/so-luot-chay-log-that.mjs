// so-luot-chay-log-that.mjs — BT5 so-luot-chay-s06: log mẫu do CHÍNH scripts/lib/job-step.sh in (E2 đọc, E3 nạp cùng log này).
// Bash source nguyên tệp rồi gọi job_step thật; năm dòng cũ trước ZC29 (không giờ) đứng đầu như log máy thu đã có.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const JOB_STEP_SH = path.join(GOC, "scripts/lib/job-step.sh");

// Năm dòng của một lượt thật trước ZC29, chép nguyên văn từ log máy thu (21/12) — không có giờ.
export const LUOT_CU = [
  "JOB STEP [chotot-daily] bước transform-chotot mã 0 giây 646 nhanh 0",
  "JOB STEP [chotot-daily] bước transform-media mã 0 giây 21 nhanh 0",
  "JOB STEP [chotot-daily] bước refresh-bait-gap mã 0 giây 23 nhanh 0",
  "JOB STEP [chotot-daily] bước resolve-properties mã 0 giây 10 nhanh 0",
  "JOB STEP [chotot-daily] bước xep-hang-gia mã 0 giây 24 nhanh 0",
];

// Bước job_step thật: [job, nhãn, mã mong đợi, giây tối thiểu]. Ba bước đầu của chuỗi S06 (một bước mã 7, một bước ngủ 2 giây); một bước của job khác.
export const BUOC_THAT = [
  ["chotot-daily", "transform-chotot", 0, 0],
  ["chotot-daily", "transform-media", 7, 0],
  ["chotot-daily", "refresh-bait-gap", 0, 2],
  ["s03-nap-15phut", "buoc-job-khac", 0, 0],
];

/** Ghi log vào `tep`, trả { buf, t0, t1 } — t0/t1 là đồng hồ của test quanh lúc job_step chạy (ms). */
export function sinhLogThat(tep) {
  writeFileSync(tep, LUOT_CU.map((d) => `${d}\n`).join(""));
  const lenh = BUOC_THAT.map(([job, nhan, ma, ngu]) =>
    ngu > 0 ? `job_step ${job} ${nhan} sleep ${ngu}` : `job_step ${job} ${nhan} sh -c 'exit ${ma}'`).join("\n");
  const t0 = Date.now();
  execFileSync("bash", ["-c", `. "$1"\nexec 2>>"$2"\n${lenh}\nexit 0`, "sinh-log", JOB_STEP_SH, tep], { env: { PATH: process.env.PATH } });
  const t1 = Date.now();
  return { buf: readFileSync(tep), t0, t1 };
}
