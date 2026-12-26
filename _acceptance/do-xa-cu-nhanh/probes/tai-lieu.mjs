// HT98 E8: xem tai-lieu.sh. Có chiều đỏ: bỏ từng mục, từng câu hay đổi một số thì phép kiểm phải gọi đúng tên chỗ ấy.
import { readFileSync } from "node:fs";
const doc = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const MUC = ["## 1. Lệnh áp", "## 2. Số chạy thử", "## 3. Sao lưu trước", "## 4. Cách lùi", "## 5. Lệnh kiểm sau"];
const CAU = ["**Gộp là áp.**", "chỉ gộp SAU khi buổi áp GT17", "**Mức dừng:** thoát 1", "sau-gop.mjs chup --out", "sau-gop.mjs so --truoc", "--nhat-ky ~/dev/onehub-invest/pipeline/logs/s03-nap-15phut.log", "Thoát 2 là chưa đo được", "git revert -m 1"];
// Số ở mục 2 đọc từ đầu ra gốc: [tên, khuôn trên đầu ra gốc, cách viết trong ap.md]
const SO = [
  ["số lần gọi thật", /ĐẠT E1 (\d+) lần gọi, bằng lượt chỉ chạy hàm cũ \d+, lệch 0/, (m) => `${m[1]} lần gọi`],
  ["số cặp chữ bài", /ĐẠT E2 \[3\] .* = (\d+) cặp, ra xã (\d+), lệch 0/, (m) => `${m[1]} cặp, ${m[2]} cặp ra xã`],
  ["số tin so", /ĐẠT E4 so cũ và mới: (\d+) tin, khác 0; (\d+) bài có phát biểu, khác 0/, (m) => `${m[1]} tin và ${m[2]} bài`],
  ["giây cả lượt", /ĐẠT E5 hàm mới ([\d.]+) và ([\d.]+) s; cả lượt ([\d.]+) s còn ([\d.]+) s, bớt ([\d.]+) s/, (m) => `${m[3]} giây còn ${m[4]} giây, bớt ${m[5]} giây`.replaceAll(".", ",")],
];
const goc = doc("discovery/chay-thu-2512.txt");
export function kiem(t) {
  const loi = [];
  for (const m of MUC) if (!t.includes(`\n${m}\n`)) loi.push(`thiếu mục «${m}»`);
  for (const c of CAU) if (!t.includes(c)) loi.push(`thiếu câu «${c}»`);
  const hai = t.split("## 2. Số chạy thử")[1]?.split("\n## ")[0] ?? "";
  for (const [ten, k, viet] of SO) { const m = k.exec(goc); if (!m) loi.push(`đầu ra gốc không có dòng đạt của ${ten}`); else if (!hai.includes(viet(m))) loi.push(`mục 2 lệch ${ten}: phải có «${viet(m)}»`); }
  return loi;
}
const t = doc("ap.md"), loi = kiem(t); let cay = 0, lot = 0;
for (const x of [...MUC, ...CAU, ...SO.map(([, k, viet]) => { const m = k.exec(goc); return m ? viet(m) : "\0"; })]) { cay++; if (kiem(t.replaceAll(x, "")).length <= loi.length) { lot++; loi.push(`chiều đỏ lọt: bỏ «${x}» mà phép kiểm không thấy`); } }
for (const l of loi) console.log(`ĐỎ ${l}`);
console.log(loi.length ? `ĐỎ: ${loi.length} chỗ` : `ĐẠT: đủ ${MUC.length} mục, ${CAU.length} câu, ${SO.length} số khớp đầu ra gốc; ${cay} bản cấy lỗi đều bị bắt`);
process.exitCode = loi.length ? 1 : 0;
