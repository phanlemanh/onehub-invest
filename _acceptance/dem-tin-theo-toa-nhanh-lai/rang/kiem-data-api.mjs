#!/usr/bin/env node
// kiem-data-api.mjs <nhật ký> <sổ thời lượng> <số tệp test> — HT108 E5: đọc đầu ra trọn bộ data-api. Chiều đỏ chạy cùng lượt trên bản sao đầu ra.
import { readFileSync } from "node:fs";

export function xet(ra, soTepChay, soTep) {
  const so = (t) => Number([...ra.matchAll(new RegExp(`^ℹ ${t} (\\d+)`, "gm"))].at(-1)?.[1] ?? -1), loi = [];
  if (so("pass") < 1 || so("fail") !== 0 || so("cancelled") !== 0) loi.push(`HT108-AC-5 đạt ${so("pass")}, hỏng ${so("fail")}, bị huỷ ${so("cancelled")}`);
  // Chỉ năm ca đo dữ liệu thật của PB42 tự khai bỏ qua khi thiếu biến môi trường; bỏ qua ca nào khác là đỏ.
  const bo = [...ra.matchAll(/^\s*﹣ (.+)$/gm)].map((m) => m[1]), la = bo.filter((x) => !x.startsWith("PB42-chieu-that/"));
  if (la.length || so("skipped") !== bo.length) loi.push(`HT108-AC-5 bỏ qua ${so("skipped")} ca, ngoài khai: ${la.join("; ") || "không đọc được tên"}`);
  if (soTepChay !== soTep) loi.push(`HT108-AC-5 chạy ${soTepChay} tệp, thư mục có ${soTep}`);
  if (!/^✔ DN4-AC-9\//m.test(ra)) loi.push("HT108-AC-5 thiếu ca DN4-AC-9");
  return loi;
}
const [nk, tl, n] = process.argv.slice(2);
const ra = readFileSync(nk, "utf8"), soTepChay = readFileSync(tl, "utf8").split("\n").filter(Boolean).length, soTep = Number(n);
const loi = xet(ra, soTepChay, soTep);
const mau = "✔ DN4-AC-9/so-tin (1ms)\nℹ pass 2\nℹ fail 0\nℹ cancelled 0\n﹣ PB42-chieu-that/tong (0.1ms)\nℹ skipped 1\n";
const pha = [xet(mau, 1, 1), xet(mau.replace("DN4-AC-9", "khác"), 1, 1), xet(mau, 1, 2), xet(mau.replace("fail 0", "fail 1"), 1, 1), xet("", 0, 0), xet(mau.replace("PB42-chieu-that/tong", "ca khác"), 1, 1), xet(mau.replace("skipped 1", "skipped 2"), 1, 1)].map((x) => x.length);
if (pha.join() !== "0,1,1,1,3,1,1") { console.log(`kiem-data-api: thước hỏng (${pha.join()})`); process.exit(2); }
console.log(`chiều đỏ: ${xet(mau.replace("DN4-AC-9", "khác"), 1, 1)[0]}`);
for (const l of loi) console.log(l);
console.log(loi.length ? `kiem-data-api: ${loi.length} lỗi` : `kiem-data-api: ĐẠT, ${soTepChay}/${soTep} tệp, bỏ qua ${(ra.match(/^\s*﹣ /gm) ?? []).length} ca đã khai`);
process.exit(loi.length ? 1 : 0);
