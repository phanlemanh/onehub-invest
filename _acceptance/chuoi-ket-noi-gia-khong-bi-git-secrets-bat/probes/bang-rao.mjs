#!/usr/bin/env node
// E4 (AC-4): bảng 5 ô của ca TRMA-AC-5 (app/tests/tin-rao-doi-chieu-mot-anh.test.tsx) giữ nguyên sau khi hai ô ghép lúc chạy.
//  1. Năm ca TRMA xanh trên cụm dùng một lần (0 đỏ, 0 bỏ qua).
//  2. Bảng đọc từ git show 798a7c734 và bảng của cây này, cả hai tính lúc chạy: năm giá trị và năm kết quả mong bằng nhau từng ô;
//     kết quả thật của lyDoDbThu (chính hàm rào của app) bằng kết quả mong.
//  3. Chiều đỏ: vòng so là một hàm nhận rào làm tham số — rào luôn trả false thì đỏ; một ô bị sửa một ký tự thì đỏ.
// Không in địa chỉ, chỉ số ô.
// Chỉ chạy dưới cụm dùng một lần:
//   bash db/db-thu.sh oneinvest_suite_ht50b --chay-trong node _acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/bang-rao.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const APP = path.join(ROOT, "app");
const GOC = "798a7c734";
const TEP = "app/tests/tin-rao-doi-chieu-mot-anh.test.tsx";

function loi(msg) {
  console.log(`E4 FAIL — ${msg}`);
  process.exit(1);
}

/** Dựng bảng từ mã nguồn của ca TRMA-AC-5: lấy dòng CHAN, dbGia (nếu có) và khối BANG, bỏ chú thích kiểu, tính bằng JS. */
function dungBang(nguon, nhan) {
  const dong = nguon.split("\n");
  const i = dong.findIndex((l) => l.includes("const BANG"));
  if (i < 0) loi(`${nhan}: không thấy khối BANG`);
  const j = dong.findIndex((l, k) => k > i && /^ {2}\]$/.test(l));
  if (j < 0) loi(`${nhan}: không thấy chỗ đóng khối BANG`);
  const truoc = dong.slice(Math.max(0, i - 6), i).filter((l) => /const (CHAN|dbGia) =/.test(l));
  if (!truoc.some((l) => l.includes("const CHAN ="))) loi(`${nhan}: không thấy dòng CHAN`);
  const than = [...truoc, ...dong.slice(i, j + 1)].join("\n")
    .replace(/: \[string, false \| string\]\[\]/, "")
    .replace(/\(sau: string\)/, "(sau)");
  const bang = new Function(`${than}\nreturn BANG;`)();
  if (!Array.isArray(bang) || bang.length !== 5) loi(`${nhan}: bảng không đủ 5 ô`);
  return bang;
}

/** Vòng so: giá trị và kết quả mong của `bang` với `goc`; kết quả của `rao` với kết quả mong. Trả các ô lệch (chỉ số). */
function soBang(bang, goc, rao) {
  const lech = [];
  bang.forEach(([url, mong], k) => {
    if (url !== goc[k][0]) lech.push(`ô ${k + 1}: giá trị khác bảng ${GOC}`);
    if (mong !== goc[k][1]) lech.push(`ô ${k + 1}: kết quả mong khác bảng ${GOC}`);
    if (rao(url) !== mong) lech.push(`ô ${k + 1}: rào trả khác kết quả mong`);
  });
  return lech;
}

function main() {
  const url = process.env.DATABASE_URL ?? "";
  if (!process.env.DB_THU_CONTAINER || !/\/oneinvest_suite_[a-z0-9_]+$/.test(url)) {
    loi("chỉ chạy dưới bash db/db-thu.sh oneinvest_suite_ht50b --chay-trong (cụm dùng một lần)");
  }

  // 1. Năm ca TRMA xanh.
  const r = spawnSync(process.execPath, ["--import", "tsx", "--test", "--test-reporter=tap", "--test-name-pattern=^TRMA-", "tests/tin-rao-doi-chieu-mot-anh.test.tsx"],
    { cwd: APP, env: process.env, encoding: "utf8", maxBuffer: 1 << 28, timeout: 20 * 60_000 });
  const ra = r.stdout ?? "";
  const so = (k) => Number(ra.match(new RegExp(`^# ${k} (\\d+)`, "m"))?.[1] ?? NaN);
  const xanh = [...ra.matchAll(/^ok \d+ - (TRMA-AC-\d)/gm)].map((m) => m[1]);
  console.log(`1. ca TRMA: ${xanh.length} xanh (${xanh.join(", ")}), đỏ ${so("fail")}, bỏ qua ${so("skipped")}`);
  if (xanh.length !== 5 || so("fail") !== 0 || so("skipped") !== 0) loi("năm ca TRMA phải xanh, chạy thật");

  // 2. Bảng gốc và bảng của cây này.
  const goc = dungBang(execFileSync("git", ["-C", ROOT, "show", `${GOC}:${TEP}`], { encoding: "utf8" }), GOC);
  const nay = dungBang(readFileSync(path.join(ROOT, TEP), "utf8"), "cây này");
  const k = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e",
    "import { lyDoDbThu } from './tests/helpers/doi-chieu-dem.ts'; const u = JSON.parse(process.env.CKNG_URLS); console.log(JSON.stringify(u.map((x) => lyDoDbThu(x))));"],
    { cwd: APP, env: { ...process.env, CKNG_URLS: JSON.stringify(nay.map((x) => x[0])) }, encoding: "utf8", timeout: 120_000 });
  let ketQua;
  try { ketQua = JSON.parse(k.stdout.trim().split("\n").at(-1)); } catch { loi(`không gọi được lyDoDbThu: ${k.stderr.trim().split("\n").at(-1)}`); }
  const raoThat = (u) => ketQua[nay.findIndex((x) => x[0] === u)];
  const lech = soBang(nay, goc, raoThat);
  console.log(`2. năm giá trị, năm kết quả mong bằng bảng ${GOC} từng ô; lyDoDbThu trả đúng kết quả mong: ${lech.length ? lech.join("; ") : "khớp 5/5"}`);
  if (lech.length) loi("bảng lệch");

  // 3. Chiều đỏ.
  const raoSai = soBang(nay, goc, () => false);
  console.log(`3a. rào luôn trả false: ${raoSai.length} ô lệch`);
  if (!raoSai.length) loi("rào luôn trả false mà vòng so không đỏ");
  const sua = nay.map(([u, m]) => [u, m]);
  sua[1][0] = sua[1][0].replace("5433", "5434");
  const motKyTu = soBang(sua, goc, raoThat);
  console.log(`3b. ô 2 sửa một ký tự: ${motKyTu.length} ô lệch`);
  if (sua[1][0] === nay[1][0] || !motKyTu.length) loi("sửa một ký tự mà vòng so không đỏ");

  console.log("E4 OK");
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { loi(e?.stack ?? String(e)); }
}
