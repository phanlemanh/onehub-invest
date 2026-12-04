// _cay.mjs — dựng bản chép cây app/ (src, tests, tsconfig, package.json; node_modules symlink) ở thư mục tạm của hệ thống, từ một
// commit (git archive) hoặc từ cây làm việc, rồi chạy một kịch bản .mts trong bản chép đó. Không ghi vào cây nguồn (CHUNG điểm 16).
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
export const NEN = "8061db36708223bc23c5f8a608ee00041827e0e2"; // commit nền của nhánh — cây trước hàng

/** Dựng bản chép; `sua(tep, noiDung)` tuỳ chọn để cấy đột biến. Trả { goc, don }. */
export function dungCay(sha, sua) {
  const goc = mkdtempSync(path.join(os.tmpdir(), "pb22-cay-"));
  const app = path.join(goc, "app");
  if (sha) {
    execFileSync("sh", ["-c", `git -C '${ROOT}' archive ${sha} app/src app/tests app/tsconfig.json app/package.json | tar -x -C '${goc}'`]);
  } else {
    for (const p of ["src", "tests", "tsconfig.json", "package.json"]) cpSync(path.join(ROOT, "app", p), path.join(app, p), { recursive: true });
  }
  symlinkSync(path.join(ROOT, "app", "node_modules"), path.join(app, "node_modules"));
  if (sua) sua(app);
  return { app, don: () => rmSync(goc, { recursive: true, force: true }) };
}

/** Chạy mã TS trong bản chép (cwd = app/ của bản chép); dòng «KQ <json>» là kết quả. */
export function chay(app, ma, env = {}) {
  const f = path.join(app, "_pb22_chay.mts");
  writeFileSync(f, ma);
  const r = spawnSync("npx", ["tsx", f], { cwd: app, encoding: "utf8", maxBuffer: 64 << 20, env: { ...process.env, ...env } });
  const dong = (r.stdout ?? "").split("\n").find((l) => l.startsWith("KQ "));
  if (!dong) throw new Error(`không chạy được trong bản chép: ${(r.stderr ?? "").split("\n").filter(Boolean).slice(-6).join(" | ")}`);
  return JSON.parse(dong.slice(3));
}

export const trangThaiCay = () => execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--untracked-files=all", "--", "app"], { encoding: "utf8" });
