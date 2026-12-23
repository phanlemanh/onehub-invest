#!/usr/bin/env node
// PB43 E11: tệp đổi từ merge-base với origin/main (kể cả cây làm việc) chỉ thuộc vùng AC-10 khai. Chiều đỏ cấy vào danh sách, không ghi tệp.
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SLUG = "so-nha-khong-ra-ngoai";
const VUNG = [
  /^data-api\/src\/lib\/ten-duong\.ts$/, /^data-api\/src\/routes\/listings\.ts$/, /^data-api\/src\/contract\/listing\.ts$/, /^data-api\/README\.md$/, /^data-api\/test\//,
  /^app\/src\/lib\/(?:ten-duong|offers-public)\.ts$/, /^app\/tests\//, new RegExp(`^_acceptance/${SLUG}/`),
  new RegExp(`^docs/superpowers/(?:specs|plans)/\\d{4}-\\d{2}-\\d{2}-${SLUG}(?:-design)?\\.md$`), /^docs\/plan\/lo-trinh\.json$/, /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/,
];
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" }).trim();
const goc = git("merge-base", "HEAD", "origin/main");
let sai = 0;
const kiem = (ok, m) => { console.log(`${ok ? "ok  " : "FAIL"} ${m}`); if (!ok) sai++; };
const doi = [...new Set([...git("diff", "--no-renames", "--name-only", goc).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")].filter(Boolean))].sort();
const ngoai = (ds) => ds.filter((f) => !VUNG.some((re) => re.test(f)));
console.log(`# merge-base ${goc.slice(0, 8)} · ${doi.length} tệp đổi`);
kiem(ngoai(doi).length === 0, `chỉ chạm vùng của hàng${ngoai(doi).length ? ` — ngoài vùng: ${ngoai(doi).join(", ")}` : ""}`);
const cay = ngoai([...doi, "pipeline/sync-cloud.mjs"]);
kiem(cay.includes("pipeline/sync-cloud.mjs"), `CHIEU DO VUNG: ${cay.join(", ")}`);
// Lộ trình: chỉ thêm một hàng PB43, không đổi hàng nào khác.
const hang = (ref) => { const m = new Map(); const di = (x) => { if (Array.isArray(x)) x.forEach(di); else if (x && typeof x === "object") { if (x.ma && x.cau_giao) m.set(x.ma, JSON.stringify(x)); Object.values(x).forEach(di); } }; di(JSON.parse(ref)); return m; };
const truoc = hang(git("show", `${goc}:docs/plan/lo-trinh.json`)), sau = hang(execFileSync("cat", [path.join(ROOT, "docs/plan/lo-trinh.json")], { encoding: "utf8" }));
const lech = [...new Set([...truoc.keys(), ...sau.keys()])].filter((k) => truoc.get(k) !== sau.get(k));
kiem(lech.every((k) => k === "PB43"), `lo-trinh.json chỉ đổi hàng PB43${lech.length ? ` (đổi: ${lech.join(", ")})` : ""}`);
console.log(sai ? `PHAM VI FAIL ${sai}` : "PHAM VI PASS");
process.exit(sai ? 1 : 0);
