#!/usr/bin/env node
// doi-chieu-0812.mjs — s01-bat-gia-khoi-dat-phong AC-10: cách đọc giá MỚI (readPrice) đọc lại đúng từng item của một
// bản thô thật ở máy thu (bản chi tiết ngày 08/12/2026 — bản cuối cùng còn mang giá ở pdpSections), so với cách đọc
// CŨ (mẫu chữ của priceOf lấy nguyên văn từ mã tại điểm chung với origin/main) và với cờ meta.hasPrice ghi lúc thu.
// CHỈ ĐỌC: không ghi vào thư mục snapshot, không DB, không nạp trang nguồn. Mã mới được biên dịch trong bản chép tạm.
//
//   node _acceptance/s01-bat-gia-khoi-dat-phong/probes/doi-chieu-0812.mjs      (khoảng 20–40 giây: một lần biên dịch)
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { banChep, bienDich, docGit, don, repo } from "./cay-tam.mjs";

const base = execFileSync("git", ["-C", repo, "merge-base", "HEAD", "origin/main"], { encoding: "utf8" }).trim();
/** Phần tên nguồn trong tên bộ thu — mọi đầu ra của phép đo đều thay bằng mã S01. */
const ID_GOC = (readdirSync(join(repo, "collector", "src", "collectors")).find((f) => f.endsWith("-listing.ts")) ?? "").slice(0, -"-listing.ts".length);
const im = (x) => String(x).split(ID_GOC).join("S01");
console.log(`mã cũ lấy tại điểm chung ${base.slice(0, 9)}`);

let doSo = 0;
const kiem = (nhan, dk, chiTiet) => {
  if (dk) console.log(`đạt: ${nhan} — ${chiTiet}`);
  else {
    console.log(`ĐỎ: ${nhan} — ${chiTiet}`);
    doSo++;
  }
};

// ---- 1. biên dịch mã mới trong bản chép rồi nạp hàm đọc giá (tên bộ thu lấy từ tên tệp đã biên dịch) ----
const t = banChep();
const bd = bienDich(t);
const tepBoThu = readdirSync(join(t, "collector", "dist", "collectors")).find((f) => f.endsWith("-listing.js"));
let boThuMoi = null;
if (bd.ok && tepBoThu) boThuMoi = await import(pathToFileURL(join(t, "collector", "dist", "collectors", tepBoThu)).href);
don(t);
// Không in tên tệp bộ thu (tên nguồn chỉ nằm trong đường dẫn mã, không in ra bằng chứng).
kiem("mã mới biên dịch được và xuất readPrice", Boolean(boThuMoi?.readPrice), bd.ok ? "tệp bộ thu *-listing.js đã biên dịch" : (bd.out.trim().split("\n")[0] ?? "không có tệp bộ thu").replace(ID_GOC, "S01"));
if (!boThuMoi?.readPrice) {
  console.log("DOI-CHIEU-0812 ĐỎ (1)");
  process.exit(1);
}
const ID_BO_THU = tepBoThu.replace(/\.js$/u, "");

// ---- 2. cách đọc cũ: mẫu chữ lấy NGUYÊN VĂN từ dòng «const m = s.match(…)/;» của mã cũ ----
const dongMau = docGit(base, `collector/src/collectors/${ID_BO_THU}.ts`).split("\n").find((l) => l.includes("const m = s.match("));
if (!dongMau) {
  console.log("ĐỎ: không tìm thấy mẫu chữ của priceOf trong mã cũ");
  process.exit(1);
}
// Mẫu chữ nằm giữa «s.match(/» và «/);» trên dòng đó.
const mauCu = new RegExp(dongMau.slice(dongMau.indexOf("s.match(/") + "s.match(/".length, dongMau.lastIndexOf("/);")));
const priceOfCu = (pdp) => {
  const m = String(JSON.stringify(pdp ?? null)).match(mauCu);
  return m ? m[1] : null;
};
console.log(im(`mẫu chữ cũ: ${mauCu.source}`));

// ---- 3. đọc bản thô (chỉ đọc) ----
const GOC = join(homedir(), "dev", "onehub-invest", "collector", "snapshots", "hanoi");
const thuMuc = readdirSync(GOC).filter((d) => d.startsWith(`hanoi__${ID_BO_THU}__2026-12-08T`)).sort();
kiem("tìm đúng một bản chi tiết ngày 08/12/2026 ở máy thu", thuMuc.length === 1, `${thuMuc.length} bản`);
if (thuMuc.length !== 1) process.exit(1);
const SNAP = join(GOC, thuMuc[0]);
const chuKi = () =>
  readdirSync(SNAP)
    .sort()
    .map((f) => `${f}:${statSync(join(SNAP, f)).size}:${statSync(join(SNAP, f)).mtimeMs}`)
    .join("|");
const kiemTruoc = chuKi();

const items = [];
for (const f of readdirSync(SNAP).filter((x) => x.startsWith("items-")).sort()) {
  items.push(...JSON.parse(gunzipSync(readFileSync(join(SNAP, f))).toString("utf8")));
}
const docCu = items.map((it) => priceOfCu(it?.payload?.pdpSections));
const docMoi = items.map((it) => boThuMoi.readPrice(it?.payload?.pdpSections));
const soCo = items.filter((it) => it?.meta?.hasPrice === true).length;
const soCu = docCu.filter((x) => x !== null).length;
const soMoi = docMoi.filter((x) => x !== null).length;
console.log(`bản thô: ${items.length} item · cờ meta.hasPrice lúc thu: ${soCo} · cách cũ đọc được giá: ${soCu} · cách mới đọc được giá: ${soMoi}`);

const lech = items.map((it, i) => ({ id: it.sourceId, cu: docCu[i], moi: docMoi[i]?.price ?? null })).filter((x) => x.cu !== x.moi);
kiem(
  "mọi item: giá đọc bằng cách mới bằng giá đọc bằng cách cũ (hoặc cùng rỗng)",
  lech.length === 0,
  `${items.length} item so sánh, ${lech.length} item lệch${lech.length ? `: ${lech.slice(0, 3).map((x) => `${x.id} cũ=${JSON.stringify(x.cu)} mới=${JSON.stringify(x.moi)}`).join("; ")}` : ""}`,
);
kiem(
  "item có cờ meta.hasPrice lúc thu: cả hai cách đều đọc lại được giá; item không có cờ: cả hai đều rỗng",
  items.every((_, i) => (docCu[i] !== null) === (items[i]?.meta?.hasPrice === true) && (docMoi[i] !== null) === (items[i]?.meta?.hasPrice === true)),
  `${soCo} item có cờ, ${soCu} / ${soMoi} item đọc được giá theo cách cũ / mới`,
);
kiem(
  "nguồn của giá ở bản này là pdpSections; không item nào bị gán nhầm nguồn bookIt",
  docMoi.every((x) => x === null || x.from === "pdpSections"),
  `${docMoi.filter((x) => x?.from === "pdpSections").length} item nguồn pdpSections, ${docMoi.filter((x) => x?.from === "bookIt").length} item nguồn bookIt`,
);
kiem("chỉ đọc: thư mục bản thô không đổi sau phép đo (tên, cỡ, mtime từng tệp)", kiemTruoc === chuKi(), `${readdirSync(SNAP).length} tệp`);
console.log(doSo ? `DOI-CHIEU-0812 ĐỎ (${doSo})` : "DOI-CHIEU-0812 OK");
process.exit(doSo ? 1 : 0);
