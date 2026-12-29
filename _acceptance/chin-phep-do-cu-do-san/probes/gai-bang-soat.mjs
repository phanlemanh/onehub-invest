#!/usr/bin/env node
// gai-bang-soat.mjs — E8 (AC-6) của HT99: bảng soát tiến trình của phép 8 thiếu dòng nào thì phép 8 đỏ và nêu đúng tệp ấy.
// Bản chép tạm; không chạy lệnh nào trong bảng.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chay, cuoi, khoTam } from "./lib/kho-tam.mjs";

const HS = "_acceptance/thu-duoi-nhuong-luot-khong-dung-may-that";
const THIET_KE = "docs/superpowers/specs/2026-12-28-chin-phep-do-cu-do-san-design.md";
let hong = 0;
const kiem = (dk, dong, out = "") => { console.log(`${dk ? "đạt" : "HỎNG"} ${dong}`); if (!dk) { hong++; if (out) console.log(cuoi(out)); } };
const kho = khoTam("ht99-bang-");
try {
  const tep = join(kho.dir, HS, "soat-tien-trinh.md"), goc = readFileSync(tep, "utf8");
  const soat = () => chay("node", [`${HS}/probes/soat.mjs`], { cwd: kho.dir });
  const o = (l) => l.split("|").map((x) => x.trim()).filter(Boolean);
  const dongBang = (s) => s.split("\n").filter((l) => /^\| `/.test(l));
  // 14 dòng mới = dòng của bảng ở thiết kế §4
  const tk = readFileSync(join(kho.dir, THIET_KE), "utf8").split("## 4.")[1]?.split("\n## ")[0] ?? "";
  const moi = dongBang(tk).map((l) => ({ f: o(l)[0].replaceAll("`", ""), ket: o(l).at(-1) }));
  kiem(moi.length === 14, `thiết kế §4 có ${moi.length} dòng`);
  const dc = await soat();
  kiem(dc.ma === 0 && /SOAT OK/.test(dc.out), `đối chứng không sửa gì · thoát ${dc.ma}`, dc.out);
  const dem = new Map(); for (const l of dongBang(goc)) dem.set(o(l)[0], (dem.get(o(l)[0]) ?? 0) + 1);
  const trung = [...dem].filter(([, n]) => n > 1).map(([f]) => f);
  kiem(trung.length === 0, `mỗi tệp đúng một dòng (${dem.size} tệp)`, trung.join(", "));
  for (const { f, ket } of moi) {
    const d = dongBang(goc).find((l) => o(l)[0] === `\`${f}\``);
    kiem(!!d && o(d).at(-1) === ket, `kết luận «${ket}» khớp thiết kế: ${f}`);
    writeFileSync(tep, goc.split("\n").filter((l) => l !== d).join("\n"));
    const r = await soat();
    const thieu = [...r.out.matchAll(/^THIEU DONG (.+)$/gm)].map((m) => m[1]);
    kiem(r.ma !== 0 && thieu.length === 1 && thieu[0] === f, `bỏ dòng ${f} · thoát ${r.ma} · nêu đúng tệp`, r.out);
  }
  writeFileSync(tep, goc);
  const GIA = "scripts/ht99-tep-moi.sh";
  writeFileSync(join(kho.dir, GIA), "pgrep -f gi-do\n"); kho.git("add", GIA);
  const r = await soat();
  kiem(r.ma !== 0 && r.out.includes(`THIEU DONG ${GIA}`), `thêm tệp gọi pgrep · thoát ${r.ma} · nêu tệp mới`, r.out);
} finally { kho.xoa(); }
console.log(hong ? `BANG SOAT HONG (${hong})` : "BANG SOAT OK");
process.exit(hong ? 1 : 0);
