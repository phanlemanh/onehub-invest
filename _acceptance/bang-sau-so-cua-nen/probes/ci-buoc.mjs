#!/usr/bin/env node
// ci-buoc.mjs — AC-8: bước CI chỉ đo.
// 1) job scripts của .github/workflows/ci-test.yml có đúng một bước gọi «sau-so.mjs --ci», đứng sau bước cài phụ thuộc có «cd app && npm ci»;
//    chạy nguyên văn run của bước ấy với GITHUB_STEP_SUMMARY tạm: thoát 0, tóm tắt có sáu dòng số → «ĐẠT bước chỉ đo».
// 2) worktree tạm ở HEAD cấy một nhập mã trái luật, chạy cùng bước trong worktree ấy: vẫn thoát 0, số 4 trong tóm tắt tăng
//    → «ĐẠT không đỏ khi số xấu».
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const yaml = createRequire(path.join(GOC, "app/package.json"))("js-yaml");
const job = yaml.load(readFileSync(path.join(GOC, ".github/workflows/ci-test.yml"), "utf8")).jobs.scripts;
const buoc = job.steps.map((s, i) => ({ ...s, i }));
const do_ = buoc.filter((s) => /sau-so\.mjs\s+--ci\b/.test(s.run ?? ""));
const cai = buoc.find((s) => /cd app && npm ci/.test(s.run ?? ""));
class Lech extends Error {}
// ném, không process.exit: thoát giữa try thì finally không chạy và worktree tạm còn đăng ký trong kho chung
const hong = (m) => { throw new Lech(m); };
try {
if (do_.length !== 1) hong(`job scripts có ${do_.length} bước gọi sau-so.mjs --ci, cần đúng 1`);
if (!cai) hong("job scripts không có bước cài phụ thuộc «cd app && npm ci»");
if (do_[0].i < cai.i) hong(`bước «${do_[0].name}» đứng trước bước cài phụ thuộc`);
if (do_[0]["continue-on-error"] !== undefined || do_[0].if !== undefined) hong(`bước «${do_[0].name}» mang continue-on-error hay if:`);

} catch (e) {
  if (!(e instanceof Lech)) throw e;
  console.log(`LỆCH ${e.message}`);
  process.exit(1);
}

const tam = mkdtempSync(path.join(tmpdir(), "bt1-ci-"));
const wt = path.join(tam, "wt");
const dongSo = (f) => readFileSync(f, "utf8").split("\n").filter((d) => /^\| [1-6] \|/.test(d));
const so4 = (f) => Number(dongSo(f)[3].split(" | ")[3]);
function chayBuoc(cwd, tomTat) {
  writeFileSync(tomTat, "");
  return spawnSync("bash", ["-e", "-c", do_[0].run], { cwd, encoding: "utf8", env: { ...process.env, CI: "true", GITHUB_STEP_SUMMARY: tomTat } });
}
try {
  const t1 = path.join(tam, "tom-tat-1.md");
  const r1 = chayBuoc(GOC, t1);
  if (r1.status !== 0) hong(`bước thoát ${r1.status}: ${r1.stderr.slice(-300)}`);
  if (dongSo(t1).length !== 6) hong(`tóm tắt có ${dongSo(t1).length} dòng số, cần 6`);
  console.log(`ĐẠT bước chỉ đo: «${do_[0].name}» sau «${cai.name}», thoát 0, tóm tắt sáu dòng (số 4 = ${so4(t1)})`);

  execFileSync("git", ["worktree", "add", "--detach", wt, "HEAD"], { cwd: GOC, stdio: "ignore" });
  appendFileSync(path.join(wt, "pipeline/transform-media.mjs"), '\nimport "../app/src/lib/db.ts";\n');
  const t2 = path.join(tam, "tom-tat-2.md");
  const r2 = chayBuoc(wt, t2);
  if (r2.status !== 0) hong(`bước trên bản cấy vi phạm thoát ${r2.status} — chỉ đo phải thoát 0`);
  if (!(so4(t2) > so4(t1))) hong(`số 4 trong tóm tắt không tăng khi cấy vi phạm (${so4(t1)} → ${so4(t2)})`);
  console.log(`ĐẠT không đỏ khi số xấu: cấy một nhập mã trái luật, bước vẫn thoát 0, số 4 trong tóm tắt ${so4(t1)} → ${so4(t2)}`);
} catch (e) {
  if (!(e instanceof Lech)) throw e;
  console.log(`LỆCH ${e.message}`);
  process.exitCode = 1;
} finally {
  spawnSync("git", ["worktree", "remove", "--force", wt], { cwd: GOC });
  rmSync(tam, { recursive: true, force: true });
}
