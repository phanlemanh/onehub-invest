#!/usr/bin/env node
// pham-vi.mjs — E3 của thu-duoi-s06-transform-khi-dung-som (ZC30): tệp đổi từ main efa86e070 tới HEAD (ngoài hồ sơ
// và tệp sinh) chỉ nằm trong vùng của hàng; mọi lối thoát giữa vòng vùng đi qua thoat_som; trap tín hiệu không gọi transform.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const GOC = "efa86e070ff0559079ae7b7cf56dcac592be755e";
const VUNG = new Set(["scripts/thu-duoi-s06.sh", "scripts/thu-duoi-s06.test.mjs"]);
const SINH = new Set(["PRODUCT-MAP.md", "LO-TRINH.html"]);
let loi = 0;
const tep = execFileSync("git", ["-C", ROOT, "diff", "--name-only", GOC, "HEAD"], { encoding: "utf8" }).split("\n").filter(Boolean);
const ngoai = tep.filter((f) => !VUNG.has(f) && !SINH.has(f) && !f.startsWith("_acceptance/"));
if (ngoai.length) { console.log(`PV-NGOAI-VUNG ${ngoai.length} tệp: ${ngoai.join(", ")}`); loi++; }
else console.log(`tệp đổi ngoài hồ sơ: ${tep.filter((f) => VUNG.has(f)).length}, đều trong vùng`);

const sh = readFileSync(join(ROOT, "scripts/thu-duoi-s06.sh"), "utf8").split("\n");
const vao = sh.findIndex((d) => /^for CITY in \$CITIES; do/.test(d));
const ra = sh.findIndex((d, i) => i > vao && /^done\b/.test(d));
const thoatTrong = sh.slice(vao, ra).map((d, i) => [vao + i + 1, d]).filter(([, d]) => /(^|[;{\s])exit\b/.test(d.replace(/#.*$/, "")));
if (vao < 0 || ra < 0) { console.log("PV-KHONG-THAY-VONG"); loi++; }
else if (thoatTrong.length) { console.log(`PV-EXIT-TRAN trong vòng vùng: dòng ${thoatTrong.map(([n]) => n).join(", ")}`); loi++; }
else console.log(`lối thoát qua thoat_som trong vòng vùng: ${sh.slice(vao, ra).filter((d) => /thoat_som /.test(d)).length}, exit trần 0`);
const trap = sh.find((d) => /^trap /.test(d)) || "";
if (/transform|thoat_som/.test(trap)) { console.log("PV-TRAP-GOI-TRANSFORM"); loi++; }
else console.log("trap TERM/INT không gọi transform");
console.log(loi ? `PHAM-VI-ZC30 DO (${loi})` : "PHAM-VI-ZC30 OK");
process.exit(loi ? 1 : 0);
