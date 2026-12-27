// dot-bien.ts — HT87: chép agent/ ra thư mục tạm, sửa một chuỗi trong mã, chạy cùng phép đo để thấy nó đỏ. Các khối khác (pipeline, app, db)
// là liên kết về kho; tệp pipeline/lib bị sửa thì là bản chép. Đường tệp tính từ gốc kho.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const GOC = join(import.meta.dirname, "../../..");

export async function voiDotBien<T>(sua: { tep: string; cu: string; moi: string }[], fn: (agentDir: string) => Promise<T>): Promise<T> {
  const d = mkdtempSync(join(tmpdir(), "ht87-dot-bien-"));
  try {
    mkdirSync(join(d, "agent"));
    for (const x of ["src", "scripts", "config", "tests", "package.json", "tsconfig.json"]) cpSync(join(GOC, "agent", x), join(d, "agent", x), { recursive: true });
    symlinkSync(join(GOC, "agent/node_modules"), join(d, "agent/node_modules"));
    for (const x of ["app", "db", "scripts"]) symlinkSync(join(GOC, x), join(d, x));
    mkdirSync(join(d, "pipeline/lib"), { recursive: true });
    for (const x of readdirSync(join(GOC, "pipeline"))) if (x !== "lib") symlinkSync(join(GOC, "pipeline", x), join(d, "pipeline", x));
    const suaLib = new Set(sua.map((s) => s.tep));
    for (const x of readdirSync(join(GOC, "pipeline/lib"))) {
      if (suaLib.has(`pipeline/lib/${x}`)) cpSync(join(GOC, "pipeline/lib", x), join(d, "pipeline/lib", x));
      else symlinkSync(join(GOC, "pipeline/lib", x), join(d, "pipeline/lib", x));
    }
    for (const { tep, cu, moi } of sua) {
      const goc = readFileSync(join(d, tep), "utf8");
      assert.ok(goc.includes(cu), `đột biến không trúng ${tep}: ${cu}`);
      writeFileSync(join(d, tep), goc.replace(cu, moi));
    }
    return await fn(join(d, "agent"));
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
