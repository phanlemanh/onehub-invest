#!/usr/bin/env node
// thu-so-s06-trinh-duyet AC-3: không đặt env thì bộ thu số chạy ĐÚNG đường cũ.
// So truy vấn việc của nhánh (truyViec(0)) với truy vấn nguyên văn trong pipeline/thu-so-s06.mjs của
// origin/main (lấy bằng git show), và binary mặc định với hằng cũ; đọc cả chỗ gọi để chắc main() dùng hai hàm này.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
const goc = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const cu = execFileSync("git", ["show", "origin/main:pipeline/thu-so-s06.mjs"], { cwd: goc, encoding: "utf8" });
const m = /const q = `([\s\S]*?)`;/.exec(cu);
const binCu = /const CHROME_BIN = "([^"]+)"/.exec(cu);
const { truyViec, chonBinary, tuoiTinToiDa } = await import(join(goc, "pipeline/thu-so-s06.mjs"));
const moi = readFileSync(join(goc, "pipeline/thu-so-s06.mjs"), "utf8");
let loi = 0;
const kiem = (dk, msg) => { console.log((dk ? "ĐẠT  " : "HỎNG ") + msg); if (!dk) loi++; };
kiem(Boolean(m), "tìm được truy vấn cũ trên origin/main");
kiem(m && truyViec(0).text === m[1], "truyViec(0).text giống từng ký tự truy vấn cũ");
kiem(truyViec(0).values.length === 0, "không lọc thì không tham số");
kiem(Boolean(binCu) && chonBinary({}) === binCu[1], "chonBinary({}) = binary cũ");
kiem(tuoiTinToiDa({}) === 0, "không đặt S06_TIN_TRONG_NGAY → 0 (không lọc)");
kiem(/const CHROME_BIN = chonBinary\(process\.env\);/.test(moi), "main() lấy binary qua chonBinary");
kiem(/const q = truyViec\(ngay\);\s*const rows = \(await client\.query\(q\.text, q\.values\)\)\.rows;/.test(moi), "docViec chạy truyViec với tham số");
console.log(loi ? `DUONG CU HONG (${loi})` : "DUONG CU GIU NGUYEN");
process.exit(loi ? 1 : 0);
