// dot-bien.mjs — DA75: nạp một bản phá của mô-đun trong pipeline/lib để chứng thước biết đỏ. Bản phá nằm ở thư mục tạm, import
// tương đối đổi thành đường tuyệt đối, nên cây làm việc không đổi. Chuỗi thay phải khớp đúng một chỗ.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const LIB = new URL("../../lib/", import.meta.url);

/**
 * @param {string} tep tên tệp trong pipeline/lib @param {[string, string][]} thay
 * @param {Record<string, [string, string][]>} [kem] mô-đun khác trong pipeline/lib cũng phá: bản phá trỏ nhau, mô-đun còn lại là bản thật
 * @returns {Promise<object>} mô-đun đã phá
 */
export async function napDotBien(tep, thay, kem = {}) {
  const pha = { ...kem, [tep]: thay };
  const dir = mkdtempSync(join(tmpdir(), "da75-dot-bien-"));
  try {
    for (const [t, ds] of Object.entries(pha)) {
      let s = readFileSync(new URL(t, LIB), "utf8");
      for (const [a, b] of ds) {
        if (s.split(a).length !== 2) throw new Error(`khuôn đột biến không khớp đúng một chỗ ở ${t}: ${a.slice(0, 60)}`);
        s = s.replace(a, () => b);
      }
      s = s.replace(/from "(\.\.?\/[^"]+)"/g, (goc, q) => (q.startsWith("./") && q.slice(2) in pha ? goc : `from "${new URL(q, new URL(t, LIB)).href}"`));
      writeFileSync(join(dir, t), s);
    }
    return await import(pathToFileURL(join(dir, tep)).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
