// the-cham.mts — GT9 E11 (AC-11): trang chấm gọn cho Mạnh, chỉ các tin cần người xem — tin có trường nháp lệch và tin phải đọc
// lại sau lỗi JSON — không bắt xem cả 100 tin. Đọc mau-do-dung.csv, dựng thẻ từng tin bằng docTheTheoPost (cùng đường đọc gộp), ghi
// một trang HTML cục bộ trỏ tới tệp ảnh gốc trên máy thu. Trang KHÔNG rời máy (thư mục .acceptance-runs, gitignored).
// Phiên agent không mở trang này: nó chứa ảnh và chữ bài, chỉ Mạnh xem.
// Chạy từ agent/:  npx tsx ../_acceptance/bai-anh-thanh-tin-s03/probes/the-cham.mts --doc-lai 50,74,89,90
//   --nhap-may: trang duyệt mọi dòng còn «nhap-may» (S4 vòng 4, lối A của AC-11) → .acceptance-runs/…/cham-nhap-may.html; câu trả lời
//   của Mạnh ghi vào bảng bằng probes/ghi-cham.mjs.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { docTheTheoPost } from "../../../agent/src/enrich/doc-gop-s03/the.js";

const ROOT = resolve(import.meta.dirname, "../../..");
const pg = createRequire(resolve(ROOT, "agent/package.json"))("pg") as typeof import("pg");
const VAO = resolve(ROOT, "_acceptance/bai-anh-thanh-tin-s03/mau-do-dung.csv");
const NHAP_MAY = process.argv.includes("--nhap-may");
const RA = resolve(ROOT, `.acceptance-runs/bai-anh-thanh-tin-s03/${NHAP_MAY ? "cham-nhap-may" : "cham-nguoi"}.html`);
const TRUONG = [
  { ok: "kind_ok", tin: "kind", doc: "doc_kind", nhan: "Loại tin" },
  { ok: "price_ok", tin: "price_vnd", doc: "doc_price", nhan: "Giá (đồng)" },
  { ok: "bedrooms_ok", tin: "bedrooms", doc: "doc_bedrooms", nhan: "Số phòng ngủ" },
  { ok: "area_ok", tin: "area_m2", doc: "doc_area", nhan: "Diện tích (m²)" },
] as const;

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const so = (x: string) => (/^\d+(\.\d+)?$/.test(x) ? Number(x).toLocaleString("vi-VN") : x || "—");

const argv = process.argv.slice(2);
const docLai = new Set(argv.includes("--doc-lai") ? argv[argv.indexOf("--doc-lai") + 1].split(",") : []);
const [dau, ...dong] = readFileSync(VAO, "utf8").trim().split("\n");
const cot = dau.split(",");
const tat = dong.map((l) => Object.fromEntries(l.split(",").map((x, i) => [cot[i], x.trim()])) as Record<string, string>);
const lech = tat.filter((r) => TRUONG.some((t) => r[t.ok] === "sai"));
const lai = tat.filter((r) => docLai.has(r.stt) && !lech.includes(r));
const chon = NHAP_MAY
  ? tat.filter((r) => r.ghi_chu === "nhap-may").map((r) => ({ r, nhom: "Nháp máy, chưa người chấm" }))
  : [...lech.map((r) => ({ r, nhom: "Nháp lệch" })), ...lai.map((r) => ({ r, nhom: "Đọc lại sau lỗi JSON" }))];

const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
await c.connect();
const khoi: string[] = [];
try {
  for (const { r, nhom } of chon) {
    const ds = await docTheTheoPost(c, r.post_ids.split(" ").filter(Boolean));
    const anh = ds.flatMap((t) => t.anh).filter((a, i, m) => m.findIndex((b) => b.sha256 === a.sha256) === i);
    const chu = ds.map((t) => t.text).filter(Boolean);
    const hang = TRUONG.map((t) => `<tr class="${r[t.ok] === "sai" ? "lech" : ""}"><td>${t.nhan}</td><td>${esc(so(r[t.tin]))}</td>`
      + `<td>${esc(so(r[t.doc]))}</td><td>${esc(r[t.ok])}</td><td>Đúng ☐ · Sai ☐</td></tr>`).join("");
    khoi.push(`<section><h2>Tin ${esc(r.stt)} <small>${esc(nhom)} · ${esc(r.offer_id)}</small></h2>
<table><thead><tr><th>Trường</th><th>Tin (máy ghi)</th><th>Đọc lại (${esc(r.model_nhap)})</th><th>Nháp</th><th>Anh chấm</th></tr></thead>
<tbody>${hang}</tbody></table>
${chu.length ? `<details><summary>Chữ bài (${chu.length})</summary>${chu.map((x) => `<pre>${esc(x)}</pre>`).join("")}</details>` : ""}
<div class="anh">${anh.map((a) => `<a href="${pathToFileURL(isAbsolute(a.tep) ? a.tep : resolve(ROOT, a.tep))}" target="_blank">`
      + `<img loading="lazy" src="${pathToFileURL(isAbsolute(a.tep) ? a.tep : resolve(ROOT, a.tep))}"></a>`).join("") || "<p>Không có ảnh.</p>"}</div></section>`);
  }
} finally {
  await c.end();
}

writeFileSync(RA, `<!doctype html><html lang="vi"><meta charset="utf-8"><title>GT9 E11 — ${chon.length} tin cần anh chấm</title>
<style>body{font:14px system-ui;margin:24px;max-width:1100px}section{border-top:1px solid #ccc;padding:12px 0}table{border-collapse:collapse}
td,th{border:1px solid #ddd;padding:4px 8px;text-align:left}tr.lech td{background:#fff3cd}.anh{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.anh img{height:220px;border:1px solid #ddd}small{color:#666;font-weight:normal}pre{white-space:pre-wrap;background:#f6f6f6;padding:8px}</style>
<h1>GT9 E11 — ${chon.length} tin cần anh chấm</h1>
${NHAP_MAY
  ? `<p>So bốn trường của tin (cột «Tin») với ẢNH GỐC — không với cột đọc lại: cột đó chỉ là nháp của một model khác. Chỉ ghi tin
SAI, rồi kết bằng «còn lại đúng cả», ví dụ: «14: sai giá · 37: sai pn, dt · còn lại đúng cả». Tên trường: loại, giá, pn, dt; trường
mà cả tin lẫn ảnh đều không có thì ghi «không có pn».</p>`
  : `<p>So bốn trường của tin (máy ghi) với ảnh gốc. Dòng tô vàng là trường mà lần đọc lại bằng model khác họ thấy lệch. Trả lời trong chat
một dòng mỗi tin, ví dụ «${esc(chon[0]?.r.stt ?? "1")}: đúng cả» hoặc «${esc(chon[0]?.r.stt ?? "1")}: sai giá». 92 tin còn lại khớp cả bốn trường ở
bản nháp và nằm trong mau-do-dung.csv.</p>`}
${khoi.join("\n")}</html>\n`);
console.log(`the-cham: ${chon.length} tin (${lech.length} lệch, ${lai.length} đọc lại) → ${RA}`);
