#!/usr/bin/env node
// ranh-gioi-hang.mjs — E11 (AC-8) của HT99: hàng chỉ đổi phép đo, evals.yaml, bảng soát, mục Notes và vật chấm của sáu hồ sơ; không đổi mã sản
// phẩm, lời tiêu chí hay chữ ký; mục Notes ghi mã quyết định và tiêu chí đo theo nghĩa mới.
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { khoangHang, SAU } from "./lib/khoang-hang.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const git = (...a) => execFileSync("git", ["-C", ROOT, ...a], { encoding: "utf8", maxBuffer: 1 << 28 });
const doc = (ref, p) => { try { return git("show", `${ref}:${p}`); } catch { return ""; } };
const SLUG = "chin-phep-do-cu-do-san", QD = "d-20261228T121914Z-10";
const sau = SAU.join("|");
const CHO_PHEP = [
  new RegExp(`^_acceptance/${SLUG}/`), new RegExp(`^docs/superpowers/(specs|plans)/[0-9-]+-${SLUG}(-design)?\\.md$`),
  /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/,
  new RegExp(`^_acceptance/(${sau})/(probes/|evidence/|evals\\.yaml$|contract\\.md$|evidence-report\\.md$|evidence-page\\.html$|run-log\\.jsonl$|usage-report\\.md$|review-findings\\.md$)`),
  /^_acceptance\/thu-duoi-nhuong-luot-khong-dung-may-that\/soat-tien-trinh\.md$/,
];
// Tiêu chí nay đo theo nghĩa mới, phải có tên trong Notes
const NGHIA_MOI = { "s06-thu-duoi-lich-va-chon-snapshot": ["AC-9", "AC-5"], "s06-thu-duoi-snapshot-hong-khong-chan": ["AC-8"] };
const CHU_KY = /^(\s*(?:- )?)(approved_by|approved_at|human_signoff|human_override|bypass_ack|gate1_skipped)\s*:.*$/gm;

/** Trả danh sách lỗi. `vat(slug, tep)` → { truoc, sau }. */
function xet(tep, vat) {
  const loi = tep.filter((f) => !CHO_PHEP.some((r) => r.test(f))).map((f) => `NGOAI PHAM VI ${f}`);
  for (const s of SAU) {
    const hd = vat(s, "contract.md"), bc = vat(s, "evidence-report.md");
    const tren = (x) => x.split(/^## Notes$/m)[0];
    if (!hd.truoc || tren(hd.truoc) !== tren(hd.sau)) loi.push(`DOI LOI TIEU CHI ${s}: contract.md khác ở ngoài mục Notes`);
    const ky = (x) => (x.match(CHU_KY) ?? []).join("\n");
    if (!ky(bc.truoc) || ky(bc.truoc) !== ky(bc.sau)) loi.push(`DOI CHU KY ${s}: evidence-report.md`);
    const ghi = (hd.sau.split(/^## Notes$/m)[1] ?? "").split("\n- ").find((m) => m.includes(QD)) ?? "";
    if (!ghi) loi.push(`THIEU GHI CHU ${s}: mục Notes không có ${QD}`);
    for (const ac of NGHIA_MOI[s] ?? []) if (!ghi.includes(ac)) loi.push(`THIEU GHI CHU ${s}: không nêu ${ac} nay đo theo nghĩa mới`);
  }
  return loi;
}
const { base, dau, daGop } = khoangHang(ROOT);
const tep = git("diff", "--name-only", base, dau).split("\n").filter(Boolean);
const vat = (s, t) => ({ truoc: doc(base, `_acceptance/${s}/${t}`), sau: doc(dau, `_acceptance/${s}/${t}`) });
console.log(`đã soát ${tep.length} tệp trong khoảng ${base.slice(0, 9)}..${dau.slice(0, 9)} (${daGop ? "commit gộp của hàng" : "nhánh chưa gộp"})`);
const loi = xet(tep, vat);
if (!tep.length) loi.push("KHOANG RONG: không có tệp nào để soát");
for (const l of loi) console.log(l);
// tự kiểm: ba lỗi giả phải bị bắt
const s0 = SAU[2];
const doiVat = (t, f) => (s, x) => { const v = vat(s, x); return s === s0 && x === t ? { ...v, sau: f(v.sau) } : v; };
const TU = [["thêm scripts/thu-duoi-s06.sh", [...tep, "scripts/thu-duoi-s06.sh"], vat, "NGOAI PHAM VI scripts/thu-duoi-s06.sh"],
  ["sửa một tiêu chí", tep, doiVat("contract.md", (x) => x.replace(/^- AC-1:/m, "- AC-1: (sửa)")), `DOI LOI TIEU CHI ${s0}`],
  ["sửa một chữ ký", tep, doiVat("evidence-report.md", (x) => x.replace(/^human_signoff:.*$/m, "human_signoff: nguoi khac")), `DOI CHU KY ${s0}`]];
for (const [ten, t, v, muon] of TU) {
  const bat = xet(t, v).some((l) => l.startsWith(muon));
  console.log(`tự kiểm: ${ten} → ${bat ? "bị bắt (đúng)" : "LỌT (hỏng)"}`);
  if (!bat) loi.push(`TU KIEM HONG: ${ten}`);
}
console.log(loi.length ? `RANH GIOI HANG DO (${loi.length})` : "RANH GIOI HANG OK");
process.exit(loi.length ? 1 : 0);
