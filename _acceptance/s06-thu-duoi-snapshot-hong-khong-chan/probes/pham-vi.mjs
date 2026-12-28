#!/usr/bin/env node
// pham-vi.mjs — E8 của s06-thu-duoi-snapshot-hong-khong-chan (ZC26): tệp hàng này đổi lúc gộp chỉ nằm trong danh
// sách cho phép; bộ nạp import-chotot.mjs không đổi. Vế «không cài lịch» thôi đo từ HT99: phép này không có bước nào chạm lịch, và lịch
// đã cài ngày 29/11 theo lời Mạnh ở hồ sơ ZC18. Tự kiểm: một tệp ngoài danh sách phải bị bắt.
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const SLUG = "s06-thu-duoi-snapshot-hong-khong-chan";
const CHO_PHEP = [
  /^scripts\/thu-duoi-s06\.sh$/,
  /^scripts\/thu-duoi-s06\.test\.mjs$/,
  new RegExp(`^_acceptance/${SLUG}/`),
  /^_acceptance\/config\.yaml$/,
  /^docs\/superpowers\/(specs|plans)\/[0-9-]+-s06-thu-duoi-snapshot-hong-khong-chan(-design)?\.md$/,
  /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/,
];
const hopLe = (f) => CHO_PHEP.some((r) => r.test(f));
let loi = 0;
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" });
// Khoảng so cố định (HT99, d-20261228T121914Z-10): hàng đã gộp ở aaab1819e, nên phép xác nhận phạm vi của chính commit gộp ấy, không so
// nhánh đang đứng với main. PHAM_VI_KHOANG=<gốc>..<đầu> chỉ dành cho ca gài lỗi của hồ sơ chin-phep-do-cu-do-san.
const KHOANG = process.env.PHAM_VI_KHOANG ?? "aaab1819e^1..aaab1819e";
const commit = (ref) => {
  try { return git("rev-parse", "--verify", "--quiet", `${ref}^{commit}`).trim(); }
  catch { console.log(`KHONG CO COMMIT «${ref}» — bản chép kho thiếu lịch sử?`); process.exit(1); }
};
const [base, dau] = KHOANG.split("..").map(commit);
const doi = git("diff", "--name-only", base, dau).split("\n").filter(Boolean);
console.log(`đã soát ${doi.length} tệp trong khoảng ${base.slice(0, 9)}..${dau.slice(0, 9)}`);
if (doi.length === 0) { console.log("KHOANG RONG: không có tệp nào để soát"); loi++; }
for (const f of doi) {
  if (hopLe(f)) console.log(`ok ${f}`); else { console.log(`NGOAI PHAM VI ${f}`); loi++; }
}
if (doi.includes("pipeline/import-chotot.mjs")) { console.log("SUA BO NAP: pipeline/import-chotot.mjs đổi"); loi++; }
const tu = hopLe("pipeline/import-chotot.mjs") ? "LOT" : "BAT";
console.log(`tu kiem: pipeline/import-chotot.mjs → ${tu === "BAT" ? "NGOAI PHAM VI (dung)" : "LOT (hong)"}`);
if (tu !== "BAT") { console.log("TU KIEM HONG"); loi++; }
console.log(loi ? `PHAM-VI DO (${loi})` : "PHAM-VI OK");
process.exit(loi ? 1 : 0);
