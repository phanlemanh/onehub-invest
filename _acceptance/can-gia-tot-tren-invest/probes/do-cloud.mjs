// do-cloud.mjs — can-gia-tot-tren-invest E16 (AC-10 nửa cloud), cộng số AC-11 trên cloud. CHẠY SAU KHI PR GỘP VÀ VERCEL TRIỂN KHAI,
// không chạy trong lượt chấm (evals.yaml: status not-run). Chỉ đọc: trang Invest thật không đăng nhập, và câu đếm độc lập qua
// Management API trong giao dịch READ ONLY. Không ghi gì lên cloud.
//   CG7_INVEST_URL=https://<miền Invest> SUPABASE_ACCESS_TOKEN=<token> CG7_SUPABASE_REF=<ref> node do-cloud.mjs
// Thoát 0 chỉ khi số trên công tắc mỗi ô bằng câu đếm (lệch 0) và tổng ≥ đích Cổng Phạm vi (1.500).
import { readFileSync } from "node:fs";
import { join } from "node:path";

const DICH = 1500;
const BASE = process.env.CG7_INVEST_URL;
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const REF = process.env.CG7_SUPABASE_REF;
if (!BASE || !TOKEN || !REF) {
  console.error("thiếu CG7_INVEST_URL, SUPABASE_ACCESS_TOKEN hay CG7_SUPABASE_REF");
  process.exit(2);
}
const THI_TRUONG = ["vn-hanoi", "vn-hcmc", "vn-da-nang", "vn-hai-phong", "vn-hung-yen"];
const TRANG = { sale: "sale", rent_lt: "rent" };

async function dem(tep) {
  const q = `BEGIN TRANSACTION READ ONLY; ${readFileSync(join(import.meta.dirname, tep), "utf8").replace(/^--.*$/gm, "")} `;
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query: q, read_only: true }),
  });
  if (!r.ok) throw new Error(`Management API ${r.status}: ${await r.text()}`);
  return new Map((await r.json()).map((x) => [`${x.market}|${x.kind}`, x]));
}

const giaTot = await dem("dem-gia-tot.sql");
const ten = await dem("dem-ten-du-an.sql");
const loi = [];
let tong = 0, tongTen = 0;
console.log("thị trường | loại | công tắc trên trang | đếm độc lập | tin có tên dự án (đếm)");
for (const m of THI_TRUONG) {
  for (const [k, slug] of Object.entries(TRANG)) {
    const url = `${BASE}/${m.replace("-", "/")}/listings/${slug}?deal=1`;
    const html = await (await fetch(url, { headers: { "User-Agent": "cg7-probe" } })).text();
    const g = html.match(/Chỉ căn giá tốt \((?:<!-- -->)?([\d.]+)(?:<!-- -->)?\)/);
    const tren = g ? Number(g[1].replace(/\./g, "")) : null;
    const kv = Number(giaTot.get(`${m}|${k}`)?.dong ?? 0);
    const t = Number(ten.get(`${m}|${k}`)?.tin_co_ten_du_an ?? 0);
    console.log(`${m} | ${k} | ${tren ?? "không thấy công tắc"} | ${kv} | ${t}`);
    if (tren !== kv) loi.push(`${m}|${k}: trên trang ${tren} ≠ đếm ${kv}`);
    tong += tren ?? 0;
    tongTen += t;
  }
}
console.log(`TỔNG công tắc ${tong} (đích ≥ ${DICH}) · tin có tên dự án ${tongTen}`);
if (tong < DICH) loi.push(`tổng ${tong} dưới đích ${DICH}`);
if (loi.length) {
  console.error(`LỆCH:\n${loi.join("\n")}`);
  process.exit(1);
}
console.log("KHỚP");
