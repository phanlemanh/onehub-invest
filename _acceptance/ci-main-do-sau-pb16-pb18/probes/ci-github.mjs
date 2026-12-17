#!/usr/bin/env node
// E1 (AC-1) của hồ sơ ci-main-do-sau-pb16-pb18 — chứng năm job ci-test bằng lượt GitHub Actions của nhánh sửa (GS phán 06/12).
// Vì sao không dùng ci-test-local: container node:24 có mawk 1.3.4 bản 20200120 không hiểu khoảng {n} trong TS_RE của job nạp
// (có từ #696), nên 43 ca job scripts đỏ chỉ ở bản soi gương; runner GitHub và máy thu không vướng (Known limits trong contract).
//
// Hai chiều, chỉ đọc (gh + git, không DB, không ghi tệp):
//   xanh — lượt ci-test.yml mới nhất ĐÃ XONG trên nhánh mà cây mã (trừ _acceptance/ và t1_skip_globs) trùng HEAD: năm job success.
//   đỏ   — lượt 47625724408 trên main 7180644e (trước sửa): app và scripts failure, ba job kia success.
// Thoát 0 khi cả hai đúng · 1 khi một ô sai · 2 khi chưa có lượt nào khớp cây HEAD đã xong (đang chạy, hoặc chưa đẩy).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const NHANH = "fix/ci-main-msa-0612";
const LUOT_DO = "47625724408";
const SHA_DO = "7180644e28da2d524bb8b61abb79c94da76e5e4f";
const JOB = ["app", "pipeline", "agent", "data-api", "scripts"];
const DO_KY_VONG = { app: "failure", pipeline: "success", agent: "success", "data-api": "success", scripts: "failure" };

const chay = (cmd, args) => execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const gh = (args) => JSON.parse(chay("gh", args));

// t1_skip_globs của _acceptance/config.yaml: các dòng `- "<glob>"` ngay dưới khoá, dừng ở khoá kế.
function t1Globs() {
  const dong = readFileSync("_acceptance/config.yaml", "utf8").split("\n");
  const i = dong.findIndex((l) => /^\s*t1_skip_globs:\s*$/.test(l));
  if (i < 0) throw new Error("ci-github: config.yaml không có t1_skip_globs");
  const ra = [];
  for (const l of dong.slice(i + 1)) {
    if (/^\s*(#.*)?$/.test(l)) continue;
    const m = l.match(/^\s+-\s+"([^"]+)"/);
    if (!m) break;
    ra.push(m[1]);
  }
  return ra;
}
const sangRe = (g) =>
  new RegExp("^" + g.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\//g, "\u0000").replace(/\*\*/g, "\u0001")
    .replace(/\*/g, "[^/]*").replace(/\u0000/g, "(?:.*/)?").replace(/\u0001/g, ".*") + "$");
const MIEN = [/^_acceptance\//, ...t1Globs().map(sangRe)];
const tepMa = (sha) =>
  chay("git", ["diff", "--name-only", sha, "HEAD"]).split("\n").filter(Boolean).filter((f) => !MIEN.some((re) => re.test(f)));
const coSha = (sha) => { try { chay("git", ["cat-file", "-e", `${sha}^{commit}`]); return true; } catch { return false; } };
const jobs = (id) => Object.fromEntries(gh(["run", "view", id, "--json", "jobs"]).jobs.map((j) => [j.name, j.conclusion]));

const sai = [];
const head = chay("git", ["rev-parse", "HEAD"]);

// Chiều xanh.
const luot = gh(["run", "list", "--workflow", "ci-test.yml", "--branch", NHANH, "--json", "databaseId,headSha,status,conclusion", "--limit", "30"]);
const khop = luot.find((r) => r.status === "completed" && coSha(r.headSha) && tepMa(r.headSha).length === 0);
if (!khop) {
  const dang = luot.filter((r) => r.status !== "completed").map((r) => `${r.databaseId}@${r.headSha.slice(0, 8)}`);
  console.log(`ci-github: chưa có lượt ci-test đã xong khớp cây HEAD ${head.slice(0, 8)}${dang.length ? ` (đang chạy: ${dang.join(", ")})` : ""}`);
  process.exit(2);
}
const jx = jobs(String(khop.databaseId));
console.log(`xanh: lượt ${khop.databaseId} @ ${khop.headSha} (cây mã trùng HEAD ${head}) · kết luận ${khop.conclusion}`);
for (const n of JOB) {
  console.log(`  ${n}: ${jx[n] ?? "vắng"}`);
  if (jx[n] !== "success") sai.push(`xanh-${n}`);
}
if (khop.conclusion !== "success") sai.push("xanh-tong");

// Chiều đỏ.
const doRun = gh(["run", "view", LUOT_DO, "--json", "headSha,conclusion"]);
const jd = jobs(LUOT_DO);
console.log(`đỏ: lượt ${LUOT_DO} @ ${doRun.headSha} · kết luận ${doRun.conclusion}`);
if (doRun.headSha !== SHA_DO) sai.push("do-sha");
for (const n of JOB) {
  console.log(`  ${n}: ${jd[n] ?? "vắng"} (kỳ vọng ${DO_KY_VONG[n]})`);
  if (jd[n] !== DO_KY_VONG[n]) sai.push(`do-${n}`);
}

if (sai.length) { console.log(`ci-github: ${sai.length} ô sai: ${sai.join(", ")}`); process.exit(1); }
console.log("ci-github: đủ hai chiều");
