#!/usr/bin/env node
// so-hai-moc.mjs <a.json> <b.json> — so hai kết quả của sau-so.mjs (--json hoặc moc-nen.json): sáu giá trị và bốn danh sách
// (số 2, 3, 6 theo tệp; số 4 theo «tệp:dòng → đích»). Khớp → «ĐẠT»; lệch → «LỆCH số N» cho từng số, thoát 1.
import { readFileSync } from "node:fs";
const [a, b] = process.argv.slice(2).map((p) => JSON.parse(readFileSync(p, "utf8")));
const lech = new Set();
a.so.forEach((h, i) => { if (JSON.stringify(h.gia_tri) !== JSON.stringify(b.so[i]?.gia_tri)) lech.add(h.so); });
const ds = { 2: (k) => k.chi_tiet.so_2, 3: (k) => k.chi_tiet.so_3, 4: (k) => k.chi_tiet.so_4.map((x) => `${x.tep}:${x.dong} → ${x.dich}`), 6: (k) => k.chi_tiet.so_6 };
for (const [so, lay] of Object.entries(ds)) if (JSON.stringify(lay(a)) !== JSON.stringify(lay(b))) lech.add(Number(so));
for (const k of ["so_4_test", "so_4_chi_kieu"]) if (a.chi_tiet[k] !== b.chi_tiet[k]) lech.add(4);
if (lech.size === 0) { console.log("ĐẠT trùng sáu số và bốn danh sách"); process.exit(0); }
for (const so of [...lech].sort()) console.log(`LỆCH số ${so}`);
process.exit(1);
