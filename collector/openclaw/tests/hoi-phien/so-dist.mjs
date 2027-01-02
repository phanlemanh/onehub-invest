// so-dist.mjs (VHZ3-AC-6) — hai thư mục dist có cùng MÃ CHẠY không. Bỏ hai thứ chỉ phụ thuộc chỗ build: mã băm trong tên tệp và dòng «//#region <đường dẫn>».
// Dùng: node so-dist.mjs <dist a> <dist b>; thoát 0 là giống, 1 là khác (in tên tệp khác). Chỉ đọc.
import { readdirSync, readFileSync } from "node:fs";
const bo = (s) => s.replace(/-[\w-]{8}(?=\.mjs)/g, "");
const doc = (g) =>
  new Map(readdirSync(g, { recursive: true }).filter((f) => /\.m?js$/.test(f)).map((f) => [bo(f), bo(readFileSync(`${g}/${f}`, "utf8")).replace(/^\/\/#region .*$/gm, "")]));
const [a, b] = process.argv.slice(2, 4).map(doc);
const khac = [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k));
if (a.size < 10 || khac.length) {
  console.log(`${a.size} tệp, khác: ${khac.join(", ") || "quá ít tệp để so"}`);
  process.exit(1);
}
