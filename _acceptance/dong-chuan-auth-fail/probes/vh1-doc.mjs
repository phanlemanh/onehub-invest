#!/usr/bin/env node
// vh1-doc.mjs — E4 (AC-4, AC-6) của dong-chuan-auth-fail. Không DB, không gọi nguồn thật.
// Hỏi: chạy CLI thật (collector/dist/cli.js, bản chép trong thư mục tạm — xem _chung.mjs) cho năm lượt, ghi stdout+stderr
// mỗi lượt vào một tệp log job giả; dòng AUTH FAIL có đúng một dòng mỗi lượt hỏng, mã thoát đúng bảng; rồi bộ đọc THẬT của VH1
// (docTinHieu + xet) trên đúng các tệp ấy có mở đúng {auth-fail-S08, auth-fail-S10, auth-fail-S16} không.
// Probe không viết tay dòng log nào: mọi dòng là đầu ra CLI thật. Thoát 0 khi mọi kỳ vọng đạt, 1 khi lệch.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { DAY, boChayGia, chayCli, dungBanChep, envS08, ghiLogJob, mayChuGia, tepToken } from "./_chung.mjs";

const { docTinHieu } = await import(pathToFileURL(path.join(DAY, "scripts/lib/canh-bao/doc-nguon.mjs")).href);
const { xet, KHUON_AUTH_FAIL } = await import(pathToFileURL(path.join(DAY, "scripts/lib/canh-bao/dieu-kien.mjs")).href);
const RE_G = new RegExp(KHUON_AUTH_FAIL.source, "g");

let loi = 0;
const hong = (s) => { loi++; console.log(`LỆCH: ${s}`); };

const ban = dungBanChep({ ten: "vhz4-e4" });
const ego = boChayGia(ban.goc);
console.log(`bản chép CLI: ${ban.cli}`);

// Máy chủ giả S08: mọi đường trả HTTP 401.
const sv = await mayChuGia(() => ({ status: 401, body: { code: 401, message: "unauthorized" } }));
const token = tepToken(ban.goc, "s08-token.json", { access_token: "tok-gia-e4" });

const LUOT = [
  { ten: "S08 HTTP 401", tep: "s08.log", source: "s08-danh-muc", env: envS08(`${sv.url}/goc-gia`, token), ma: 1, dong: 1, maNguon: "S08" },
  { ten: "S10 thoát 4", tep: "s10-mat-phien.log", source: "s10-bang-hang", env: { S10_EGO_CMD: ego, S10_BANG_HANG_BASE: "https://goc-gia.invalid", GIA_MA: "4", GIA_DUNG: "mat-phien" }, ma: 40, dong: 1, maNguon: "S10" },
  { ten: "S16 thoát 4", tep: "s16-mat-phien.log", source: "s16-thuoc-tinh", env: { S16_EGO_CMD: ego, S16_BASE: "https://goc-gia.invalid", S16_COOKIE_NAME: "cookie-gia", S16_THU_MUC: ban.tmp, GIA_MA: "4", GIA_DUNG: "mat-phien" }, ma: 40, dong: 1, maNguon: "S16" },
  { ten: "S10 thoát 5", tep: "s10-chan.log", source: "s10-bang-hang", env: { S10_EGO_CMD: ego, S10_BANG_HANG_BASE: "https://goc-gia.invalid", GIA_MA: "5", GIA_DUNG: "chan 403" }, ma: 45, dong: 0, chan: true },
  { ten: "S16 thoát 5", tep: "s16-chan.log", source: "s16-thuoc-tinh", env: { S16_EGO_CMD: ego, S16_BASE: "https://goc-gia.invalid", S16_COOKIE_NAME: "cookie-gia", S16_THU_MUC: ban.tmp, GIA_MA: "5", GIA_DUNG: "chan 403" }, ma: 45, dong: 0, chan: true },
];

