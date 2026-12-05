// Luật bắt chuỗi kết nối DB có tài khoản viết thẳng (HT50 + HT57, hồ sơ chuoi-ket-noi-gia-khong-bi-git-secrets-bat).
// Bộ quét khoá của M5 chặn đẩy khi gặp `postgres://<tài khoản>@<máy>`; luật này học từ 13 dòng nó báo để CI đỏ trước khi
// dòng loại ấy quay lại. Nguyên văn (Notes của hợp đồng): `postgres://` hay `postgresql://` + tài khoản viết thẳng + `@` + máy
// viết thẳng khác `localhost`. Bỏ qua khi tài khoản có biến đơn `${TÊN}` (vẫn bắt `${a.b.c}`), hoặc cổng bắt đầu bằng biến.
// Bắt cả dòng chỉ có tên tài khoản. Không có danh sách tệp được bỏ qua. Lời báo chỉ có tệp và số dòng, không có giá trị.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const MAU = /postgres(?:ql)?:\/\/([^\s"'`@/]*)@([^\s"'`/:?]+)(:[^\s"'`/?]*)?/g;
const BIEN_DON = /^\$\{[A-Za-z_][A-Za-z0-9_]*\}$/;

/** Phần tài khoản có biến đơn `${TÊN}` ở tên hay ở mật khẩu thì không phải giá trị viết thẳng. */
function taiKhoanLaBien(tk) {
  const i = tk.indexOf(":");
  const ten = i < 0 ? tk : tk.slice(0, i);
  const mk = i < 0 ? "" : tk.slice(i + 1);
  return BIEN_DON.test(ten) || BIEN_DON.test(mk);
}

/** Dòng có chuỗi bị luật bắt. */
export function batDong(text) {
  for (const m of text.matchAll(MAU)) {
    const [, tk, may, cong] = m;
    if (!tk || taiKhoanLaBien(tk)) continue;
    if (may === "localhost" || may.startsWith("$")) continue;
    if (cong && cong.startsWith(":$")) continue;
    return true;
  }
  return false;
}

const sapXep = (a, b) => (a.tep < b.tep ? -1 : a.tep > b.tep ? 1 : a.dong - b.dong);

/**
 * Quét cây git: cây làm việc (chỉ tệp git theo dõi) khi vắng `rev`, hoặc cây của `rev`.
 * @returns {{ tep: string, dong: number }[]}
 */
export function quetCay({ root, rev, bat = batDong }) {
  let out;
  try {
    out = execFileSync("git", ["-C", root, "grep", "-n", "-I", "--full-name", "-E", "postgres(ql)?://", ...(rev ? [rev] : []), "--", "."],
      { encoding: "utf8", maxBuffer: 1 << 28 });
  } catch (e) {
    if (e.status === 1) return []; // git grep: không dòng nào khớp
    throw e;
  }
  const tienTo = rev ? `${rev}:` : "";
  const ra = [];
  for (const dong of out.split("\n")) {
    if (!dong.startsWith(tienTo)) continue;
    const m = dong.slice(tienTo.length).match(/^(.*?):(\d+):(.*)$/);
    if (m && bat(m[3])) ra.push({ tep: m[1], dong: Number(m[2]) });
  }
  return ra.sort(sapXep);
}

/** Quét một thư mục thường (không cần git), đệ quy. */
export function quetThuMuc(dir, { bat = batDong } = {}) {
  const ra = [];
  const di = (d) => {
    for (const ten of readdirSync(d)) {
      const p = path.join(d, ten);
      if (statSync(p).isDirectory()) { di(p); continue; }
      readFileSync(p, "utf8").split("\n").forEach((t, i) => {
        if (bat(t)) ra.push({ tep: path.relative(dir, p).split(path.sep).join("/"), dong: i + 1 });
      });
    }
  };
  di(dir);
  return ra.sort(sapXep);
}

/** Lời báo: mỗi dòng bị bắt một `tệp:dòng`, không giá trị. */
export const baoCao = (hits) => hits.map((h) => `${h.tep}:${h.dong}`);
