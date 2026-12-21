// cay-tam.mjs — phần chung của các phép đo trên bản chép: chép cây ra thư mục tạm, biên dịch, chạy tệp test, đọc kết quả.
// Không sửa cây làm việc; không DB; không nạp trang nguồn (tệp test tự thay trình duyệt bằng bản giả).
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const repo = fileURLToPath(new URL("../../..", import.meta.url));
export const BO_THU = "collector/src/collectors/airbnb-listing.ts";
export const TEP_TEST = "s01-bat-gia-khoi-dat-phong.test.js";
export const SO_CA = 30;
/** Bộ thu danh sách S01 (cùng tên gốc với bộ thu chi tiết) và tệp hằng schemaVersion của lõi — chỉ để phá, không đổi. */
export const BO_THU_DS = BO_THU.replace(/-listing\.ts$/u, "-discovery.ts");
export const LOI_STORAGE = "collector/src/core/storage.ts";

/** Chép cây làm việc ra thư mục tạm. `thay` đưa nội dung khác cho một số tệp (đường dẫn tính từ gốc repo). */
export function banChep(thay = {}) {
  const t = mkdtempSync(join(tmpdir(), "s01-bat-gia-"));
  for (const p of ["collector/src", "collector/tsconfig.json", "collector/package.json"]) {
    cpSync(join(repo, p), join(t, p), { recursive: true });
  }
  for (const [p, noiDung] of Object.entries(thay)) writeFileSync(join(t, p), noiDung);
  symlinkSync(join(repo, "collector", "node_modules"), join(t, "collector", "node_modules"));
  return t;
}

export const don = (t) => rmSync(t, { recursive: true, force: true });

export const docGit = (ref, p) => execFileSync("git", ["-C", repo, "show", `${ref}:${p}`], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/** Chỉ biên dịch bản chép. Trả về { ok, out } — out là đầu ra của tsc (rỗng khi đạt). */
export function bienDich(t) {
  try {
    return { ok: true, out: execFileSync("npx", ["tsc", "-p", "tsconfig.json"], { cwd: join(t, "collector"), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 }) };
  } catch (e) {
    return { ok: false, out: `${e.stdout ?? ""}${e.stderr ?? ""}` };
  }
}

/** Biên dịch rồi chạy tệp test trong bản chép. Trả về { status, out, bienDich, do: [tên ca đỏ], xanh: [tên ca xanh] }.
 *  Bản không biên dịch được có status = mã của tsc và hai danh sách rỗng. Tên ca lấy từ dòng «✔ tên ca»/«✖ tên ca»
 *  của báo cáo spec (có hoặc không số thứ tự); phần in lại «✖ failing tests:» được lọc và khử trùng. */
export function bienDichVaChay(t, tepTest = TEP_TEST) {
  const c = join(t, "collector");
  const bd = bienDich(t);
  if (!bd.ok) return { status: 1, out: bd.out, bienDich: 1, do: [], xanh: [] };
  let out = bd.out.trim() !== "" ? `${bd.out}\n` : "";
  let status = 0;
  try {
    out += execFileSync("node", ["--test", "--test-timeout=60000", "--test-reporter=spec", `dist/test/${tepTest}`], { cwd: c, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 });
  } catch (e) {
    status = e.status ?? 1;
    out += `${e.stdout ?? ""}${e.stderr ?? ""}`;
  }
  return { status, out, bienDich: 0, do: tenCa(out, "✖"), xanh: tenCa(out, "✔") };
}

const tenCa = (out, dau) =>
  [...new Set(
    out
      .split("\n")
      .filter((l) => l.startsWith(`${dau} `) && !l.startsWith(`${dau} failing tests:`))
      .map((l) => l.replace(new RegExp(`^${dau} (?:\\d+ - )?`, "u"), "").replace(/ \(\d+(\.\d+)?ms\)$/u, "").trim()),
  )];