let xongCuoi = null;
console.log("\nlượt | mã thoát (kỳ vọng) | số dòng AUTH FAIL (kỳ vọng) | mã trong dòng | dòng CHAN-");
for (const l of LUOT) {
  l.duong = path.join(ban.goc, l.tep);
  const truocGoi = sv.goi();
  const kq = await chayCli(ban, l.source, l.env);
  ghiLogJob(l.duong, kq);
  xongCuoi = kq.xong;
  const ra = kq.stdout + kq.stderr;
  const dongAF = [...ra.matchAll(RE_G)];
  const maTrong = dongAF.map((m) => m[1]);
  const coChan = /CHAN-\d{3}/.test(ra);
  console.log(`${l.ten} | ${kq.ma} (${l.ma}) | ${dongAF.length} (${l.dong}) | ${maTrong.join(",") || "—"} | ${coChan ? "có" : "không"}`);
  if (kq.ma !== l.ma) hong(`${l.ten}: mã thoát ${kq.ma}, kỳ vọng ${l.ma}`);
  if (dongAF.length !== l.dong) hong(`${l.ten}: ${dongAF.length} dòng AUTH FAIL, kỳ vọng ${l.dong}`);
  if (l.maNguon && maTrong.some((m) => m !== l.maNguon)) hong(`${l.ten}: dòng mang mã ${maTrong.join(",")}, kỳ vọng ${l.maNguon}`);
  if (l.dong === 1 && !kq.stderr.match(KHUON_AUTH_FAIL)) hong(`${l.ten}: dòng AUTH FAIL không nằm trên stderr`);
  if (l.chan && !coChan) hong(`${l.ten}: không có dòng CHAN-`);
  if (l.source === "s08-danh-muc") {
    const n = sv.goi() - truocGoi;
    console.log(`  đối chứng: CLI gọi máy chủ giả ${n} lần`);
    if (n <= 0) hong("S08: CLI không gọi máy chủ giả — biến cắm thử không ăn, lượt có thể đã gọi ra ngoài");
  }
}
await sv.dong();

const thuMuc = (ds) => ({ jobLogs: ds });
const docKhoa = async (ds, bayGio) => {
  const { tinHieu } = await docTinHieu(thuMuc(ds), { bayGio, docAiCalls: null });
  return new Set([...xet(tinHieu, bayGio).do.keys()].filter((k) => k.startsWith("auth-fail-")));
};
const inTap = (s) => `{${[...s].sort().join(", ")}}`;
const bang = (a, b) => a.size === b.size && [...a].every((x) => b.has(x));

const bayGio = new Date(xongCuoi.getTime() + 60_000);
const tatCa = LUOT.map((l) => l.duong);
const KY_VONG = new Set(["auth-fail-S08", "auth-fail-S10", "auth-fail-S16"]);

const k1 = await docKhoa(tatCa, bayGio);
console.log(`\nVH1 đọc năm tệp lúc ${bayGio.toISOString()}: ${inTap(k1)}`);
if (!bang(k1, KY_VONG)) hong(`tập khoá ${inTap(k1)}, kỳ vọng ${inTap(KY_VONG)}`);

const chiChan = LUOT.filter((l) => l.chan).map((l) => l.duong);
const k2 = await docKhoa(chiChan, bayGio);
console.log(`VH1 đọc hai tệp lượt chặn: ${inTap(k2)}`);
if (k2.size) hong(`tệp chỉ có lượt chặn mở ${inTap(k2)}, kỳ vọng rỗng`);

const sau27 = new Date(bayGio.getTime() + 27 * 3600_000);
const k3 = await docKhoa(tatCa, sau27);
console.log(`VH1 đọc năm tệp lúc +27 giờ (${sau27.toISOString()}): ${inTap(k3)}`);
if (k3.size) hong(`sau 27 giờ còn ${inTap(k3)}, kỳ vọng rỗng (ngưỡng 26 giờ)`);

// Chiều đỏ tự kiểm: tệp S10 bỏ dòng AUTH FAIL → khoá auth-fail-S10 phải vắng, và probe gọi được tên khoá vắng.
const s10 = LUOT[1].duong;
const s10Do = path.join(ban.goc, "s10-mat-phien.do.log");
writeFileSync(s10Do, readFileSync(s10, "utf8").split("\n").filter((x) => !KHUON_AUTH_FAIL.test(x)).join("\n"));
const k4 = await docKhoa(tatCa.map((f) => (f === s10 ? s10Do : f)), bayGio);
const thieu = [...KY_VONG].filter((k) => !k4.has(k));
console.log(`chiều đỏ (tệp S10 bỏ dòng AUTH FAIL): ${inTap(k4)} — thiếu ${thieu.join(", ") || "không khoá nào"}`);
if (!(thieu.length === 1 && thieu[0] === "auth-fail-S10")) hong("chiều đỏ không đỏ: xoá dòng AUTH FAIL của S10 mà tập khoá không thiếu đúng auth-fail-S10 — phép đo không đọc tệp");

console.log(`\nthư mục tạm (giữ lại để soi): ${ban.goc}`);
console.log(loi ? `KẾT: ${loi} lệch` : "KẾT: đạt mọi kỳ vọng");
process.exit(loi ? 1 : 0);
