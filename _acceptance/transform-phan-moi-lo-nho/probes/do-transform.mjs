// TT3 — đo 181 giây của transform S03 nằm ở đâu. CÓ GHI, nhưng chỉ trên BẢN CHÉP BỎ ĐI của lượt, trong BEGIN … ROLLBACK:
//   bash db/db-thu.sh oneinvest_suite_tt3 --chay node _acceptance/transform-phan-moi-lo-nho/probes/do-transform.mjs
// Rào: (1) tên DB trong DATABASE_URL phải là oneinvest_suite_*, xét TRƯỚC khi nạp pg hay mở kết nối, khác thì thoát 2;
// (2) sau khi nối, current_database() cũng phải khớp, khác thì thoát 2; (3) mọi lần chạy ROLLBACK, không COMMIT; db-thu.sh xoá DB.
// Không đo: COMMIT thật, bước gắn toà và gắn căn (chạy sau COMMIT trong main). In số, không in chữ bài.
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TEN = /^oneinvest_suite_[a-z0-9_]+$/;
let ten = null;
try { ten = decodeURIComponent(new URL(process.env.DATABASE_URL ?? "").pathname.slice(1)); } catch { /* ten = null */ }
if (!ten || !TEN.test(ten)) { console.log(`TU-CHOI DB «${ten ?? ""}» không phải bản chép của lượt`); process.exit(2); }

const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const that = (await c.query("SELECT current_database() AS d")).rows[0].d;
if (!TEN.test(that)) { console.log(`TU-CHOI DB «${that}» không phải bản chép của lượt`); await c.end(); process.exit(2); }
const { runTransformZalo } = await import(path.join(GOC, "pipeline/transform-zalo.mjs"));

const g = (ms) => (ms / 1000).toFixed(1);
const loai = (s) => /resolve_offer_fields/i.test(s) ? "phan-xu" : /reconcile_stale_offers/i.test(s) ? "cho-nghi"
  : /INSERT\s+INTO\s+sale_offer_records/i.test(s) ? "ghi-tin" : /\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+field_assertions/i.test(s) ? "ghi-phat-bieu"
  : /\b(INSERT\s+INTO|UPDATE\s+\w+|DELETE\s+FROM)\b/i.test(s) ? "ghi-khac" : "doc";
let ma = 0;
for (let lan = 1; lan <= 2; lan++) {
  const nhom = {}; const cau = []; let tBuocGhi = null; const t0 = performance.now();
  const dem = new Proxy(c, { get(o, k) {
    if (k !== "query") return typeof o[k] === "function" ? o[k].bind(o) : o[k];
    return async (q, p) => {
      const s = typeof q === "string" ? q : q.text; const l = loai(s);
      if (l === "ghi-tin" && tBuocGhi == null) tBuocGhi = performance.now() - t0;
      const a = performance.now(); const r = await o.query(q, p); const d = performance.now() - a;
      const x = (nhom[l] ??= { ms: 0, n: 0 }); x.ms += d; x.n++;
      cau.push([d, r.rowCount, l, s.replace(/\s+/g, " ").trim().slice(0, 60)]); return r;
    };
  } });
  const log = console.log, warn = console.warn; let loi = null, kq = null;
  await c.query("BEGIN");
  console.log = () => {}; console.warn = () => {};
  try { kq = await runTransformZalo(dem); } catch (e) { loi = e.message.slice(0, 160); }
  const tong = performance.now() - t0;
  console.log = log; console.warn = warn;
  await c.query("ROLLBACK");
  if (loi) ma = 1;
  const db = Object.values(nhom).reduce((a, x) => a + x.ms, 0);
  console.log(`LAN ${lan} tong=${g(tong)}s den-cau-ghi-tin-dau=${tBuocGhi == null ? "-" : g(tBuocGhi)}s tinh-JS=${g(tong - db)}s tin=${kq?.offers ?? "-"} tai=${os.loadavg().map((x) => x.toFixed(1)).join("/")} loi=${loi ?? "khong"}`);
  for (const [l, x] of Object.entries(nhom).sort((a, b) => b[1].ms - a[1].ms)) console.log(`  ${l} ${g(x.ms)}s ${x.n} cau`);
  for (const [d, n, l, s] of cau.sort((a, b) => b[0] - a[0]).slice(0, 8)) console.log(`    ${g(d)}s ${n} dong [${l}] ${s}`);
}
await c.end();
process.exit(ma);
