#!/usr/bin/env node
// rao.mjs — mot-cua-goi-model E9 (AC-9): thước số 2 = 0 và số 4 không vượt mốc 20 trên cây hiện tại; mã cửa không mang chữ
// lĩnh vực. Chiều đỏ cùng thước: đo cây mốc af3d7627c (main lúc cắt nhánh, worktree tạm) phải ra số 2 = 2.
//   node _acceptance/mot-cua-goi-model/probes/rao.mjs [--doi-chung]
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SO4_MOC = 20;
const MOC_SHA = "af3d7627cf0f0e004d57543c7310d3676a59756d";
const TEP_CUA = ["agent/src/runtime/cua.ts", "agent/src/runtime/cua-dong.ts", "pipeline/lib/cua-agent.mjs"];
const CAM = /sale_offer|listing|stg_|eval_label|propert|building|unit_number|\bcăn\b|\btoà\b|\btòa\b|phường|\bS0\d\b|ai_calls_/i;

const doSo = (goc) => {
  const j = JSON.parse(execFileSync("node", [path.join(ROOT, "scripts/ranh-gioi/sau-so.mjs"), "--json", ...(goc ? ["--goc", goc] : [])], { cwd: ROOT, encoding: "utf8" }));
  return Object.fromEntries(j.so.map((s) => [s.so, s.gia_tri]));
};

const loi = [];
const so = doSo(null);
console.log(`cây hiện tại: số 2 = ${so[2]} · số 4 = ${so[4]}`);
if (so[2] !== 0) loi.push(`SO 2 = ${so[2]} != 0`);
if (!(Number(so[4]) <= SO4_MOC)) loi.push(`SO 4 = ${so[4]} > moc ${SO4_MOC}`);
/** Dòng mã (bỏ chú thích) chứa chữ lĩnh vực → mỗi chỗ một chuỗi «CHU LINH VUC <tệp>:<dòng> «chữ»». */
const quetChu = (ten, chu) => {
  const ra = [];
  chu.split("\n").forEach((d, i) => {
    const ma = d.replace(/\/\/.*$/, "").replace(/^\s*\*.*$/, "").replace(/\/\*.*?\*\//g, "");
    const m = ma.match(CAM);
    if (m) ra.push(`CHU LINH VUC ${ten}:${i + 1} «${m[0]}»`);
  });
  return ra;
};
for (const t of TEP_CUA) loi.push(...quetChu(t, readFileSync(path.join(ROOT, t), "utf8")));
if (process.argv.includes("--doi-chung")) {
  // Chiều đỏ của bộ quét chữ: mỗi tệp cửa, cấy một dòng mã mang một chữ cấm vào bản trong bộ nhớ → phải ra đúng một dòng gọi tên
  // tệp và chữ; cấy cùng chữ trong chú thích → không dòng nào (bộ quét đọc mã, không đọc chú thích).
  for (const t of TEP_CUA) {
    const goc = readFileSync(path.join(ROOT, t), "utf8");
    const cay = quetChu(t, `${goc}\nconst bang = "sale_offer_records";\n`);
    const tenDong = goc.split("\n").length + 1;
    if (cay.length !== 1 || cay[0] !== `CHU LINH VUC ${t}:${tenDong} «sale_offer»`) loi.push(`DOI CHUNG CHU: cay vao ${t} khong bi bat dung (${cay.join(" | ") || "0 dong"})`);
    if (quetChu(t, `${goc}\n// sale_offer_records chỉ trong chú thích\n`).length !== 0) loi.push(`DOI CHUNG CHU: chu thich trong ${t} bi bat nham`);
  }
  console.log(`đối chứng chữ: ${TEP_CUA.length} tệp cấy chữ cấm đều bị bắt, chú thích không bị bắt`);
  const tam = mkdtempSync(path.join(tmpdir(), "rao-bt9-"));
  try {
    execFileSync("git", ["worktree", "add", "--detach", tam, MOC_SHA], { cwd: ROOT, stdio: "ignore" });
    const s0 = doSo(tam);
    console.log(`đối chứng mốc: số 2 = ${s0[2]}`);
    if (s0[2] !== 2) loi.push(`DOI CHUNG: moc so 2 = ${s0[2]} != 2 — thuoc khong do dung cho`);
  } finally {
    try { execFileSync("git", ["worktree", "remove", "--force", tam], { cwd: ROOT, stdio: "ignore" }); } catch { rmSync(tam, { recursive: true, force: true }); }
  }
}
if (loi.length) { for (const x of loi) console.error(x); process.exit(1); }
console.log("rao: đạt");
