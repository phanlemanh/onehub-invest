#!/usr/bin/env node
// pham-vi.mjs — s01-luat-tuan-ghim-danh-sach AC-11: tệp đổi so với điểm chung origin/main nằm trong ranh giới của lời giao
// (chỉ bộ thu chi tiết S01, script tuần của nó, tệp test mới, dòng executor của hồ sơ); không migration, không
// DATA-CONTRACT, không plist/launchd, không script chạy theo lịch khác; script tuần không đổi số lô và giờ ngủ.
// Tự kiểm: một migration giả và một tệp bộ thu khác phải bị coi là ngoài phạm vi.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const TEN = ["air", "bnb"].join(""); // tên nguồn thật không viết nguyên văn trong tệp này
const CHO_PHEP = [
  new RegExp(`^collector/src/collectors/${TEN}-listing\\.ts$`, "u"),
  /^collector\/src\/test\/s01-ghim-danh-sach\.test\.ts$/u,
  /^pipeline\/scripts\/weekly-collect\.sh$/u,
  /^_acceptance\/s01-luat-tuan-ghim-danh-sach\//u,
  /^_acceptance\/config\.yaml$/u,
  /^PRODUCT-MAP\.md$/u, /^LO-TRINH\.html$/u, /^docs\/plan\/lo-trinh\.json$/u,
];
const hopLe = (f) => CHO_PHEP.some((r) => r.test(f));
let loi = 0;
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" });
const base = git("merge-base", "HEAD", "origin/main").trim();
const doi = git("diff", "--name-only", base, "HEAD").split("\n").filter(Boolean);
for (const f of doi) {
  if (hopLe(f)) console.log(`ok ${f}`);
  else {
    console.log(`NGOAI PHAM VI ${f}`);
    loi++;
  }
}
for (const f of ["collector/src/test/s01-ghim-danh-sach.test.ts", "pipeline/scripts/weekly-collect.sh"]) {
  if (!doi.includes(f)) {
    console.log(`THIẾU TỆP ĐỔI ${f}`);
    loi++;
  }
}

// _acceptance/config.yaml: chỉ được thêm dòng executor của hồ sơ này
const cfg = git("diff", base, "HEAD", "--", "_acceptance/config.yaml").split("\n").filter((l) => /^[+-](?![+-])/.test(l));
if (cfg.length && !cfg.every((l) => /^\+\s+s01_ghim_[a-z_]+: "/u.test(l))) {
  console.log("CONFIG ĐỔI NGOÀI DÒNG EXECUTOR CỦA HỒ SƠ");
  loi++;
} else console.log(`_acceptance/config.yaml: ${cfg.length ? `chỉ thêm ${cfg.length} dòng executor s01_ghim_*` : "không đổi"}`);

// script tuần: số lô và giờ ngủ giữ nguyên; vẫn gọi finalize
const tuan = readFileSync(resolve(ROOT, "pipeline/scripts/weekly-collect.sh"), "utf8");
const giu = tuan.includes("for i in $(seq 1 20); do") && tuan.includes("\n      sleep 3\n") && tuan.includes('"$PIPELINE_DIR/finalize-hanoi.sh"');
if (giu) console.log("script tuần giữ số lô (seq 1 20), giờ ngủ (sleep 3) và lời gọi finalize");
else {
  console.log("SCRIPT TUÂN ĐỔI SỐ LÔ, GIỜ NGỦ HOẶC BỎ FINALIZE");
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
  console.log(`SCRIPT TUÂN THÊM TÊN NGUỒN (${tenCu} → ${tenMoi})`);
  loi++;
}

// tự kiểm
const ngoai = ["db/migrations/999_gia.sql", `collector/src/collectors/${TEN}-discovery.ts`, "pipeline/scripts/weekly-with-jitter.sh"];
const bat = ngoai.filter((f) => !hopLe(f));
console.log(`tự kiểm: ${ngoai.length} tệp giả ngoài ranh giới → ${bat.length === ngoai.length ? "đều bị từ chối (đúng)" : `lọt ${ngoai.length - bat.length} (hỏng)`}`);
if (bat.length !== ngoai.length) {
  console.log("TỰ KIỂM HỎNG");
  loi++;
}
console.log(loi ? `PHAM-VI ĐỎ (${loi})` : "PHAM-VI OK");
process.exit(loi ? 1 : 0);
