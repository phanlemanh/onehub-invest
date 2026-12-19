#!/usr/bin/env node
// ban-tho.mjs — ZC28 AC-2 + AC-4 trên bản thô THẬT (chỉ đọc tệp, không DB, không nạp trang nguồn).
// Chạy trên máy thu (Mac mini) — bản thô không rời máy. Cần `cd collector && npm test` (hoặc tsc) chạy trước
// để có collector/dist. Chỉ in SỐ ĐẾM: không in ID căn, URL, tên miền.
//
//   node _acceptance/s01-bat-lich-can-da-roi/probes/ban-tho.mjs [thư mục snapshots/hanoi]
//
// AC-4: bộ phân loại mới (isGoneState trên deferredState) → nấc 1: 30 đã rời / 70 sống; hai snapshot 22/11: 0 đã rời.
// AC-2: bộ nạp mới (calendarMonthsOf) ra ĐÚNG số đêm như khoá cứng cũ trên 22/11 (không hồi quy), mỗi căn 365.
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { join, resolve } from "node:path";
import { homedir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = resolve(fileURLToPath(new URL("../../..", import.meta.url)));
const goc = process.argv[2] ?? join(homedir(), "dev/onehub-invest/collector/snapshots/hanoi");
const { isGoneState } = await import(pathToFileURL(join(repo, "collector/dist/collectors/airbnb-listing.js")).href);
const { calendarMonthsOf } = await import(pathToFileURL(join(repo, "pipeline/lib/s01-lich.mjs")).href);

const NAC1 = "hanoi__airbnb-listing__2026-11-29T042434598";
const NGAY22 = ["hanoi__airbnb-listing__2026-11-22T125225224", "hanoi__airbnb-listing__2026-11-22T130016309"];

const docItems = (snap) => {
  const dir = join(goc, snap);
  return readdirSync(dir)
    .filter((f) => /^items-\d+\.json\.gz$/u.test(f))
    .sort()
    .flatMap((f) => {
      const a = JSON.parse(gunzipSync(readFileSync(join(dir, f))).toString("utf8"));
      return Array.isArray(a) ? a : a.items;
    });
};
const demDem = (months) => months.reduce((s, m) => s + (Array.isArray(m?.days) ? m.days.length : 0), 0);
const khoaCu = (cal) => cal?.data?.node?.pdpAvailabilityCalendar?.calendarMonths ?? [];

let hong = 0;
const kiem = (dk, ok, sai) => {
  console.log(dk ? ok : sai);
  if (!dk) hong++;
};

// AC-4 nấc 1
const n1 = docItems(NAC1);
const roi1 = n1.filter((it) => isGoneState(it.payload?.deferredState)).length;
console.log(`nac 1: ${n1.length} can · ${roi1} da roi · ${n1.length - roi1} song`);
kiem(n1.length === 100 && roi1 === 30, "AC-4 nac 1: 30 da roi / 70 song (dung)", `PHAN LOAI LECH nac 1: ${roi1} da roi / ${n1.length}`);

// AC-4 + AC-2 trên 22/11
let can22 = 0, roi22 = 0, demCu = 0, demMoi = 0, du365 = 0;
for (const s of NGAY22) {
  for (const it of docItems(s)) {
    can22++;
    if (isGoneState(it.payload?.deferredState)) roi22++;
    const cu = demDem(khoaCu(it.payload?.calendar));
    const moi = demDem(calendarMonthsOf(it.payload?.calendar));
    demCu += cu;
    demMoi += moi;
    if (moi === 365) du365++;
  }
}
console.log(`22/11: ${can22} can · ${roi22} da roi · dem khoa cu ${demCu} · dem ban moi ${demMoi} · ${du365} can du 365`);
kiem(can22 === 32 && roi22 === 0, "AC-4 22/11: 0/32 bi nhan nham la da roi (dung)", `NHAN NHAM DA ROI 22/11: ${roi22}/${can22}`);
kiem(demMoi === demCu && demCu > 0, "AC-2 22/11: so dem ban moi = khoa cu (khong hoi quy)", `HOI QUY DEM: ${demMoi} khac ${demCu}`);
kiem(du365 === can22, "AC-2 22/11: moi can 365 dem", `THIEU DEM: ${du365}/${can22} can du 365`);

// Bản thô nấc 1 không có lịch (mã cũ trượt tên mới) — ghi để đối chứng, không phải ca đạt/trượt.
const coLich1 = n1.filter((it) => demDem(calendarMonthsOf(it.payload?.calendar)) > 0).length;
console.log(`doi chung nac 1: ${coLich1}/${n1.length} can co lich trong ban tho (ma cu khong bat ten moi)`);

console.log(hong ? `BAN-THO DO (${hong})` : "BAN-THO OK");
process.exit(hong ? 1 : 0);
