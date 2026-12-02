// dot-bien.mjs — DA75: nạp một bản phá của mô-đun trong pipeline/lib để chứng thước biết đỏ. Bản phá nằm ở thư mục tạm, import
// tương đối đổi thành đường tuyệt đối, nên cây làm việc không đổi. Chuỗi thay phải khớp đúng một chỗ.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const LIB = new URL("../../lib/", import.meta.url);

/** @param {string} tep tên tệp trong pipeline/lib @param {[string, string][]} thay @returns {Promise<object>} mô-đun đã phá */
export async function napDotBien(tep, thay) {
  let s = readFileSync(new URL(tep, LIB), "utf8");
  for (const [a, b] of thay) {
    if (s.split(a).length !== 2) throw new Error(`khuôn đột biến không khớp đúng một chỗ ở ${tep}: ${a.slice(0, 60)}`);
    s = s.replace(a, () => b);
  }
  s = s.replace(/from "(\.\.?\/[^"]+)"/g, (_, p) => `from "${new URL(p, new URL(tep, LIB)).href}"`);
  const dir = mkdtempSync(join(tmpdir(), "da75-dot-bien-"));
  try {
    const f = join(dir, tep);
    writeFileSync(f, s);
    return await import(pathToFileURL(f).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
