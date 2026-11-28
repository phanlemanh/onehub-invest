#!/usr/bin/env node
// hop-dong-co.mjs — E1b của thu-duoi-s06-wrapper-mot-phien (ZC27): hai cờ wrapper truyền cho bộ thu (--mot-lan,
// --thoi-gian 5) có thật trong bộ đọc đối số của pipeline/collect-s06-duoi.mjs và đổ vào đúng tham số vòng lặp
// (motLan, thoiGianPhut); mặc định thoiGianPhut = 1440 của bộ thu còn nguyên. Tự kiểm: một cờ bịa phải bị báo không có.
import { readFileSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const wr = readFileSync(join(ROOT, "scripts/thu-duoi-s06.sh"), "utf8");
const bt = readFileSync(join(ROOT, "pipeline/collect-s06-duoi.mjs"), "utf8");
const docDoiSo = (bt.match(/function docDoiSo\(argv\) \{[\s\S]*?\n\}/) ?? [""])[0];
let loi = 0;
const goi = (wr.match(/collect-s06-duoi\.mjs"[^\n]*(?:\\\n[^\n]*)*/) ?? [""])[0];
const co = ["--mot-lan", "--thoi-gian 5"].filter((c) => goi.includes(c));
console.log(`wrapper truyen: ${co.join(" ") || "(khong co co mot phien)"}`);
if (co.length !== 2) { console.log("CO LA: wrapper không truyền đủ --mot-lan và --thoi-gian 5"); loi++; }
const coThat = (c) => new RegExp(`["']${c}["']`).test(docDoiSo);
if (!docDoiSo) { console.log("CO LA: không tìm thấy docDoiSo trong bộ thu"); loi++; }
if (coThat("--mot-lan") && /motLan:\s*argv\.includes\("--mot-lan"\)/.test(docDoiSo)) console.log("bo thu doc --mot-lan: motLan");
else { console.log("CO LA: bộ thu không đọc --mot-lan thành motLan"); loi++; }
if (/thoiGianPhut:\s*so\("--thoi-gian",\s*1440\)/.test(docDoiSo)) console.log("bo thu doc --thoi-gian: thoiGianPhut");
else { console.log("CO LA: bộ thu không đọc --thoi-gian thành thoiGianPhut"); loi++; }
if (/thoiGianPhut = 1440/.test(bt) && /so\("--thoi-gian",\s*1440\)/.test(bt)) console.log("mac dinh bo thu: thoiGianPhut = 1440 (khong doi)");
else { console.log("DOI MAC DINH: mặc định 1440 của bộ thu đã đổi"); loi++; }
// vòng lặp thật của chayDoi: nhánh motLan thoát TRƯỚC lệnh chờ nhịp (không ngủ nốt 5 phút)
const than = (bt.match(/export async function chayDoi\([\s\S]*?\n\}\n/) ?? [""])[0];
const iMot = than.indexOf("if (motLan) break;"), iNgu = than.indexOf("await sleep(cho)");
if (iMot > 0 && iNgu > 0 && iMot < iNgu) console.log("vong lap that: motLan thoat truoc khi cho nhip");
else { console.log(`MOT LAN SAU NGU: motLan ở ${iMot}, chờ nhịp ở ${iNgu}`); loi++; }
// ca test của chính bộ thu: chayDoi THẬT với motLan: true (DB, nguồn giả) → đúng một phiên, một snapshot
import("node:child_process").then(() => {});
const { spawnSync } = await import("node:child_process");
const ca = spawnSync(process.execPath, ["--test", "--test-name-pattern=^một lượt: qua cổng", join(ROOT, "pipeline/scripts/collect-s06-duoi.test.mjs")], { encoding: "utf8", timeout: 120_000 });
if (ca.status === 0 && /ℹ pass 1\b/.test(ca.stdout) && /ℹ fail 0/.test(ca.stdout)) console.log("ca bo thu motLan: 1 phien · 1 snapshot (chayDoi that, I/O gia)");
else { console.log(`CA BO THU DO: thoát ${ca.status}\n${ca.stdout.slice(-400)}`); loi++; }
const tu = coThat("--khong-co-that") ? "LOT" : "BAT";
console.log(`tu kiem: co --khong-co-that → ${tu === "BAT" ? "KHONG CO (dung)" : "CO (hong)"}`);
if (tu !== "BAT") { console.log("TU KIEM HONG"); loi++; }
console.log(loi ? `HOP-DONG-CO DO (${loi})` : "HOP-DONG-CO OK");
process.exit(loi ? 1 : 0);
