#!/usr/bin/env node
// ap.mjs — E7 của thu-duoi-s06-wrapper-mot-phien (ZC27): hồ sơ áp nạp bù đủ năm thứ (AGENTS.md «Ai quyết gì»), lệnh áp lọc
// theo sổ nạp airbnb_snapshots, ghi rõ không chạy trước chữ ký.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const doc = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../ap-nap-bu.md"), "utf8");
let loi = 0;
for (const m of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"]) {
  const re = new RegExp(`^## ${m}\\s*\\n+([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m");
  const k = doc.match(re);
  if (k && k[1].trim().length > 20) console.log(`co muc: ${m}`); else { console.log(`THIEU MUC ${m}`); loi++; }
}
const ap = (doc.match(/^## Lệnh áp[\s\S]*?(?=^## )/m) ?? [""])[0];
if (/airbnb_snapshots/.test(ap) && /NOT IN|NOT EXISTS|chưa có trong sổ/.test(ap)) console.log("lenh ap loc theo so nap airbnb_snapshots");
else { console.log("KHONG LOC SO NAP"); loi++; }
if (/[Kk]hông chạy trên máy thu trước chữ ký/.test(doc)) console.log("ghi ro: khong chay truoc chu ky"); else { console.log("THIEU RAO CHU KY"); loi++; }
console.log(loi ? `AP DO (${loi})` : "AP OK");
process.exit(loi ? 1 : 0);
