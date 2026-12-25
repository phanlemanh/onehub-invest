#!/usr/bin/env node
// cat-nhat-ky.mjs — VH5 (don-bao-dong-gia) Task 1 bước 3: cắt lượt thật của ba job có đọc nhật ký thành fixture.
// Chỉ ĐỌC nhật ký ở máy thu. Giữ đúng các dòng khuôn (JOB STEP/FAIL, «sync bắt đầu», «bước phụ: chạy lúc», «lượt nhanh:»,
// «❌ nạp fail»), dấu lỗi model (chỉ phần «moi loi goi hong (…)» / «doc-gop-s03 chay lỗi (mã N)») và dấu DB (chỉ chữ của dấu).
// Tên nguồn thật đổi thành mã viết thường (kho công khai); mã bài, đường dẫn, phần còn lại của dòng bị bỏ.
//
//   node cat-nhat-ky.mjs --job <cloud-sync|s03-nap-15phut|s03-nap-dem> --tim <chuỗi có trong lượt đích> [--lan n | --dong a-b] [--truoc n] [--sau n]
//        [--thu-muc <log>] [--ra <tệp>]
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { docEntries } from "../../../scripts/lib/canh-bao/soat.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const a = process.argv.slice(2);
const co = (k, md) => (a.includes(k) ? a[a.indexOf(k) + 1] : md);
const job = co("--job");
const tim = co("--tim");
const truoc = Number(co("--truoc", 0));
const sau = Number(co("--sau", 0));
const THU_MUC = co("--thu-muc", "/Users/manhphan/dev/onehub-invest/pipeline/logs");
// Tệp nhật ký của job nạp đêm S03 mang tên nguồn: tìm theo băm tên tệp.
const TEP = { "cloud-sync": "cloud-sync.log", "s03-nap-15phut": "s03-nap-15phut.log" };
const BAM_TEP = { "s03-nap-dem": "50d1de305b27cb04d0dc3eeea4e18965abc4db6f895d51c7c1171c8892771af2" };
const tep = TEP[job] ?? readdirSync(THU_MUC).find((f) => createHash("sha256").update(f).digest("hex") === BAM_TEP[job]);
if (!tep || !tim) {
  console.error("cat-nhat-ky: thiếu --job hợp lệ hay --tim");
  process.exit(2);
}
const dong = readFileSync(path.join(THU_MUC, tep), "utf8").split("\n");

// Chia lượt: cloud-sync mở lượt ở dòng mở job; hai job nạp S03 đóng lượt ở dòng kết.
const RE_MO = /^(?:JOB STEP \[cloud-sync\] bước ha-bung-het-han |bước phụ: chạy lúc )/;
const RE_KET = job === "s03-nap-dem" ? /^JOB STEP \[[^\]]+\] bước enrich-run / : /^(?:lượt nhanh: bỏ đọc gộp|.*❌ nạp fail)/;
const luot = [];
let cur = [];
for (let i = 0; i < dong.length; i++) {
  const l = dong[i];
  if (job === "cloud-sync" && RE_MO.test(l) && cur.length) {
    luot.push(cur);
    cur = [];
  }
  cur.push(l);
  if (job !== "cloud-sync" && RE_KET.test(l)) {
    while (job === "s03-nap-dem" && /^JOB FAIL \[[^\]]+\] bước enrich-run /.test(dong[i + 1] ?? "")) cur.push(dong[++i]);
    luot.push(cur);
    cur = [];
  }
}
if (cur.length) luot.push(cur);
// --lan n: lấy lượt thứ n (đếm từ 1) có chứa chuỗi tìm.
const lan = Number(co("--lan", 1));
// --dong a-b: lấy nguyên khoảng dòng (đếm từ 1) làm một lượt — cho nhật ký đời cũ chưa có dòng kết lượt.
const dongAB = co("--dong");
if (dongAB) {
  const [d1, d2] = dongAB.split("-").map(Number);
  luot.splice(0, luot.length, dong.slice(d1 - 1, d2));
}
const k = dongAB ? 0 : luot.map((x, i) => (x.some((l) => l.includes(tim)) ? i : -1)).filter((i) => i >= 0)[lan - 1] ?? -1;
if (k < 0) {
  console.error("cat-nhat-ky: không thấy lượt đích");
  process.exit(1);
}

const ten = docEntries(ROOT).map((e) => [e.realName, e.code.toLowerCase()]).sort((x, y) => y[0].length - x[0].length);
const che = (s) => ten.reduce((t, [r, c]) => t.replace(new RegExp(r.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), c), s);
const GIU = /^(?:JOB (?:STEP|FAIL) |sync bắt đầu |bước phụ: chạy lúc|lượt nhanh:)/;
const DAU = [/moi loi goi hong \([^)]*\)/, /doc-gop-s03 chay lỗi \(mã \d+\)/, /deadlock detected/, /ECONNREFUSED/, /recovery mode/, /Connection terminated/, /terminating connection/, /❌ nạp fail/];
const ra = [];
for (const x of luot.slice(Math.max(0, k - truoc), k + sau + 1)) {
  for (const l of x) {
    if (GIU.test(l)) ra.push(che(l.replace(/\s+luc \S+$/, "")));
    else for (const d of DAU) {
      const m = l.match(d);
      // Dấu lặp liền nhau chỉ giữ một dòng (bộ đọc chỉ cần biết dấu có mặt).
      if (m) {
        if (ra.at(-1) !== che(m[0])) ra.push(che(m[0]));
        break;
      }
    }
  }
}
const chu = `${ra.join("\n")}\n`;
const dich = co("--ra");
if (dich) writeFileSync(dich, chu);
else process.stdout.write(chu);
console.error(`cat-nhat-ky: ${job} lượt ${k} (${truoc} trước, ${sau} sau) · ${ra.length} dòng`);
