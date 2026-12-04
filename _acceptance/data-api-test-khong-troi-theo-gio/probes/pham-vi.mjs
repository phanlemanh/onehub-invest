#!/usr/bin/env node
// pham-vi.mjs — hàng data-api-test-khong-troi-theo-gio AC-4 (eval E4): (a) mọi tệp đổi so nền nằm trong ranh giới, khoá config
// chỉ dapi_ktg*; (b) data-api/src không đổi; (c) typecheck data-api thoát 0.
// Chiều đỏ cùng lượt: cấy data-api/src/routes/listings.ts vào danh sách tệp; cấy khoá executors.test.khac_ktg
// vào bản chép diff config — mỗi ô ra đúng thông điệp ghim. Thoát 0 sạch; 1 có vi phạm.
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });
const SLUG = "data-api-test-khong-troi-theo-gio";
const CHO = [
  /^data-api\/test\/listings-tham-so\.test\.ts$/,
  new RegExp(`^_acceptance/${SLUG}/`),
  /^_acceptance\/config\.yaml$/, // soát từng dòng ở soatConfig
  new RegExp(`^docs/superpowers/specs/2026-11-30-${SLUG}-design\\.md$`),
  /^PRODUCT-MAP\.md$/,
  /^LO-TRINH\.html$/,
];

export const soatTep = (ds) => ds.filter((f) => !CHO.some((r) => r.test(f))).map((f) => `KTG NGOÀI PHẠM VI: ${f}`);
export function soatConfig(diff) {
  const loi = [];
  for (const d of diff.split("\n")) {
    if (!/^[+-]/.test(d) || /^(\+\+\+|---)/.test(d)) continue;
    if (d.startsWith("-")) { loi.push("KTG NGOÀI PHẠM VI: _acceptance/config.yaml khoá «dòng bị xoá»"); continue; }
    if (/^\+\s*(#.*)?$/.test(d)) continue;
    const m = /^\+\s+([A-Za-z0-9_]+):/.exec(d);
    if (!m || !/^dapi_ktg[a-z0-9_]*$/.test(m[1])) loi.push(`KTG khoá config ngoài phạm vi: ${m ? m[1] : "«không đọc được»"}`);
  }
  return loi;
}

const nen = git("merge-base", "HEAD", "origin/main").trim();
const tep = [...new Set([...git("diff", "--name-only", nen).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].filter(Boolean))];
const diffCfg = git("diff", "-U0", nen, "--", "_acceptance/config.yaml");
const loi = [...soatTep(tep), ...soatConfig(diffCfg)];
const src = git("diff", "--name-only", nen, "--", "data-api/src").split("\n").filter(Boolean);
for (const f of src) if (!loi.includes(`KTG NGOÀI PHẠM VI: ${f}`)) loi.push(`KTG NGOÀI PHẠM VI: ${f}`);
const tsc = spawnSync("npx", ["tsc", "-p", "tsconfig.json", "--noEmit"], { cwd: path.join(ROOT, "data-api"), encoding: "utf8" });
if (tsc.status !== 0) loi.push(`KTG typecheck data-api đỏ: ${(tsc.stdout || tsc.stderr).split("\n")[0]}`);

const o = {
  "pha-tep": soatTep([...tep, "data-api/src/routes/listings.ts"]).includes("KTG NGOÀI PHẠM VI: data-api/src/routes/listings.ts"),
  "pha-khoa": soatConfig(`${diffCfg}\n+    khac_ktg: "echo x"`).includes("KTG khoá config ngoài phạm vi: khac_ktg"),
};
const hong = Object.entries(o).filter(([, d]) => !d).map(([k]) => k);
if (hong.length) { console.log(`pham-vi: thước không đỏ ở ${hong.join(", ")}`); process.exit(1); }
console.log(`chieu-do: ${Object.keys(o).join(", ")} — hai ô cấy đều ra đúng`);
if (loi.length) { for (const l of loi) console.log(l); console.log(`pham-vi: ${loi.length} vi phạm`); process.exit(1); }
console.log(`pham-vi: nền ${nen.slice(0, 9)}; ${tep.length} tệp đổi, đều trong ranh giới; khoá config chỉ dapi_ktg*; data-api/src không đổi; typecheck data-api thoát 0`);
