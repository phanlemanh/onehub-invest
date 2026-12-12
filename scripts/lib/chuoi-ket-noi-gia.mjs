// Luật bắt chuỗi kết nối DB có tài khoản viết thẳng (HT50 + HT57, hồ sơ chuoi-ket-noi-gia-khong-bi-git-secrets-bat).
// Bộ quét khoá của M5 chặn đẩy khi gặp `postgres://<tài khoản>@<máy>`; luật này học từ 13 dòng nó báo để CI đỏ trước khi
// dòng loại ấy quay lại. Nguyên văn (Notes của hợp đồng): `postgres://` hay `postgresql://` + tài khoản viết thẳng + `@` + máy
// viết thẳng khác `localhost`. Bỏ qua khi tài khoản có biến đơn `${TÊN}` (vẫn bắt `${a.b.c}`), hoặc cổng bắt đầu bằng biến.
// Bắt cả dòng chỉ có tên tài khoản. Lời báo chỉ có tệp và số dòng, không có giá trị.
// Phạm vi miễn duy nhất (Mạnh 11/12 «Miễn vật máy ghi + probe», sổ d-20261211T043006Z-11): vật máy ghi của mọi hồ sơ và ba probe
// của hồ sơ đã ký nêu đích danh; thêm một tờ áp của hồ sơ đã ký (Mạnh 11/12 12:40Z, `TO_AP_MIEN`). Probe và tệp khác về sau vẫn bị
// bắt. Thêm tệp vào đây cần lời riêng của Mạnh.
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

/** Vật máy ghi của một hồ sơ: sổ chạy, báo cáo bằng chứng, sổ quyết định, thẻ, trang bằng chứng, thư mục bằng chứng. */
export const VAT_MAY_GHI =
  /^_acceptance\/[^/]+\/(?:run-log\.jsonl|evidence-report\.md|decisions\.jsonl|card\.html|evidence-page\.html|evidence\/.+)$/;

/** Ba probe của hồ sơ đã ký, giữ nguyên bản đã ký. */
export const PROBE_MIEN = Object.freeze([
  "_acceptance/ci-main-do-sau-pb16-pb18/probes/hai-chieu.mjs",
  "_acceptance/lich-nguon-kho/probes/bo-nap-nhan.mjs",
  "_acceptance/sync-cloud-che-ten-nguon-moi-cot/probes/kiem-kho.mjs",
]);

/**
 * Tờ áp của hồ sơ đã ký, giữ nguyên bản đã ký (Mạnh 2026-12-11T12:40:28Z, sổ HT50 dòng revisit gate1 cùng ngày): hook M5 bắt dòng
 * giá trị kỳ vọng (tên bảng khoá API, dấu bằng, rồi tên chủ bảng) bằng mẫu «tên khoá gán giá trị», không phải chuỗi kết nối. Đúng một tệp, không mở rộng.
 */
export const TO_AP_MIEN = Object.freeze([
  "_acceptance/khach-api-bon-bang-va-quyen/ap-cloud.md",
]);

/** Tệp (đường từ gốc kho, dấu /) nằm trong phạm vi miễn. */
export const duocMien = (tep) => VAT_MAY_GHI.test(tep) || PROBE_MIEN.includes(tep) || TO_AP_MIEN.includes(tep);

/** Không miễn gì: dùng khi đối chứng trên cây gốc hay soát luật bắt. */
export const khongMien = () => false;

const sapXep = (a, b) => (a.tep < b.tep ? -1 : a.tep > b.tep ? 1 : a.dong - b.dong);

/**
 * Quét cây git: cây làm việc (chỉ tệp git theo dõi) khi vắng `rev`, hoặc cây của `rev`. Tệp trong phạm vi miễn bị bỏ qua
 * (`mien: khongMien` để quét cả chúng).
 * @returns {{ tep: string, dong: number }[]}
 */
export function quetCay({ root, rev, bat = batDong, mien = duocMien }) {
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
    if (m && !mien(m[1]) && bat(m[3])) ra.push({ tep: m[1], dong: Number(m[2]) });
  }
  return ra.sort(sapXep);
}

/** Quét một thư mục thường (không cần git), đệ quy. */
export function quetThuMuc(dir, { bat = batDong, mien = duocMien } = {}) {
  const ra = [];
  const di = (d) => {
    for (const ten of readdirSync(d)) {
      const p = path.join(d, ten);
      if (statSync(p).isDirectory()) { di(p); continue; }
      const tep = path.relative(dir, p).split(path.sep).join("/");
      if (mien(tep)) continue;
      readFileSync(p, "utf8").split("\n").forEach((t, i) => {
        if (bat(t)) ra.push({ tep, dong: i + 1 });
      });
    }
  };
  di(dir);
  return ra.sort(sapXep);
}

/** Lời báo: mỗi dòng bị bắt một `tệp:dòng`, không giá trị. */
export const baoCao = (hits) => hits.map((h) => `${h.tep}:${h.dong}`);
