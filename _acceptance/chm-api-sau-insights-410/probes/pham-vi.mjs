#!/usr/bin/env node
// pham-vi.mjs — HT44 AC-3 (eval E3): tệp đổi so với gốc nhánh chỉ là itest của chm, script thước chm + tệp mã ghim (mở lại phạm vi
// 04/12) và tệp của chính hồ sơ; không chạm cây hồ sơ đã ký chuyen-huong-ma-thi-truong. Chiều đỏ cùng lượt: cấy một tệp cấm vào danh sách → phải đỏ gọi tên.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const CHO = [/^app\/tests\/chuyen-huong-ma-thi-truong\.itest\.tsx$/, /^scripts\/chuyen-huong-ma-thi-truong\/(acceptance\.mjs|ma-dai-32\.json)$/, /^_acceptance\/chm-api-sau-insights-410\//, /^docs\/superpowers\/(specs|plans)\/2026-12-0\d-chm-api-sau-insights-410/,
  /^_acceptance\/config\.yaml$/, /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/];
export const ngoai = (ds) => ds.filter((f) => !CHO.some((r) => r.test(f))).map((f) => `HT44 NGOÀI PHẠM VI: ${f}`);
let base = "";
for (const r of ["origin/main", "main"]) {
  try { base = execFileSync("git", ["-C", ROOT, "merge-base", "HEAD", r], { encoding: "utf8" }).trim(); break; } catch { /* ref kế */ }
}
if (!base) { console.log("pham-vi: không tìm được gốc nhánh"); process.exit(2); }
const doi = execFileSync("git", ["-C", ROOT, "diff", "--name-only", base, "HEAD"], { encoding: "utf8" }).split("\n").filter(Boolean);
const loi = ngoai(doi);
const do_ = ngoai([...doi, "_acceptance/chuyen-huong-ma-thi-truong/contract.md"]);
if (!do_.includes("HT44 NGOÀI PHẠM VI: _acceptance/chuyen-huong-ma-thi-truong/contract.md")) loi.push("HT44 thước phạm vi không đỏ khi cấy");
if (loi.length) { for (const l of loi) console.log(l); process.exit(1); }
console.log(`pham-vi: ${doi.length} tệp đổi, đều trong ranh giới (gốc ${base.slice(0, 9)}); chiều đỏ cấy tệp hồ sơ đã ký → đỏ`);
