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
const khoiLenh = [...ap.matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1]).join("\n");
// lọc sổ nạp phải nằm TRONG khối lệnh: tra airbnb_snapshots theo id và chỉ nạp khi chưa có
if (/FROM airbnb_snapshots WHERE snapshot_id/.test(khoiLenh) && /if \[ "\$da" = "0" \]; then\s+node import-chotot\.mjs/.test(khoiLenh)) console.log("lenh ap loc theo so nap airbnb_snapshots");
else { console.log("KHONG LOC SO NAP"); loi++; }
// lỗi tra sổ hay lỗi nạp phải DỪNG kèm dòng lỗi, không được rơi vào nhánh «bỏ qua» (vòng 1 M5: `[ ] && nạp || echo bỏ qua` nuốt lỗi)
if (/&& node import-chotot\.mjs[^\n]*\|\| echo "bỏ qua/.test(khoiLenh)) { console.log("NUOT LOI NAP: lỗi nạp rơi vào nhánh bỏ qua"); loi++; }
else if ((khoiLenh.match(/\|\| \{ echo "❌[^"]*DỪNG[^"]*"; exit 1; \}/g) ?? []).length >= 2) console.log("loi tra so va loi nap deu dung vong");
else { console.log("THIEU DUNG KHI LOI"); loi++; }
const lui = (doc.match(/^## Cách lùi[\s\S]*?(?=^## )/m) ?? [""])[0];
const luiLenh = [...lui.matchAll(/```bash\n([\s\S]*?)```/g)].map((m) => m[1]).join("\n");
if (/pg_restore|--clean|TRUNCATE|DROP TABLE stg_chotot_ads|DROP TABLE airbnb_snapshots/.test(luiLenh)) { console.log("LUI DE CA BANG: cách lùi có lệnh đè hay xoá cả bảng dùng chung"); loi++; }
else if (/DELETE FROM airbnb_snapshots WHERE snapshot_id = ANY/.test(luiLenh) && /DELETE FROM stg_chotot_ads WHERE snapshot_id = ANY/.test(luiLenh)) console.log("cach lui co dich: chi id vua nap");
else { console.log("LUI KHONG CO DICH"); loi++; }
if (/[Kk]hông chạy trên máy thu trước chữ ký/.test(doc)) console.log("ghi ro: khong chay truoc chu ky"); else { console.log("THIEU RAO CHU KY"); loi++; }
console.log(loi ? `AP DO (${loi})` : "AP OK");
process.exit(loi ? 1 : 0);
