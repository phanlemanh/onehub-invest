#!/usr/bin/env node
// pham-vi.mjs — s01-luat-tuan-ghim-danh-sach AC-11: tệp hàng này đổi lúc gộp nằm trong ranh giới của lời giao
// (chỉ bộ thu chi tiết S01, script tuần của nó, tệp test mới, dòng executor của hồ sơ, hàng nối hồ sơ trong tệp lộ trình
// và hai tệp máy sinh từ hồ sơ); không migration, không DATA-CONTRACT, không plist/launchd, không script chạy theo lịch
// khác; script tuần không đổi số đợt và giờ ngủ.
// Tự kiểm: bốn tệp giả ngoài ranh giới phải bị coi là ngoài phạm vi.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SLUG = "s01-luat-tuan-ghim-danh-sach";
const TEN = ["air", "bnb"].join(""); // tên nguồn thật không viết nguyên văn trong tệp này
const CHO_PHEP = [
  new RegExp(`^collector/src/collectors/${TEN}-listing\\.ts$`, "u"),
  /^collector\/src\/test\/s01-ghim-danh-sach\.test\.ts$/u,
  /^pipeline\/scripts\/weekly-collect\.sh$/u,
  /^_acceptance\/s01-luat-tuan-ghim-danh-sach\//u,
  /^_acceptance\/config\.yaml$/u,
  /^docs\/plan\/lo-trinh\.json$/u,
  /^LO-TRINH\.html$/u, /^PRODUCT-MAP\.md$/u,
];
const hopLe = (f) => CHO_PHEP.some((r) => r.test(f));
let loi = 0;
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
// Khoảng so cố định (HT99, d-20261228T121914Z-10): hàng đã gộp ở ef37bcc6a, nên phép xác nhận phạm vi của chính commit gộp ấy, không so
// nhánh đang đứng với main. PHAM_VI_KHOANG=<gốc>..<đầu> chỉ dành cho ca gài lỗi của hồ sơ chin-phep-do-cu-do-san.
const KHOANG = process.env.PHAM_VI_KHOANG ?? "ef37bcc6a^1..ef37bcc6a";
const commit = (ref) => {
  try { return git("rev-parse", "--verify", "--quiet", `${ref}^{commit}`).trim(); }
  catch { console.log(`KHONG CO COMMIT «${ref}» — bản chép kho thiếu lịch sử?`); process.exit(1); }
};
const [base, dau] = KHOANG.split("..").map(commit);
const doi = git("diff", "--name-only", base, dau).split("\n").filter(Boolean);
console.log(`đã soát ${doi.length} tệp trong khoảng ${base.slice(0, 9)}..${dau.slice(0, 9)}`);
if (doi.length === 0) { console.log("KHOANG RONG: không có tệp nào để soát"); loi++; }
for (const f of doi) {
  if (hopLe(f)) console.log(`ok ${f}`);
  else {
    console.log(`NGOAI PHAM VI ${f}`);
    loi++;
  }
}
for (const f of ["collector/src/test/s01-ghim-danh-sach.test.ts", "pipeline/scripts/weekly-collect.sh", "docs/plan/lo-trinh.json", "LO-TRINH.html", "PRODUCT-MAP.md"]) {
  if (!doi.includes(f)) {
    console.log(`THIẾU TỆP ĐỔI ${f}`);
    loi++;
  }
}

