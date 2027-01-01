// dong-kiem.mjs — tập dòng kiểm của hai phép chọn-nạp ở BẢN ĐÃ KÝ, rút từ chính tệp phép ở commit đã chấm (đối số thứ hai của mỗi lời gọi
// ok(...)). Bản sửa ở HT99 phải in đủ các dòng ấy; bớt một dòng là đỏ. Báo cáo đã ký chỉ ghi «CHON-NAP OK», không liệt từng dòng.
import { execFileSync } from "node:child_process";

/** Lấy các nhãn dòng đạt trong mã phép: cả "chuỗi" lẫn `mẫu`; phần ${…} thành dấu *. */
export function nhanDaKy(root, commit, tep) {
  const ma = execFileSync("git", ["-C", root, "show", `${commit}:${tep}`], { encoding: "utf8", maxBuffer: 1 << 26 });
  const nhan = [];
  for (const doan of ma.split(/(?<![\w.])ok\(/).slice(1)) {
    const s = doSo2(doan); if (s && s[0] !== '""') nhan.push(s[0].slice(1, -1).replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, "*"));
  }
  return [...new Set(nhan)];
}
// đối số thứ hai của lời gọi, đếm ngoặc và nháy
function doSo2(s) {
  let sau = 0, nhay = null, dau = 0; const ra = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (nhay) { if (c === "\\") i++; else if (c === nhay) nhay = null; else if (nhay === "`" && c === "$" && s[i + 1] === "{") { let d = 1; i += 2; while (d && i < s.length) { if (s[i] === "{") d++; else if (s[i] === "}") d--; i++; } i--; } continue; }
    if (c === "/" && /[(,=!&|?:\s]/.test(s[i - 1] ?? "(") && s[i + 1] !== "/" && s[i + 1] !== " ") { i++; while (i < s.length && s[i] !== "/") { if (s[i] === "\\") i++; i++; } continue; }
    if (c === '"' || c === "'" || c === "`") { nhay = c; continue; }
    if ("([{".includes(c)) sau++;
    else if (")]}".includes(c)) { if (sau === 0) { ra.push(s.slice(dau, i).trim()); break; } sau--; }
    else if (c === "," && sau === 0) { ra.push(s.slice(dau, i).trim()); dau = i + 1; }
  }
  const x = ra[1]; return x && /^["`]/.test(x) ? [x] : null;
}
/** Nhãn đã ký nào có ít dòng khớp trong `daIn` hơn mức cần (mặc định 1). */
export function nhanThieu(nhan, daIn, can = () => 1) {
  return nhan.filter((n) => { const re = new RegExp(`^${n.split("*").map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`, "s"); return daIn.filter((d) => re.test(d)).length < can(n); });
}
