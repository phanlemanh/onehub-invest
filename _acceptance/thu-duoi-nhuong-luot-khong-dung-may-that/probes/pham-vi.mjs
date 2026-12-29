#!/usr/bin/env node
// pham-vi.mjs — E4 của thu-duoi-nhuong-luot-khong-dung-may-that (HT46): tệp hàng này đổi lúc gộp chỉ nằm trong ranh giới;
// scripts/thu-duoi-s06.sh không đổi trong khoảng ấy (hành vi chạy thật ở máy thu giữ nguyên). Tự kiểm: wrapper phải bị coi là ngoài phạm vi.
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const SLUG = "thu-duoi-nhuong-luot-khong-dung-may-that";
const CHO_PHEP = [
  /^pipeline\/scripts\/thu-duoi-chon-nap-e2e\.test\.mjs$/,
  /^pipeline\/scripts\/thu-duoi-nhuong-luot\.test\.mjs$/,
  /^pipeline\/test-nua\.json$/, // chỉ một dòng đăng ký tệp test mới vào nửa b — kiểm riêng dưới
  new RegExp(`^_acceptance/${SLUG}/`),
  /^_acceptance\/config\.yaml$/,
  new RegExp(`^docs/superpowers/(specs|plans)/[0-9-]+-${SLUG}(-design)?\\.md$`),
  /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/,
];
const hopLe = (f) => CHO_PHEP.some((r) => r.test(f));
let loi = 0;
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" });
// Khoảng so cố định (HT99, d-20261228T121914Z-10): hàng đã gộp ở 6da78b9f6, nên phép xác nhận phạm vi của chính commit gộp ấy, không so
// nhánh đang đứng với main. PHAM_VI_KHOANG=<gốc>..<đầu> chỉ dành cho ca gài lỗi của hồ sơ chin-phep-do-cu-do-san.
const KHOANG = process.env.PHAM_VI_KHOANG ?? "6da78b9f6^1..6da78b9f6";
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
// test-nua.json: đúng một dòng thêm, không dòng bớt, dòng ấy là tệp test mới, và tệp ấy nằm ở nửa b
if (doi.includes("pipeline/test-nua.json")) {
  const d = git("diff", "--unified=0", base, dau, "--", "pipeline/test-nua.json").split("\n");
  const them = d.filter((l) => l.startsWith("+") && !l.startsWith("+++"));
  const bot = d.filter((l) => l.startsWith("-") && !l.startsWith("---"));
  const nua = JSON.parse(git("show", `${dau}:pipeline/test-nua.json`));
  const dungMotDong = them.length === 1 && bot.length === 0 && them[0].includes("scripts/thu-duoi-nhuong-luot.test.mjs");
  if (dungMotDong && nua.b.includes("scripts/thu-duoi-nhuong-luot.test.mjs") && !nua.a.includes("scripts/thu-duoi-nhuong-luot.test.mjs"))
    console.log("test-nua.json: dung mot dong dang ky tep moi vao nua b");
  else { console.log(`TEST-NUA SAI: thêm ${them.length} · bớt ${bot.length} · ở b ${nua.b.includes("scripts/thu-duoi-nhuong-luot.test.mjs")}`); loi++; }
}
if (doi.includes("scripts/thu-duoi-s06.sh")) { console.log("SUA WRAPPER: scripts/thu-duoi-s06.sh đổi trong khoảng"); loi++; }
else console.log("wrapper: scripts/thu-duoi-s06.sh khong doi trong khoang");
const tu = hopLe("scripts/thu-duoi-s06.sh") ? "LOT" : "BAT";
console.log(`tu kiem: scripts/thu-duoi-s06.sh → ${tu === "BAT" ? "NGOAI PHAM VI (dung)" : "LOT (hong)"}`);
if (tu !== "BAT") { console.log("TU KIEM HONG"); loi++; }
console.log(loi ? `PHAM-VI DO (${loi})` : "PHAM-VI OK");
process.exit(loi ? 1 : 0);
