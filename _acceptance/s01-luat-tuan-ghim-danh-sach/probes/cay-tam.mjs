// cay-tam.mjs — phần chung của hai phép đo trên bản chép: chép cây ra thư mục tạm, biên dịch, chạy tệp test, đọc kết quả.
// Không sửa cây làm việc; không DB; không nạp trang nguồn (tệp test tự thay trình duyệt bằng bản giả).
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const repo = fileURLToPath(new URL("../../..", import.meta.url));
export const TEP_TEST = "s01-ghim-danh-sach.test.js";
export const GIOI_HAN = "collector/src/collectors/airbnb-listing.ts";

/** Chép cây làm việc ra thư mục tạm. `thay` đưa nội dung khác cho một số tệp (đường dẫn tính từ gốc repo). */
export function banChep(thay = {}) {
  const t = mkdtempSync(join(tmpdir(), "s01-ghim-"));
  for (const p of ["collector/src", "collector/tsconfig.json", "collector/package.json", "pipeline/scripts/weekly-collect.sh"]) {
    cpSync(join(repo, p), join(t, p), { recursive: true });
  }
  for (const [p, noiDung] of Object.entries(thay)) writeFileSync(join(t, p), noiDung);
  symlinkSync(join(repo, "collector", "node_modules"), join(t, "collector", "node_modules"));
  return t;
}

export const docGit = (ref, p) => execFileSync("git", ["-C", repo, "show", `${ref}:${p}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/** Biên dịch rồi chạy tệp test trong bản chép. Trả về { status, out, bienDich: mã thoát của tsc, do: [tên ca đỏ], xanh: [tên ca xanh] }.
 *  Bản không biên dịch được có status = mã của tsc và hai danh sách rỗng. */
export function bienDichVaChay(t) {
  const c = join(t, "collector");
  let b = "";
  let bienDich = 0;
  try {
    b = execFileSync("npx", ["tsc", "-p", "tsconfig.json"], { cwd: c, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    bienDich = e.status ?? 1;
    return { status: bienDich, out: `${e.stdout ?? ""}${e.stderr ?? ""}`, bienDich, do: [], xanh: [] };
  }
  let out = "";
  let status = 0;
  try {
    out = execFileSync("node", ["--test", "--test-reporter=spec", `dist/test/${TEP_TEST}`], { cwd: c, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (e) {
    status = e.status ?? 1;
    out = `${e.stdout ?? ""}${e.stderr ?? ""}`;
  }
  if (b.trim() !== "") out = `${b}\n${out}`;
  return { status, out, bienDich, do: tenCa(out, "✖"), xanh: tenCa(out, "✔") };
}

const tenCa = (out, dau) =>
  out
    .split("\n")
    .filter((l) => l.startsWith(`${dau} `) && !l.startsWith(`${dau} failing tests:`))
    .map((l) => l.replace(new RegExp(`^${dau} \\d+ - `), "u").replace(/ \(\d+(\.\d+)?ms\)$/u, "").trim());
