// CHẾ ĐỘ: CHỈ ĐỌC. Chạy trên BẢN CHÉP của lượt, không trên DB máy thu:
//   bash db/db-thu.sh oneinvest_suite_tt3 --chay node _acceptance/transform-phan-moi-lo-nho/probes/do-transform.mjs <gốc worktree>
// Ba lớp chặn: (1) tên DB phải là oneinvest_suite_*, khác thì thoát 2; (2) phiên DB đặt default_transaction_read_only=on và
// giao dịch READ ONLY, rồi ROLLBACK; (3) câu ghi, resolve_offer_fields, reconcile_stale_offers không gửi tới DB. In số, không in chữ bài.
// TT3 — đo thời gian đọc và gom của runTransformZalo. CHỈ ĐỌC: giao dịch READ ONLY trên DB của lượt; câu ghi bị thay bằng kết quả rỗng.
import { createRequire } from "node:module";
import os from "node:os";
const GOC = process.argv[2];
const require = createRequire(`${GOC}/pipeline/package.json`);
const pg = require("pg");
const url = process.env.DATABASE_URL;
if (!/\/oneinvest_suite_[a-z0-9_]+(\?|$)/.test(url ?? "")) { console.log("TU-CHOI: không phải DB của lượt"); process.exit(2); }
const { runTransformZalo } = await import(`${GOC}/pipeline/transform-zalo.mjs`);
const c = new pg.Client({ connectionString: url, options: "-c default_transaction_read_only=on" });
await c.connect();
const DOC = /^\s*(--[^\n]*\n\s*)*(SELECT|WITH)\b/i;
const GHI_HAM = /resolve_offer_fields|reconcile_stale_offers|\b(INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b/i;
for (let lan = 1; lan <= 2; lan++) {
  const t0 = performance.now(); const cau = []; let tDb = 0, nGhi = 0, tGhiTin = null, soTin = 0, soPhatBieu = 0;
  const gia = new Proxy(c, { get(o, k) {
    if (k !== "query") return typeof o[k] === "function" ? o[k].bind(o) : o[k];
    return async (q, p) => {
      const s = typeof q === "string" ? q : q.text;
      if (!DOC.test(s) || GHI_HAM.test(s)) { nGhi++; return { rows: [], rowCount: 0 }; }
      const a = performance.now(); const r = await o.query(q, p); const d = performance.now() - a;
      tDb += d; cau.push([d, r.rowCount, s.replace(/\s+/g, " ").trim().slice(0, 70)]); return r;
    };
  } });
  const log = console.log, warn = console.warn; console.log = () => {}; console.warn = () => {};
  await c.query("BEGIN TRANSACTION READ ONLY");
  let loi = null;
  try {
    await runTransformZalo(gia, { ganSo: async () => ({}), ghiTin: async (_c, _s, rows, o) => {
      tGhiTin = performance.now() - t0; soTin = rows.length; soPhatBieu = (o?.assertions ?? []).length;
      return { reconcile: {}, upserted: 0, assertions: {}, resolve: {} };
    } });
  } catch (e) { loi = e.message; }
  await c.query("ROLLBACK"); console.log = log; console.warn = warn;
  const tong = performance.now() - t0; const g = (x) => (x / 1000).toFixed(1);
  console.log(`LAN ${lan} tong=${g(tong)}s toi-buoc-ghi=${tGhiTin == null ? "-" : g(tGhiTin)}s doc-DB=${g(tDb)}s tinh-JS=${g(tong - tDb)}s tin=${soTin} phat-bieu=${soPhatBieu} cau-ghi-bo=${nGhi} tai=${os.loadavg().map((x) => x.toFixed(1)).join("/")} loi=${loi ?? "khong"}`);
  for (const [d, n, s] of cau.sort((a, b) => b[0] - a[0]).slice(0, 8)) console.log(`  ${g(d)}s ${n} dong · ${s}`);
}
await c.end();
