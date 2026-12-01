#!/usr/bin/env node
// label-nhap-ghep-chan-doan.mjs — va-nhap-ghep-luu-dang-tra-loi AC-6: bản tóm KHÔNG CHỮ của tệp --ghi-dang và thước kiểm bằng chứng.
//   node pipeline/scripts/label-nhap-ghep-chan-doan.mjs --tom <vào.jsonl> <ra.jsonl>   bỏ chữ trả lời (dau, cuoi, text); dòng chưa
//        có `dang` (tệp đo trước của phiên, có stop + text) thì xếp dạng bằng dangTraLoi của lệnh
//   node pipeline/scripts/label-nhap-ghep-chan-doan.mjs --dem <tệp.jsonl>               in số theo dạng (JSON)
//   node pipeline/scripts/label-nhap-ghep-chan-doan.mjs --kiem <thư mục evidence>      đếm lại dang-sau.jsonl, so bảng chan-doan.md
// Ngưỡng --kiem: từng dạng và tổng khớp cột «Sau» của bảng; object ≥ 95% số lời gọi; cat-max-tokens = 0; không dòng nào mang chữ;
// dòng đầu có sha là tổ tiên của HEAD, max_token_ra = 8000; mỗi lời gọi out ≤ 8000. Sai một ngưỡng → thoát 1, in tên ngưỡng.
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { DANG, MAX_TOKEN_RA, dangTraLoi } from "../label-nhap-ghep.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const THU_TU = [...DANG, "loi-goi"];
const CHU = ["dau", "cuoi", "text"];
const docJsonl = (f) => readFileSync(f, "utf8").split("\n").filter((x) => x.trim()).map((x) => JSON.parse(x));

export function dem(dong) {
  const d = {};
  for (const x of dong.filter((y) => !y.dau || y.dau !== true)) d[x.dang] = (d[x.dang] ?? 0) + 1;
  return d;
}

function tom(vao, ra) {
  const out = docJsonl(vao).map((x) => {
    if (x.dau === true) return x;
    const y = { ...x };
    if (!y.dang) y.dang = y.ok === false && y.stop === null ? "loi-goi" : dangTraLoi({ text: y.text, stop: y.stop }).dang;
    for (const k of CHU) delete y[k];
    if (y.out === undefined && y.out_tok !== undefined) { y.out = y.out_tok; delete y.out_tok; }
    if (y.ky_tu === undefined && y.len !== undefined) { y.ky_tu = y.len; delete y.len; }
    return y;
  });
  writeFileSync(ra, out.map((x) => JSON.stringify(x)).join("\n") + "\n");
  return dem(out);
}

/** Cột «Sau» của bảng `| dạng | trước | sau |` trong chan-doan.md. */
function bangSau(md) {
  const sau = {};
  for (const line of md.split("\n")) {
    const m = line.match(/^\|\s*([a-z-]+|tổng)\s*\|\s*[^|]*\|\s*(\d+)\s*\|/u);
    if (m && (THU_TU.includes(m[1]) || m[1] === "tổng")) sau[m[1]] = Number(m[2]);
  }
  return sau;
}

export function kiem(dir) {
  const loi = [];
  const dong = docJsonl(path.join(dir, "dang-sau.jsonl"));
  const dau = dong[0];
  const goi = dong.slice(1);
  if (!dau || dau.dau !== true) loi.push("THIEU DONG DAU (sha, max_token_ra)");
  else {
    if (dau.max_token_ra !== MAX_TOKEN_RA) loi.push(`MAX_TOKEN_RA dong dau ${dau.max_token_ra} != ${MAX_TOKEN_RA}`);
    try { execFileSync("git", ["merge-base", "--is-ancestor", String(dau.sha), "HEAD"], { cwd: ROOT, stdio: "pipe" }); }
    catch { loi.push(`SHA KHONG THUOC NHANH: ${dau.sha}`); }
  }
  const d = dem(goi);
  const b = bangSau(readFileSync(path.join(dir, "chan-doan.md"), "utf8"));
  for (const k of THU_TU) if ((b[k] ?? 0) !== (d[k] ?? 0)) loi.push(`LECH ${k}: bang ${b[k] ?? 0} != dem ${d[k] ?? 0}`);
  if ((b["tổng"] ?? -1) !== goi.length) loi.push(`LECH tong: bang ${b["tổng"]} != dem ${goi.length}`);
  if (d["cat-max-tokens"]) loi.push(`CON cat-max-tokens: ${d["cat-max-tokens"]}`);
  if ((d.object ?? 0) * 100 < goi.length * 95) loi.push(`DUOI NGUONG object ${d.object ?? 0}/${goi.length} (< 95%)`);
  for (const x of goi) {
    for (const k of CHU) if (k in x) loi.push(`CO CHU item ${x.item_id}: ${k}`);
    if (typeof x.out === "number" && x.out > MAX_TOKEN_RA) loi.push(`OUT VUOT TRAN item ${x.item_id}: ${x.out}`);
  }
  return loi;
}

const isMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const [lenh, a, b] = process.argv.slice(2);
  if (lenh === "--tom" && a && b) console.log(JSON.stringify(tom(a, b)));
  else if (lenh === "--dem" && a) console.log(JSON.stringify(dem(docJsonl(a))));
  else if (lenh === "--kiem" && a) {
    const loi = kiem(a);
    if (loi.length) { for (const x of loi) console.error(x); process.exit(1); }
  } else { console.error("dùng: --tom <vào> <ra> | --dem <tệp> | --kiem <thư mục>"); process.exit(2); }
}
