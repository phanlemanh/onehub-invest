#!/usr/bin/env node
// tai-lieu.mjs — PB14 AC-8 (eval E8d): tài liệu data-api bỏ DATA_API_KEYS, có DATA_API_AUTH và khoa:tao; không probe nào của hồ sơ
// khác bị sửa so với gốc nhánh (merge-base với main). Chiều đỏ cùng lượt trên bản chép trong bộ nhớ: cấy «DATA_API_KEYS=» vào
// README → đỏ; cấy một dòng vào moi-route.mjs → đỏ.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SLUG = "data-api-kiem-khoa-khach-tu-db";
const TEP = ["data-api/README.md", "data-api/.env.example", "data-api/docker-compose.yml", "data-api/CLAUDE.md"];
const DA_BO = /Removed|no longer supported|refuse|đã bỏ|503/;

/** Lỗi của bộ tài liệu: mọi dòng nhắc DATA_API_KEYS phải nói biến đã bỏ; phải có DATA_API_AUTH và khoa:tao. */
export function soatTaiLieu(noiDung) {
  const loi = [];
  for (const [tep, s] of Object.entries(noiDung)) {
    for (const d of s.split("\n")) if (d.includes("DATA_API_KEYS") && !DA_BO.test(d)) loi.push(`PB14 tài liệu còn DATA_API_KEYS: ${tep}`);
    if (!s.includes("DATA_API_AUTH")) loi.push(`PB14 tài liệu thiếu DATA_API_AUTH: ${tep}`);
  }
  if (!(noiDung["data-api/README.md"] ?? "").includes("khoa:tao")) loi.push("PB14 tài liệu thiếu khoa:tao: data-api/README.md");
  return [...new Set(loi)];
}
/** Lỗi khi một tệp probe CÓ SẴN của hồ sơ khác bị sửa, xoá hay đổi tên (`doi` = diff-filter MDR so với gốc nhánh; tệp thêm mới của hồ sơ khác — vd PB13 nhánh nền — không tính). */
export function soatProbe(doi) {
  return doi.filter((f) => /^_acceptance\/[^/]+\/probes\//.test(f) && !f.startsWith(`_acceptance/${SLUG}/`)).map((f) => `PB14 sửa probe hồ sơ khác: ${f}`);
}

const noiDung = Object.fromEntries(TEP.map((t) => [t, readFileSync(path.join(ROOT, t), "utf8")]));
const pkg = JSON.parse(readFileSync(path.join(ROOT, "data-api/package.json"), "utf8"));
const loi = soatTaiLieu(noiDung);
if (!pkg.scripts?.["khoa:tao"]) loi.push("PB14 tài liệu thiếu khoa:tao: data-api/package.json");
let base = "";
for (const r of ["origin/main", "main"]) {
  try { base = execFileSync("git", ["-C", ROOT, "merge-base", "HEAD", r], { encoding: "utf8" }).trim(); break; } catch { /* thử ref kế */ }
}
if (!base) { console.log("tai-lieu: không tìm được gốc nhánh"); process.exit(2); }
const doi = execFileSync("git", ["-C", ROOT, "diff", "--name-only", "--diff-filter=MDR", base, "HEAD"], { encoding: "utf8" }).split("\n").filter(Boolean);
loi.push(...soatProbe(doi));

// Chiều đỏ cùng lượt.
const doReadme = soatTaiLieu({ ...noiDung, "data-api/README.md": `${noiDung["data-api/README.md"]}\nDATA_API_KEYS=abc\n` });
const doProbe = soatProbe([...doi, "_acceptance/data-api-schema-mau-du-bang-property/probes/moi-route.mjs"]);
if (!doReadme.includes("PB14 tài liệu còn DATA_API_KEYS: data-api/README.md")) loi.push("PB14 thước tài liệu không đỏ khi cấy DATA_API_KEYS");
if (!doProbe.includes("PB14 sửa probe hồ sơ khác: _acceptance/data-api-schema-mau-du-bang-property/probes/moi-route.mjs")) loi.push("PB14 thước probe không đỏ khi cấy");

if (loi.length) { for (const l of loi) console.log(l); process.exit(1); }
console.log(`tai-lieu: ${TEP.length} tệp không còn DATA_API_KEYS ngoài dòng báo đã bỏ; có DATA_API_AUTH và khoa:tao; 0 tệp probe của hồ sơ khác đổi (gốc ${base.slice(0, 9)}, ${doi.length} tệp đổi); chiều đỏ README và probe đều đỏ`);
