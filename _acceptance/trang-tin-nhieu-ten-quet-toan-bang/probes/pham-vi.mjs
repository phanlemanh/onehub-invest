#!/usr/bin/env node
// pham-vi.mjs — PB22 AC-4 (eval E4): (a) mọi chỗ sinh nhieu_ten / HAVING count(DISTINCT seller_name) trong app/src, data-api/src,
// agent/src đều thu hẹp (`seller_ref IN (` hoặc `seller_ref = ANY (`), hằng NHIEU_TEN không còn; (b) tệp đổi so origin/main nằm trong
// ranh giới, app/src/lib/db.ts không đổi. Chiều đỏ cùng lượt: cấy db.ts vào danh sách tệp; cấy «nhieuTen()» vào bản chép chữ; cấy một
// tệp ngoài offers-public.ts chứa dạng toàn bảng.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 64 << 20 });
const SLUG = "trang-tin-nhieu-ten-quet-toan-bang";
const CHO = [
  /^app\/src\/lib\/offers-public\.ts$/,
  /^app\/tests\/trang-tin-nhieu-ten\.test\.tsx$/,
  new RegExp(`^_acceptance/${SLUG}/`),
  /^_acceptance\/config\.yaml$/,
  /^docs\/superpowers\/(specs|plans)\/2026-11-28-trang-tin-nhieu-ten-quet-toan-bang(-design)?\.md$/,
  /^PRODUCT-MAP\.md$/,
  /^LO-TRINH\.html$/,
];
export const soatTep = (ds) => ds.filter((f) => !CHO.some((r) => r.test(f))).map((f) => `PB22 NGOÀI PHẠM VI: ${f}`);
export function soatConfig(diff) {
  const loi = [];
  for (const d of diff.split("\n")) {
    if (!/^[+-]/.test(d) || /^(\+\+\+|---)/.test(d)) continue;
    if (d.startsWith("-")) { loi.push("PB22 NGOÀI PHẠM VI: _acceptance/config.yaml khoá «dòng bị xoá»"); continue; }
    if (/^\+\s*(#.*)?$/.test(d)) continue;
    const m = /^\+\s+([A-Za-z0-9_]+):/.exec(d);
    if (!m || !/^pb22[a-z0-9_]*$/.test(m[1])) loi.push(`PB22 NGOÀI PHẠM VI: _acceptance/config.yaml khoá ${m ? m[1] : "«không đọc được»"}`);
  }
  return loi;
}
/** Chỗ sinh nhieu_ten không thu hẹp trong một tệp: gọi nhieuTen() trống, hằng NHIEU_TEN, hay câu HAVING count(DISTINCT seller_name) ngoài hàm mẫu. */
export function khongThuHep(tep, noi) {
  const loi = [];
  if (/\bnhieuTen\(\s*\)/.test(noi) || /\bNHIEU_TEN\b/.test(noi)) loi.push(`PB22 nhieu_ten không thu hẹp: ${tep}`);
  const mau = /const nhieuTen = \(them = ""\) => `nhieu_ten AS \(/.test(noi);
  if (!mau && /HAVING count\(DISTINCT seller_name\)/i.test(noi)) loi.push(`PB22 nhieu_ten không thu hẹp: ${tep}`);
  for (const m of noi.matchAll(/\bnhieuTen\(\s*"([^"]*)"\s*\)/g)) if (!/seller_ref (IN \(|= ANY \()/.test(m[1])) loi.push(`PB22 nhieu_ten không thu hẹp: ${tep}`);
  return loi;
}
const moiTep = (d) => readdirSync(d).flatMap((n) => { const p = path.join(d, n); return statSync(p).isDirectory() ? (n === "node_modules" ? [] : moiTep(p)) : /\.(ts|tsx|js|mjs)$/.test(n) ? [p] : []; });

const nen = git("merge-base", "HEAD", "origin/main").trim();
const tep = [...new Set([...git("diff", "--name-only", nen).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].filter(Boolean))];
const loi = [...soatTep(tep), ...soatConfig(git("diff", "-U0", nen, "--", "_acceptance/config.yaml"))];
let soNoi = 0;
for (const d of ["app/src", "data-api/src", "agent/src"]) for (const f of moiTep(path.join(ROOT, d))) {
  const noi = readFileSync(f, "utf8");
  if (/nhieu_ten|nhieuTen|count\(DISTINCT seller_name\)/i.test(noi)) soNoi++;
  loi.push(...khongThuHep(path.relative(ROOT, f), noi));
}
const op = readFileSync(path.join(ROOT, "app/src/lib/offers-public.ts"), "utf8");
const o = {
  "pha-db": soatTep([...tep, "app/src/lib/db.ts"]).includes("PB22 NGOÀI PHẠM VI: app/src/lib/db.ts"),
  "pha-trong": khongThuHep("x", `${op}\nconst _x = \`WITH \${nhieuTen()}\`;\n`).length > 0,
  "pha-tep-khac": khongThuHep("app/src/lib/khac.ts", "const q = `SELECT seller_ref FROM sale_offers GROUP BY seller_ref HAVING count(DISTINCT seller_name) >= 3`;")
    .includes("PB22 nhieu_ten không thu hẹp: app/src/lib/khac.ts"),
};
const hong = Object.entries(o).filter(([, d]) => !d).map(([k]) => k);
if (hong.length) { console.log(`pham-vi: thước không đỏ ở ${hong.join(", ")}`); process.exit(1); }
console.log(`chieu-do: ${Object.keys(o).join(", ")} — ba ô cấy đều ra đúng`);
if (loi.length) { for (const l of [...new Set(loi)]) console.log(l); console.log(`pham-vi: ${new Set(loi).size} vi phạm`); process.exit(1); }
console.log(`pham-vi: nền ${nen.slice(0, 9)}; ${tep.length} tệp đổi, chỉ offers-public.ts đổi trong mã app; db.ts không đổi; NHIEU_TEN không còn; ${soNoi} tệp sinh nhieu_ten trong app/src, data-api/src, agent/src đều thu hẹp`);
