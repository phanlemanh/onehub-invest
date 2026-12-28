#!/usr/bin/env node
// pham-vi.mjs — BT35 E6 (AC-5): tệp nhánh đổi so với chỗ rẽ khỏi main phải nằm trong danh sách ở §5 của bản thiết kế.
import { execFileSync } from "node:child_process";
import path from "node:path";

const KHO = path.resolve(import.meta.dirname, "../../..");
const SLUG = "them-buoc-cuoi-khong-hong-luot-cu";
const git = (...a) => execFileSync("git", ["-C", KHO, ...a], { encoding: "utf8" }).trim();
const MA = [/^pipeline\/so-luot-chay\/(?:gom|nap|job|job-theo-lich)\.mjs$/, /^pipeline\/scripts\/so-luot-chay(?:-moi-job)?-thuan\.test\.mjs$/,
  /^pipeline\/scripts\/so-luot-chay-them-buoc(?:-thuan)?\.test\.mjs$/, /^pipeline\/(?:CLAUDE\.md|test-nua\.json)$/];
const KEM = [new RegExp(`^_acceptance/${SLUG}/`), new RegExp(`^docs/superpowers/(?:specs|plans)/2026-12-27-${SLUG}(?:-design)?\\.md$`),
  /^docs\/plan\/lo-trinh\.json$/, /^docs\/ROADMAP\.md$/, /^docs\/ops\/nhat-ky-ap\//, /^(?:LO-TRINH\.html|PRODUCT-MAP\.md)$/];
const khop = (ds, t) => ds.some((r) => r.test(t));
function kiem(ds) {
  const ngoai = ds.filter((t) => !khop(MA, t) && !khop(KEM, t));
  if (ngoai.length) throw new Error(`BT35 ngoài vùng: ${ngoai.join(", ")}`);
  return ds.filter((t) => khop(MA, t));
}

try {
  let goc;
  for (const r of ["origin/main", "main", "9ea91f1cde34ba672dd706a63118e06d6c8e33a9"]) {
    try {
      goc = git("merge-base", "HEAD", r);
      break;
    } catch {
      // ref không có ở máy này: thử ref kế
    }
  }
  if (!goc) throw new Error("không tìm được chỗ rẽ khỏi main");
  const ds = [...new Set(`${git("diff", "--name-only", goc)}\n${git("ls-files", "-o", "--exclude-standard")}`.split("\n").filter(Boolean))].sort();
  const ma = kiem(ds);
  if (ma.length === 0) throw new Error("không tệp mã nào đổi: phép đo không có gì để soi");
  for (const la of ["db/migrations/187_x.sql", "app/src/lib/luot-chay-doc.ts", "scripts/cloud-sync.sh"]) {
    let cau = "";
    try {
      kiem([...ds, la]);
    } catch (e) {
      cau = e.message;
    }
    if (cau !== `BT35 ngoài vùng: ${la}`) throw new Error(`chiều đỏ lọt với ${la}: «${cau}»`);
  }
  console.log(ds.join("\n"));
  console.log(`BT35-AC-5 phạm vi đạt: ${ds.length} tệp đổi so với ${goc.slice(0, 9)}, ${ma.length} tệp mã, 0 ngoài vùng; ba tệp cấy ngoài vùng đều bị gọi tên`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