// _acceptance/config.yaml: chỉ được thêm dòng executor của hồ sơ này
const cfg = git("diff", base, dau, "--", "_acceptance/config.yaml").split("\n").filter((l) => /^[+-](?![+-])/.test(l));
if (cfg.length && !cfg.every((l) => /^\+\s+s01_ghim_[a-z_]+: "/u.test(l))) {
  console.log("CONFIG ĐỔI NGOÀI DÒNG EXECUTOR CỦA HỒ SƠ");
  loi++;
} else console.log(`_acceptance/config.yaml: ${cfg.length ? `chỉ thêm ${cfg.length} dòng executor s01_ghim_*` : "không đổi"}`);

// docs/plan/lo-trinh.json: chỉ thêm đúng một hàng, mang slug của hồ sơ; hạng và số tiêu chí bằng hợp đồng
const dongLoTrinh = git("diff", base, dau, "--", "docs/plan/lo-trinh.json").split("\n").filter((l) => /^[+-](?![+-])/.test(l));
const hang = JSON.parse(git("show", `${dau}:docs/plan/lo-trinh.json`)).hang.filter((h) => h && h.slug === SLUG);
const soTieuChi = (git("show", `${dau}:_acceptance/${SLUG}/contract.md`).match(/^- AC-\d+:/gmu) ?? []).length;
const hangDung = dongLoTrinh.length > 0 && dongLoTrinh.every((l) => l.startsWith("+")) && hang.length === 1 && hang[0].hang === "T2" && hang[0].tieu_chi === soTieuChi;
if (hangDung) console.log(`lộ trình: chỉ thêm một hàng mang slug hồ sơ, hạng T2, ${soTieuChi} tiêu chí bằng hợp đồng`);
else {
  console.log(`LỘ TRÌNH SAI (${hang.length} hàng mang slug; ${dongLoTrinh.filter((l) => l.startsWith("-")).length} dòng bị bỏ)`);
  loi++;
}

// script tuần: số đợt và giờ ngủ giữ nguyên; vẫn gọi finalize
const tuan = readFileSync(resolve(ROOT, "pipeline/scripts/weekly-collect.sh"), "utf8");
const giu = tuan.includes("for i in $(seq 1 20); do") && tuan.includes("\n      sleep 3\n") && tuan.includes('"$PIPELINE_DIR/finalize-hanoi.sh"');
if (giu) console.log("script tuần giữ số đợt (seq 1 20), giờ ngủ (sleep 3) và lời gọi finalize");
else {
  console.log("SCRIPT TUẦN ĐỔI SỐ ĐỢT, GIỜ NGỦ HOẶC BỎ FINALIZE");
  loi++;
}

// Tên nguồn thật chỉ được có ở chỗ bắt buộc: trong tệp test là đường dẫn import bộ thu và tên đối tượng bộ thu xuất ra
// (tên bản suy từ id bộ thu, không viết tay); script tuần không thêm dòng nào chứa tên so với bản cũ.
const reTen = new RegExp(TEN, "iu");
const test = readFileSync(resolve(ROOT, "collector/src/test/s01-ghim-danh-sach.test.ts"), "utf8");
const conLai = test.replaceAll(`${TEN}Listing`, "").replaceAll(`${TEN}-listing.js`, "");
if (!reTen.test(conLai)) console.log("tệp test chỉ ghi tên nguồn ở đường dẫn import và tên đối tượng bộ thu; tên bản suy từ id bộ thu");
else {
  console.log("TỆP TEST CHÉP TÊN NGUỒN");
  loi++;
}
const demTen = (s) => (s.match(new RegExp(TEN, "giu")) ?? []).length;
const tenCu = demTen(git("show", `${base}:pipeline/scripts/weekly-collect.sh`));
const tenMoi = demTen(tuan);
if (tenMoi === tenCu) console.log(`script tuần không thêm tên nguồn (${tenMoi} chỗ, bằng bản cũ)`);
else {
  console.log(`SCRIPT TUẦN THÊM TÊN NGUỒN (${tenCu} → ${tenMoi})`);
  loi++;
}

// tự kiểm
const ngoai = ["db/migrations/999_gia.sql", `collector/src/collectors/${TEN}-discovery.ts`, "pipeline/scripts/weekly-with-jitter.sh", "docs/ROADMAP.md"];
const bat = ngoai.filter((f) => !hopLe(f));
console.log(`tự kiểm: ${ngoai.length} tệp giả ngoài ranh giới → ${bat.length === ngoai.length ? "đều bị từ chối (đúng)" : `lọt ${ngoai.length - bat.length} (hỏng)`}`);
if (bat.length !== ngoai.length) {
  console.log("TỰ KIỂM HỎNG");
  loi++;
}
console.log(loi ? `PHAM-VI ĐỎ (${loi})` : "PHAM-VI OK");
process.exit(loi ? 1 : 0);
