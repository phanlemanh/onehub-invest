#!/usr/bin/env node
// pham-vi.mjs — ZC28 AC-8: tệp đổi so với origin/main nằm trong ranh giới; không migration, không DATA-CONTRACT,
// không plist/launchd. Tự kiểm: một migration giả phải bị coi là ngoài phạm vi.
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const CHO_PHEP = [
  /^collector\/src\/collectors\/airbnb-listing\.ts$/,
  /^collector\/src\/test\/s01-(bat-lich|hang-doi-id)\.test\.ts$/,
  /^pipeline\/import-airbnb\.mjs$/, /^pipeline\/lib\/s01-lich\.mjs$/, /^pipeline\/tests\/import-s01-lich\.test\.mjs$/,
  /^pipeline\/package\.json$/, /^pipeline\/test-nua\.json$/,
  /^_acceptance\/s01-bat-lich-can-da-roi\//, /^_acceptance\/config\.yaml$/,
  /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/, /^docs\/plan\/lo-trinh\.json$/,
];
const hopLe = (f) => CHO_PHEP.some((r) => r.test(f));
let loi = 0;
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8" });
const base = git("merge-base", "HEAD", "origin/main").trim();
for (const f of git("diff", "--name-only", base, "HEAD").split("\n").filter(Boolean)) {
  if (hopLe(f)) console.log(`ok ${f}`); else { console.log(`NGOAI PHAM VI ${f}`); loi++; }
}
// package.json của pipeline: chỉ được đổi dòng danh sách test
const pk = git("diff", base, "HEAD", "--", "pipeline/package.json").split("\n").filter((l) => /^[+-](?![+-])/.test(l));
if (pk.length && !pk.every((l) => l.includes('"test":'))) { console.log("PACKAGE DOI NGOAI DONG TEST"); loi++; }
else console.log(`pipeline/package.json: ${pk.length ? "chi dong test" : "khong doi"}`);
// test-nua.json của pipeline (Mạnh cho thêm 07/12): chỉ được thêm đúng dòng xếp tệp test lịch S01
const tn = git("diff", base, "HEAD", "--", "pipeline/test-nua.json").split("\n").filter((l) => /^[+-](?![+-])/.test(l));
if (tn.length && !(tn.length === 1 && /^\+\s*"tests\/import-s01-lich\.test\.mjs",?$/.test(tn[0]))) { console.log("TEST-NUA DOI NGOAI DONG TEST LICH S01"); loi++; }
else console.log(`pipeline/test-nua.json: ${tn.length ? "chi dong test lich S01" : "khong doi"}`);
const tu = hopLe("db/migrations/999_gia.sql") ? "LOT" : "BAT";
console.log(`tu kiem: db/migrations/999_gia.sql → ${tu === "BAT" ? "NGOAI PHAM VI (dung)" : "LOT (hong)"}`);
if (tu !== "BAT") { console.log("TU KIEM HONG"); loi++; }
console.log(loi ? `PHAM-VI DO (${loi})` : "PHAM-VI OK");
process.exit(loi ? 1 : 0);
