#!/usr/bin/env node
// pham-vi.mjs — E8 của thu-duoi-s06-wrapper-mot-phien (ZC27): tệp đổi so với origin/main nằm trong ranh giới (cộng các tệp của
// HT46 — nhánh xếp chồng); pipeline/collect-s06-duoi.mjs không đổi. Tự kiểm: bộ thu phải bị coi là ngoài phạm vi.
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const CHO_PHEP = [
  /^scripts\/thu-duoi-s06\.sh$/, /^scripts\/thu-duoi-s06\.test\.mjs$/,
  /^pipeline\/scripts\/thu-duoi-chon-nap-e2e\.test\.mjs$/,
  /^pipeline\/scripts\/thu-duoi-nhuong-luot\.test\.mjs$/, /^pipeline\/test-nua\.json$/, // HT46 (nhánh nền)
  /^_acceptance\/(thu-duoi-s06-wrapper-mot-phien|thu-duoi-nhuong-luot-khong-dung-may-that)\//, /^_acceptance\/config\.yaml$/,
  /^docs\/superpowers\/(specs|plans)\/[0-9-]+-(thu-duoi-s06-wrapper-mot-phien|thu-duoi-nhuong-luot-khong-dung-may-that)(-design)?\.md$/,
  /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/,
];
const hopLe = (f) => CHO_PHEP.some((r) => r.test(f));
let loi = 0;
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" });
const base = git("merge-base", "HEAD", "origin/main").trim();
for (const f of git("diff", "--name-only", base, "HEAD").split("\n").filter(Boolean)) {
  if (hopLe(f)) console.log(`ok ${f}`); else { console.log(`NGOAI PHAM VI ${f}`); loi++; }
}
if (git("diff", "--name-only", "origin/main", "HEAD", "--", "pipeline/collect-s06-duoi.mjs").trim()) { console.log("SUA BO THU: pipeline/collect-s06-duoi.mjs khác origin/main"); loi++; }
else console.log("bo thu: pipeline/collect-s06-duoi.mjs bang origin/main");
const tu = hopLe("pipeline/collect-s06-duoi.mjs") ? "LOT" : "BAT";
console.log(`tu kiem: pipeline/collect-s06-duoi.mjs → ${tu === "BAT" ? "NGOAI PHAM VI (dung)" : "LOT (hong)"}`);
if (tu !== "BAT") { console.log("TU KIEM HONG"); loi++; }
console.log(loi ? `PHAM-VI DO (${loi})` : "PHAM-VI OK");
process.exit(loi ? 1 : 0);
