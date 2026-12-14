// gt4-nhan-nen.ts — GT4 AC-1 (E1b): `node --import tsx scripts/gt4-nhan-nen.ts --kiem` — kiểm 120 nhãn audit ở kho riêng
// theo băm và số đếm trong kho, in số gộp nhầm / tách nhầm. Thoát 0 khớp · 1 lệch · 2 thiếu tệp riêng (BLOCKED).
import { readFileSync } from "node:fs";
import { kiemNen, TEP_BAM, thuMucNhanRieng, type BamNen } from "../src/enrich/gom-mu-s03/nen.js";

if (!process.argv.includes("--kiem")) {
  console.error("dùng: gt4-nhan-nen.ts --kiem");
  process.exit(2);
}
const bam = JSON.parse(readFileSync(TEP_BAM, "utf8")) as BamNen;
const r = kiemNen(thuMucNhanRieng(process.cwd()), bam);
for (const d of r.dong) (r.ma === 0 ? console.log : console.error)(d);
process.exit(r.ma);
