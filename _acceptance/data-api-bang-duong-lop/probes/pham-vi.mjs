#!/usr/bin/env node
// pham-vi.mjs — PB12 AC-6 (eval E6): (a) mọi tệp đổi so nền nằm trong ranh giới; (b) chuỗi lớp (L0…L3 làm giá trị) chỉ
// khai ở data-api/src/contract/route-layers.ts; (c) README và CLAUDE.md của data-api ghi bảng lớp và mã đóng
// ROUTE_LAYER_NOT_DECLARED; (d) typecheck data-api thoát 0.
// Chiều đỏ cùng lượt: cấy pipeline/lib/x.mjs vào danh sách tệp; cấy gán lớp "L2" vào bản chép chữ routes/listings.ts; bỏ
// dòng ROUTE_LAYER_NOT_DECLARED khỏi bản chép chữ README — mỗi ô ra đúng thông điệp ghim. Thoát 0 sạch; 1 có vi phạm.
import { execFileSync, spawnSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });
const SLUG = "data-api-bang-duong-lop";
const CHO = [
  /^data-api\//,
  new RegExp(`^_acceptance/${SLUG}/`),
  /^_acceptance\/config\.yaml$/, // soát từng dòng ở soatConfig
  /^docs\/superpowers\/(specs|plans)\/2026-11-29-data-api-bang-duong-lop(-design)?\.md$/,
  /^PRODUCT-MAP\.md$/,
  /^LO-TRINH\.html$/,
];
const MA_DONG = "ROUTE_LAYER_NOT_DECLARED";
const BANG = "data-api/src/contract/route-layers.ts";

export const soatTep = (ds) => ds.filter((f) => !CHO.some((r) => r.test(f))).map((f) => `PB12 NGOÀI PHẠM VI: ${f}`);
export function soatConfig(diff) {
  const loi = [];
  for (const d of diff.split("\n")) {
    if (!/^[+-]/.test(d) || /^(\+\+\+|---)/.test(d)) continue;
    if (d.startsWith("-")) { loi.push("PB12 NGOÀI PHẠM VI: _acceptance/config.yaml khoá «dòng bị xoá»"); continue; }
    if (/^\+\s*(#.*)?$/.test(d)) continue;
    const m = /^\+\s+([A-Za-z0-9_]+):/.exec(d);
    if (!m || !/^dapi_bdl[a-z0-9_]*$/.test(m[1])) loi.push(`PB12 NGOÀI PHẠM VI: _acceptance/config.yaml khoá ${m ? m[1] : "«không đọc được»"}`);
  }
  return loi;
}
/** Có gán chuỗi lớp L0…L3 (bỏ chú thích) — lớp khai ngoài bảng. */
export function ganLop(noi) {
  const bo = noi.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  return /["'`]L[0-3]["'`]/.test(bo) || /["']x-data-layer["']\s*:\s*["'`]/.test(bo);
}
export const docThieu = (readme, claude) => [
  ...(readme.includes(MA_DONG) && readme.includes("route-layers.ts") ? [] : ["PB12 tài liệu thiếu mã đóng: data-api/README.md"]),
  ...(claude.includes(MA_DONG) && claude.includes("route-layers.ts") ? [] : ["PB12 tài liệu thiếu mã đóng: data-api/CLAUDE.md"]),
];
function moiTep(d) {
  const ra = [];
  for (const n of readdirSync(d)) { const p = path.join(d, n); if (statSync(p).isDirectory()) ra.push(...moiTep(p)); else if (/\.(ts|js|mjs)$/.test(n)) ra.push(p); }
  return ra;
}

const nen = git("merge-base", "HEAD", "origin/main").trim();
const tep = [...new Set([...git("diff", "--name-only", nen).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].filter(Boolean))];
const loi = [...soatTep(tep), ...soatConfig(git("diff", "-U0", nen, "--", "_acceptance/config.yaml"))];
for (const f of moiTep(path.join(ROOT, "data-api", "src"))) {
  const rel = path.relative(ROOT, f);
  if (rel === BANG) continue;
  if (ganLop(readFileSync(f, "utf8"))) loi.push(`PB12 lớp khai ngoài bảng: ${rel}`);
}
const readme = readFileSync(path.join(ROOT, "data-api", "README.md"), "utf8");
const claude = readFileSync(path.join(ROOT, "data-api", "CLAUDE.md"), "utf8");
loi.push(...docThieu(readme, claude));
const tsc = spawnSync("npx", ["tsc", "-p", "tsconfig.json", "--noEmit"], { cwd: path.join(ROOT, "data-api"), encoding: "utf8" });
if (tsc.status !== 0) loi.push(`PB12 typecheck data-api đỏ: ${(tsc.stdout || tsc.stderr).split("\n")[0]}`);

const listings = readFileSync(path.join(ROOT, "data-api", "src", "routes", "listings.ts"), "utf8");
const o = {
  "pha-tep": soatTep([...tep, "pipeline/lib/x.mjs"]).includes("PB12 NGOÀI PHẠM VI: pipeline/lib/x.mjs"),
  "pha-lop": !ganLop(listings) && ganLop(`${listings}\nconst _lop = "L2";\n`),
  "pha-doc": docThieu(readme.split("\n").filter((l) => !l.includes(MA_DONG)).join("\n"), claude).includes("PB12 tài liệu thiếu mã đóng: data-api/README.md"),
};
const hong = Object.entries(o).filter(([, d]) => !d).map(([k]) => k);
if (hong.length) { console.log(`pham-vi: thước không đỏ ở ${hong.join(", ")}`); process.exit(1); }
console.log(`chieu-do: ${Object.keys(o).join(", ")} — ba ô cấy đều ra đúng`);
if (loi.length) { for (const l of loi) console.log(l); console.log(`pham-vi: ${loi.length} vi phạm`); process.exit(1); }
console.log(`pham-vi: nền ${nen.slice(0, 9)}; ${tep.length} tệp đổi, đều trong ranh giới; lớp chỉ khai ở route-layers.ts; README + CLAUDE.md ghi bảng lớp và ${MA_DONG}; typecheck data-api thoát 0`);
