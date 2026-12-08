#!/usr/bin/env node
// pham-vi.mjs — E3 của thu-duoi-s06-transform-khi-dung-som (ZC30): tệp nhánh đổi so với main (diff ba chấm từ merge-base, ngoài hồ sơ
// và tệp sinh) chỉ nằm trong vùng của hàng; mọi lối thoát giữa vòng vùng đi qua thoat_som; trap tín hiệu không gọi transform.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
// Gốc so = merge-base với main (lượt chấm 1: gốc cố định efa86e070 đếm cả 202 tệp main kéo vào khi nhánh lấy main).
const nhanhChinh = ["origin/main", "main"].find((r) => { try { execFileSync("git", ["-C", ROOT, "rev-parse", "--verify", "-q", r], { stdio: "ignore" }); return true; } catch { return false; } });
const GOC = execFileSync("git", ["-C", ROOT, "merge-base", nhanhChinh, "HEAD"], { encoding: "utf8" }).trim();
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
// Xét MỌI dòng trap bắt TERM hoặc INT (lượt chấm 1: chỉ đọc dòng trap đầu — trap EXIT — nên vế này không có chiều đỏ).
const laTrapTin = (d) => /^\s*trap\s.*\b(TERM|INT)\b/.test(d);
const goiTransform = (d) => /transform|thoat_som/.test(d.replace(/#.*$/, ""));
const trapTin = sh.filter(laTrapTin);
// Đối chứng: phép kiểm phải bắt được một trap TERM/INT gọi thoat_som, và không nhận nhầm trap EXIT.
const tuKiem = laTrapTin("trap 'thoat_som 1' TERM INT") && goiTransform("trap 'thoat_som 1' TERM INT") && !laTrapTin("trap 'rm -rf \"$KHOA\"' EXIT");
if (!tuKiem) { console.log("PV-TU-KIEM-TRAP-HONG"); loi++; }
if (!trapTin.length) { console.log("PV-KHONG-THAY-TRAP-TERM-INT"); loi++; }
else if (trapTin.some(goiTransform)) { console.log("PV-TRAP-GOI-TRANSFORM"); loi++; }
else console.log(`trap TERM/INT không gọi transform (${trapTin.length} dòng trap TERM/INT, tự kiểm bản phá: đỏ đúng)`);
console.log(loi ? `PHAM-VI-ZC30 DO (${loi})` : "PHAM-VI-ZC30 OK");
process.exit(loi ? 1 : 0);
