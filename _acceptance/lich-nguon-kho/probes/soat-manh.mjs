// E7 (AC-7), tệp máy sinh có dòng rất dài: soát phần nhánh thêm theo MẢNH thay vì theo dòng (GS phán cách đo, Mạnh «Đồng ý» 03/12; chép từ hồ sơ thu-so-s06-trinh-duyet).
// Cắt bản base và bản HEAD cùng một cách, sau mỗi ranh giới thẻ, dấu nháy, dấu phẩy, xuống dòng. So hai tập mảnh CÓ ĐẾM:
// mảnh mới hay xuất hiện nhiều hơn thì soát cả mảnh. Tên vắt qua chỗ cắt: so cả chuỗi 2–4 mảnh liền nhau; chuỗi mới mà
// trúng nhiều hơn tổng các mảnh của nó là đỏ. Chỉ in mã nguồn, không in chữ trúng.
// Dùng: node soat-manh.mjs <lưới> <base> <tệp>   → 0 sạch · 1 trúng · khác = không soát được (bên gọi coi là đỏ)
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const [luoi, base, tep] = process.argv.slice(2);
const git = (...a) => execFileSync("git", a, { encoding: "utf8", maxBuffer: 1 << 28 });
const co = (ref) => git("ls-tree", "--name-only", ref, "--", tep).trim() !== "";
const doc = (ref) => (co(ref) ? git("show", `${ref}:${tep}`).replaceAll("\0", " ") : "");
const { soat, napTuDien } = await import(pathToFileURL(luoi).href);
const td = napTuDien(() => {});
const cat = (s) => s.split(/(?<=[<>"'`,\n])/);
const dem = (ds) => { const m = new Map(); for (const x of ds) m.set(x, (m.get(x) ?? 0) + 1); return m; };
const khoa = (x) => `${x.code}/lớp ${x.lop}`;
const A = cat(doc(base)), B = cat(doc("HEAD")), trung = new Set();
const hon = (a, b) => { const ma = dem(a); return [...dem(b)].filter(([x, n]) => n > (ma.get(x) ?? 0)).map(([x]) => x); };

const moi = hon(A, B);
for (const x of moi) for (const t of soat(x, td)) trung.add(khoa(t));
let chuoiMoi = 0;
for (let k = 2; k <= 4; k++) {
  const chuoi = (m) => m.slice(0, Math.max(0, m.length - k + 1)).map((_, i) => m.slice(i, i + k).join("\0"));
  for (const c of hon(chuoi(A), chuoi(B))) {
    chuoiMoi++;
    const m = c.split("\0"), le = dem(m.flatMap((x) => soat(x, td)).map(khoa));
    for (const [kh, n] of dem(soat(m.join(""), td).map(khoa))) if (n > (le.get(kh) ?? 0)) trung.add(kh);
  }
}
console.log(`${tep}: ${moi.length} mảnh mới, ${chuoiMoi} chuỗi mới${trung.size ? `; trúng ${[...trung].sort().join(", ")}` : ""}`);
process.exit(trung.size ? 1 : 0);
