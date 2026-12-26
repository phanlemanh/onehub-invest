// HT98 E8: xem tai-lieu.sh. Có chiều đỏ: bỏ từng mục, từng câu hay đổi một số thì phép kiểm phải gọi đúng tên chỗ ấy.
import { readFileSync } from "node:fs";
const doc = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const MUC = ["## 1. Lệnh áp", "## 2. Số chạy thử", "## 3. Sao lưu trước", "## 4. Cách lùi", "## 5. Lệnh kiểm sau"];
const CAU = ["**Gộp là áp.**", "chỉ gộp SAU khi buổi áp GT17 bật đổi giá cùng căn", "**Mức dừng:** thoát 1", "sau-gop.mjs chup --out", "sau-gop.mjs so --truoc", "--nhat-ky $HOME/dev/onehub-invest/pipeline/logs/s03-nap-15phut.log,$HOME/dev/onehub-invest/pipeline/logs/zalo-import.log --ma ~/dev/onehub-invest/pipeline/lib/dvhc.mjs", "Thoát 2 là chưa đo được", "git revert -m 1"];
// Số ở mục 2 đọc từ đầu ra gốc: [tên, khuôn trên đầu ra gốc, cách viết trong ap.md]
const SO = [
  ["số lần gọi thật", /ĐẠT E1 (\d+) lần gọi, bằng lượt chỉ chạy hàm cũ \d+, lệch 0/, (m) => `${m[1]} lần gọi`],
  ["số cặp chữ bài", /ĐẠT E2 \[3\] .* = (\d+) cặp, ra xã (\d+), lệch 0/, (m) => `${m[1]} cặp, ${m[2]} cặp ra xã`],
  ["số tin so", /ĐẠT E4 so cũ và mới: (\d+) tin, khác 0; (\d+) bài có phát biểu, khác 0/, (m) => `${m[1]} tin và ${m[2]} bài`],
  ["giây cả lượt", /ĐẠT E5 hàm mới ([\d.]+) và ([\d.]+) s; cả lượt ([\d.]+) s còn ([\d.]+) s, bớt ([\d.]+) s/, (m) => `${m[3]} giây còn ${m[4]} giây, bớt ${m[5]} giây`.replaceAll(".", ",")],
];
const goc = doc("discovery/chay-thu-2512.txt");
const coSo = (t, x) => t.split(x).slice(0, -1).some((truoc) => !/[\d.,]$/.test(truoc)); // có chữ số đứng liền trước là số khác
export function kiem(t) {
  const loi = [];
  for (const m of MUC) if (!t.includes(`\n${m}\n`)) loi.push(`thiếu mục «${m}»`);
  for (const c of CAU) if (!t.includes(c)) loi.push(`thiếu câu «${c}»`);
  const hai = t.split("## 2. Số chạy thử")[1]?.split("\n## ")[0] ?? "";
  for (const [ten, k, viet] of SO) { const m = k.exec(goc); if (!m) loi.push(`đầu ra gốc không có dòng đạt của ${ten}`); else if (!coSo(hai, viet(m))) loi.push(`mục 2 lệch ${ten}: phải có «${viet(m)}»`); }
  return loi;
}
const t = doc("ap.md"), loi = kiem(t); let cay = 0;
// Mỗi bản cấy phải làm đúng câu lỗi của chỗ ấy hiện ra; đỏ vì chỗ khác không tính.
const thu = (ten, ban, cauLoi) => { cay++; if (ban === t || kiem(t).some((l) => l.includes(cauLoi)) || !kiem(ban).some((l) => l.includes(cauLoi))) loi.push(`chiều đỏ lọt: ${ten} mà phép kiểm không gọi tên chỗ ấy`); };
for (const m of MUC) thu(`bỏ mục «${m}»`, t.replaceAll(m, ""), `thiếu mục «${m}»`);
for (const c of CAU) thu(`bỏ câu «${c}»`, t.replaceAll(c, ""), `thiếu câu «${c}»`);
for (const [ten, k, viet] of SO) { const m = k.exec(goc); if (!m) continue; const x = viet(m); thu(`bỏ số của ${ten}`, t.replaceAll(x, ""), `mục 2 lệch ${ten}:`); thu(`đổi số của ${ten}`, t.replaceAll(x, x.replace(/\d/, (d) => String((+d + 1) % 10))), `mục 2 lệch ${ten}:`); thu(`thêm chữ số trước số của ${ten}`, t.replaceAll(x, `1${x}`), `mục 2 lệch ${ten}:`); }
for (const l of loi) console.log(`ĐỎ ${l}`);
console.log(loi.length ? `ĐỎ: ${loi.length} chỗ` : `ĐẠT: đủ ${MUC.length} mục, ${CAU.length} câu, ${SO.length} số khớp đầu ra gốc; ${cay} bản cấy lỗi đều bị bắt`);
process.exitCode = loi.length ? 1 : 0;
