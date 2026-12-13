#!/usr/bin/env node
// PB36 (data-api-doi-ten-vnre) E14 — AC-10 theo Hỏi-3 (ghi đè một lần, đồng bộ bằng commit ảnh chụp).
// Chạy khô tools/sync-public.sh hai lần trên một ref tạm (không fetch, không đẩy): lần một mồ côi, lần hai đúng một commit lên
// đầu; `git log -p` của ref sạch /onehub|ohk_/i sau khi cắt danh sách miễn của AC-3 (đọc từ data-api/test/ten-vnre.test.ts);
// lời commit không mang mã việc nội bộ. Chiều đỏ: lịch sử kiểu cũ (log -p của data-api trên monorepo) có chỗ khớp.
// Thêm: chế độ đẩy thật mà kho không tới được thì thoát ≠ 0, không đẩy gì.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const GOC = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const git = (...a) => execFileSync("git", a, { cwd: GOC, encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });
const TEN_CU = new RegExp(["one" + "hub", "oh" + "k_"].join("|"), "i");
const LOI_NOI_BO = /PB\d+|Gate|signoff|Mạnh/;
const NGUON_TEST = readFileSync(join(GOC, "data-api/test/ten-vnre.test.ts"), "utf8");
const KHOI_MIEN = /export const DANH_SACH_MIEN[^=]*=\s*\[([\s\S]*?)\n\];/.exec(NGUON_TEST)?.[1] ?? "";
const MIEN = [...KHOI_MIEN.matchAll(/chuoi: "([^"]+)"/g)].map((m) => m[1]);

export function demKhop(chu) {
  let n = 0;
  for (let dong of chu.split("\n")) {
    for (const m of MIEN) dong = dong.split(m).join(" ");
    if (TEN_CU.test(dong)) n += 1;
  }
  return n;
}

const loi = [];
if (MIEN.length === 0) loi.push("AC-10 không đọc được danh sách miễn của AC-3");
const ref = `refs/sync-public/probe-${process.pid}`;
const chay = (...co) =>
  spawnSync("bash", ["tools/sync-public.sh", ...co], { cwd: GOC, encoding: "utf8", env: { ...process.env, SYNC_PUBLIC_REF: ref }, timeout: 120_000 });
try {
  const r1 = chay("--chay-kho", "--lan-dau");
  const r2 = chay("--chay-kho");
  if (r1.status !== 0 || r2.status !== 0) loi.push(`AC-10 chạy khô thoát ${r1.status}/${r2.status}: ${r1.stderr}${r2.stderr}`);
  else {
    const ds = git("rev-list", ref).trim().split("\n");
    if (ds.length !== 2) loi.push(`AC-10 nhánh chạy khô có ${ds.length} commit, mong 2 (mồ côi + một commit lên đầu)`);
    const khop = demKhop(git("log", "-p", ref));
    if (khop !== 0) loi.push(`AC-10 log -p của nhánh công khai có ${khop} dòng mang tên cũ ngoài miễn`);
    const loiCommit = git("log", "--format=%B", ref);
    if (LOI_NOI_BO.test(loiCommit)) loi.push(`AC-10 lời commit mang mã việc nội bộ: ${loiCommit.trim()}`);
    if (git("ls-tree", "--name-only", ref).split("\n").includes("data-api")) loi.push("AC-10 cây công khai lồng thư mục data-api/");
  }
} finally {
  spawnSync("git", ["update-ref", "-d", ref], { cwd: GOC });
}

// Chiều đỏ: lịch sử kiểu cũ (subtree mang nguyên lịch sử monorepo của data-api/).
const cu = demKhop(git("log", "-p", "-n", "40", "HEAD", "--", "data-api"));
if (cu === 0) loi.push("AC-10 chiều đỏ hỏng: lịch sử cũ của data-api không có chỗ khớp nào");

// Kho không tới được ở chế độ đẩy thật → thoát ≠ 0, không đẩy.
const chet = spawnSync("bash", ["tools/sync-public.sh"], {
  cwd: GOC, encoding: "utf8", timeout: 60_000,
  env: { ...process.env, SYNC_PUBLIC_DATA_API_URL: "https://127.0.0.1:1/khong-co.git", GIT_TERMINAL_PROMPT: "0" },
});
if (chet.status === 0) loi.push("AC-10 kho không tới được mà sync-public vẫn thoát 0");

if (loi.length) {
  console.error(loi.join("\n"));
  process.exit(1);
}
console.log(`AC-10 nhánh công khai chạy khô: 2 commit (mồ côi + một lên đầu), 0 dòng tên cũ ngoài miễn (${MIEN.join(", ")}), lời commit sạch`);
console.log(`AC-10 chiều đỏ: lịch sử kiểu cũ có ${cu} dòng khớp trong 40 commit gần nhất chạm data-api/`);
console.log(`AC-10 kho không tới được: sync-public thoát ${chet.status}, không đẩy`);
