#!/usr/bin/env node
/**
 * TT1 E9 (AC-9) — lệnh đo trên DB máy thu thật, chỉ đọc. Eval tự phán, không theo mã thoát của lệnh đo (số thật đang đỏ).
 *
 *   node scripts/thuoc-dang-den-invest-that.mjs [--so-ngay N]
 *
 * Lượt 1: lệnh mặc định (hoặc --so-ngay N, dùng cho chiều đỏ) có số S03 và S06 ở ≥ 5 ngày trọn, xong dưới 120 s.
 * Lượt 2: --ngay 2026-11-26 — p50 và n của mỗi nguồn trong ± 10% số nền (design §3), thiếu mốc ≤ 1% n.
 * Số nền có hiệu lực tới 07/12: quá hạn thì eval đỏ gọi tên, người chấm chụp lại số nền bằng câu nền rồi sửa SO_NEN.
 * Thoát 0 khi đạt, 1 khi có điều kiện đỏ (in tên), 2 khi lệnh đo không chạy được.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { tenDbThu } from "../pipeline/lib/db-thu-chot.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const LENH = path.join(DIR, "thuoc-dang-den-invest.mjs");
const TRAN_GIAY = 120;
const NGAY_NEN = "2026-11-26";
const NEN_HET_HAN = "2026-12-07";
// S03 chụp lại 06/12 theo định nghĩa mốc «hiện» mới (bỏ nhãn đọc gộp, lời Mạnh 05/12, sổ d-20261205T110030Z-21); S06 giữ design §3.
export const SO_NEN = Object.freeze({ S03: { p50: 70.2, n: 99 }, S06: { p50: 514, n: 3452 } });
const BIEN = 0.1;

const url = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
if (tenDbThu(url) !== "oneinvest") {
  console.error(`E9: buộc DB máy thu 'oneinvest', đang trỏ '${tenDbThu(url) || "?"}'`);
  process.exit(2);
}

const args = process.argv.slice(2);
const soNgay = args[0] === "--so-ngay" ? args[1] : null;

function chay(a) {
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [LENH, ...a, "--json"], { encoding: "utf8", timeout: 300_000, env: process.env });
  const giay = (Date.now() - t0) / 1000;
  if (r.status !== 0 && r.status !== 1) {
    console.error(`E9: lệnh đo thoát ${r.status}: ${(r.stderr || "").trim()}`);
    process.exit(2);
  }
  return { giay, dong: JSON.parse(r.stdout), ma: r.status };
}

const loi = [];

// Lượt 1
const l1 = chay(soNgay != null ? ["--so-ngay", soNgay] : []);
const tron = l1.dong.filter((d) => d.phan !== "dở ngày");
for (const nguon of ["S03", "S06"]) {
  const coSo = tron.filter((d) => d.nguon === nguon && d.n > 0).length;
  console.log(`E9 lượt 1: ${nguon} có số ở ${coSo} ngày trọn`);
  if (coSo < 5) loi.push(`thiếu ngày trọn: ${nguon} chỉ ${coSo} < 5`);
}
console.log(`E9 lượt 1: ${l1.giay.toFixed(1)} s, lệnh thoát ${l1.ma}`);
if (l1.giay >= TRAN_GIAY) loi.push(`chậm: ${l1.giay.toFixed(1)} s ≥ ${TRAN_GIAY} s`);

// Lượt 2
const homNay = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
if (homNay > NEN_HET_HAN) loi.push(`số nền hết hạn (${NEN_HET_HAN}): chụp lại bằng câu nền rồi sửa SO_NEN`);
const l2 = chay(["--ngay", NGAY_NEN]);
for (const nguon of ["S03", "S06"]) {
  const d = l2.dong.find((x) => x.nguon === nguon);
  const nen = SO_NEN[nguon];
  console.log(`E9 lượt 2: ${nguon} ${NGAY_NEN} n ${d.n} (nền ${nen.n}), p50 ${d.p50}′ (nền ${nen.p50}′), thiếu mốc ${d.thieu_moc}`);
  if (Math.abs(d.n - nen.n) > BIEN * nen.n) loi.push(`${nguon} n ${d.n} lệch quá 10% so với ${nen.n}`);
  if (d.p50 == null || Math.abs(d.p50 - nen.p50) > BIEN * nen.p50) loi.push(`${nguon} p50 ${d.p50} lệch quá 10% so với ${nen.p50}`);
  if (d.thieu_moc > 0.01 * d.n) loi.push(`${nguon} thiếu mốc ${d.thieu_moc} > 1% n`);
}

if (loi.length) {
  for (const l of loi) console.log(`E9 ĐỎ: ${l}`);
  process.exit(1);
}
console.log("E9 ĐẠT");
