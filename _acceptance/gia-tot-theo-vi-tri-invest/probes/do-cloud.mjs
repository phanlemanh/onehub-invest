// do-cloud.mjs — gia-tot-theo-vi-tri-invest E10 (AC-10). CHẠY SAU KHI PR GỘP VÀ VERCEL TRIỂN KHAI, không chạy trong lượt chấm
// (evals.yaml: status not-run). Chỉ đọc: câu đếm độc lập qua Management API trong giao dịch READ ONLY, và trang Invest thật không
// đăng nhập (chip lựa chọn «Dự án» không có trong HTML khi chưa mở, nên trang được đếm qua số trên công tắc của từng dự án).
//   CG14_INVEST_URL=https://<miền Invest> SUPABASE_ACCESS_TOKEN=<token> CG14_SUPABASE_REF=<ref> node do-cloud.mjs
// Thoát 0 chỉ khi mỗi dự án: số trên công tắc khi lọc dự án bằng câu đếm (lệch 0), và số nút riêng chọn được ≥ 200.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const DICH = 200;
const BASE = process.env.CG14_INVEST_URL;
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const REF = process.env.CG14_SUPABASE_REF;
if (!BASE || !TOKEN || !REF) {
  console.error("thiếu CG14_INVEST_URL, SUPABASE_ACCESS_TOKEN hay CG14_SUPABASE_REF");
  process.exit(2);
}
const THI_TRUONG = ["vn-hanoi", "vn-hcmc", "vn-da-nang", "vn-hai-phong", "vn-hung-yen"];
const TRANG = { sale: "sale", rent_lt: "rent" };

const q = `BEGIN TRANSACTION READ ONLY; ${readFileSync(join(import.meta.dirname, "dem-du-an.sql"), "utf8").replace(/--.*$/gm, "")} `;
const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query: q, read_only: true }),
});
if (!r.ok) {
  console.error(`Management API ${r.status}: ${await r.text()}`);
  process.exit(2);
}
const dong = await r.json();
const loi = [];
const nut = new Set();
console.log("thị trường | loại | dự án | công tắc trên trang | đếm độc lập (sau gom)");
for (const m of THI_TRUONG) {
  for (const [k, slug] of Object.entries(TRANG)) {
    for (const d of dong.filter((x) => x.market === m && x.kind === k)) {
      nut.add(d.nut);
      const url = `${BASE}/${m.replace("-", "/")}/listings/${slug}?deal=1&project=${d.nut}`;
      const html = await (await fetch(url, { headers: { "User-Agent": "cg14-probe" } })).text();
      const g = html.match(/Chỉ căn giá tốt \((?:<!-- -->)?([\d.]+)(?:<!-- -->)?\)/);
      const tren = g ? Number(g[1].replace(/\./g, "")) : null;
      console.log(`${m} | ${k} | ${d.nut} | ${tren ?? "không thấy công tắc"} | ${d.dong}`);
      if (tren !== Number(d.dong)) loi.push(`${m}|${k}|${d.nut}: trên trang ${tren} ≠ đếm ${d.dong}`);
    }
  }
}
console.log(`TỔNG dự án chọn được (nút riêng) ${nut.size} (đích ≥ ${DICH})`);
if (nut.size < DICH) loi.push(`số dự án ${nut.size} dưới đích ${DICH}`);
if (loi.length) {
  console.error(`LỆCH:\n${loi.join("\n")}`);
  process.exit(1);
}
console.log("KHỚP");
