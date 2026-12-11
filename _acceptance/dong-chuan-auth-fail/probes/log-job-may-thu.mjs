#!/usr/bin/env node
// log-job-may-thu.mjs — E6 (AC-7) của dong-chuan-auth-fail. CHỈ ĐỌC TỆP, không DB, chỉ chạy trên máy thu.
// Hỏi: log job của S08 (`com.oneinvest.s08-danh-muc`) và S10 (`com.oneinvest.s10-bang-hang`) có nằm trong danh sách
// `timLogJob` của VH1 không — tức dòng AUTH FAIL ra stderr của hai job ấy có tới được bộ đọc không.
// Bộ đọc độc lập: đọc thẳng `StandardErrorPath` của hai plist, không qua `timLogJob`.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const DAY = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
// Gốc checkout chính (launchd chạy mã từ đây): cha của git common dir; ghi đè bằng GOC_CHINH.
const GOC = process.env.GOC_CHINH
  ?? path.dirname(path.resolve(DAY, execFileSync("git", ["-C", DAY, "rev-parse", "--git-common-dir"], { encoding: "utf8" }).trim()));
const THU_MUC = [path.join(GOC, "pipeline/cron"), path.join(homedir(), "Library/LaunchAgents")];
const JOB = ["com.oneinvest.s08-danh-muc", "com.oneinvest.s10-bang-hang"];

const { timLogJob } = await import(pathToFileURL(path.join(DAY, "scripts/lib/canh-bao/doc-nguon.mjs")).href);

let loi = 0;
const hong = (s) => { loi++; console.log(`LỆCH: ${s}`); };

/** Đọc StandardErrorPath của một job từ plist đầu tiên tìm thấy trong các thư mục (thứ tự như timLogJob). */
function stderrCua(job, dirs) {
  for (const d of dirs) {
    const f = path.join(d, `${job}.plist`);
    if (!existsSync(f)) continue;
    const m = readFileSync(f, "utf8").match(/<key>StandardErrorPath<\/key>\s*<string>(.*?)<\/string>/s);
    return { tep: f, duong: m ? m[1].trim().replace("__ROOT__", GOC) : null };
  }
  return null;
}

console.log(`gốc checkout chính: ${GOC}`);
const ds = timLogJob(GOC, THU_MUC);
console.log(`timLogJob: ${ds.length} log job`);
for (const job of JOB) {
  const r = stderrCua(job, THU_MUC);
  if (!r) { hong(`không thấy plist ${job}.plist trong ${THU_MUC.join(", ")}`); continue; }
  if (!r.duong) { hong(`${r.tep} không có StandardErrorPath`); continue; }
  const co = ds.includes(r.duong);
  console.log(`${job} · ${r.duong} · ${co ? "có trong timLogJob" : "THIẾU trong timLogJob"}`);
  if (!co) hong(`${job}: ${r.duong} không có trong danh sách timLogJob`);
}

// Chiều đỏ tự kiểm: thư mục plist tạm chỉ chứa plist S08 → danh sách phải thiếu đường S10, và phép so phải nhận ra.
const tam = mkdtempSync(path.join(tmpdir(), "e6-"));
try {
  const s08 = stderrCua(JOB[0], THU_MUC);
  const s10 = stderrCua(JOB[1], THU_MUC);
  if (s08 && s10?.duong) {
    copyFileSync(s08.tep, path.join(tam, `${JOB[0]}.plist`));
    const dsDo = timLogJob(GOC, [tam]);
    if (dsDo.includes(s10.duong)) hong("đối chứng: thư mục chỉ có plist S08 mà danh sách vẫn có đường S10 — phép so không đọc danh sách thật");
    else console.log(`đối chứng: thư mục chỉ có plist S08 → thiếu ${s10.duong} (đúng)`);
  } else hong("đối chứng không dựng được (thiếu plist S08 hay S10)");
} finally {
  rmSync(tam, { recursive: true, force: true });
}

console.log(loi ? `E6 ĐỎ: ${loi} lệch` : "E6 xanh");
process.exit(loi ? 1 : 0);
