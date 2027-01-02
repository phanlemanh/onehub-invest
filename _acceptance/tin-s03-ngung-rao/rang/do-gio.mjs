// do-gio.mjs — GT22 AC-11 (E13): bước trạng thái, gọi đúng tệp như tác vụ mỗi giờ, xong dưới 60 giây ở lượt ghi đầu, lượt hai và lượt lùi, trên bản chép đủ cỡ
// vừa áp luật mà chưa ANALYZE. Chiều đỏ: tệp bản b77b045bf bị ngắt ở giây 60.
import { spawn } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { apLuat, docGoc, GOC, ket, mot, noi } from "./chung.mjs";

const TRAN = 60_000, c = await noi(), loi = [];
const s03 = await mot(c, "SELECT count(*)::int FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL");
for (const t of ["field_assertions", "sale_offer_records", "history_transactional"]) await c.query(`ALTER TABLE ${t} SET (autovacuum_enabled = false)`);
await apLuat(c);
const phatBieu = () => mot(c, "SELECT count(*)::int FROM field_assertions WHERE rule_id LIKE 'khong-thay-lai:%' AND retracted_at IS NULL");
/** Chạy một tệp bước trạng thái, ngắt ở giây 60; trả giờ chạy, mã thoát, dòng cuối. */
const luot = (tep) => new Promise((xong) => {
  const t0 = Date.now(), p = spawn(process.execPath, [tep], { cwd: path.join(GOC, "pipeline"), env: process.env });
  let ra = "", ngat = false;
  p.stdout.on("data", (d) => { ra += d; }); p.stderr.on("data", (d) => { ra += d; });
  const h = setTimeout(() => { ngat = true; p.kill("SIGKILL"); }, TRAN);
  p.on("close", (ma) => { clearTimeout(h); xong({ giay: (Date.now() - t0) / 1000, ma, ngat, ra }); });
});
const xet = (ten, k) => (k.ngat ? [`GT22-AC-11 bước trạng thái chạy quá giờ: ${ten}`] : k.ma !== 0 ? [`GT22-AC-11 ${ten} thoát ${k.ma}: ${k.ra.slice(-300)}`] : []);
const that = path.join(GOC, "pipeline/trang-thai-chao.mjs"), cu = path.join(GOC, `pipeline/.trang-thai-chao.gt22-${process.pid}.mjs`);

// Chiều đỏ chạy trước: bị ngắt giữa giao dịch nên không để lại dòng nào.
writeFileSync(cu, docGoc("pipeline/trang-thai-chao.mjs"));
let kCu;
try { kCu = await luot(cu); } finally { rmSync(cu, { force: true }); }
await c.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()");
console.log(`GT22-AC-11 chiều đỏ, tệp bản cũ: ${kCu.giay.toFixed(1)} giây, ${kCu.ngat ? "bị ngắt" : `thoát ${kCu.ma}`}`);
if (!xet("tệp bản cũ", kCu).some((x) => x.startsWith("GT22-AC-11 bước trạng thái chạy quá giờ"))) loi.push("GT22-AC-11 chiều đỏ: tệp bản cũ không quá giờ, phép đo không phân biệt");
if (await phatBieu()) loi.push("GT22-AC-11 chiều đỏ để lại phát biểu, lượt đầu dưới đây không còn là lượt ghi đầu");

const bang = [];
for (const ten of ["lượt ghi đầu", "lượt hai", "lượt lùi"]) {
  if (ten === "lượt lùi") await c.query(readFileSync(path.join(GOC, "db/migrations/lui/lui-192.sql"), "utf8"));
  const k = await luot(that), n = await phatBieu();
  bang.push([ten, n]);
  console.log(`GT22-AC-11 ${ten}: ${k.giay.toFixed(1)} giây, ${n} phát biểu luật còn sống`);
  loi.push(...xet(ten, k));
}
console.log(`GT22-AC-11 cỡ bản chép: ${s03} tin S03 trong kho`);
if (s03 < 20_000 || bang[0][1] < 10_000) loi.push(`bản chép không đủ cỡ: ${s03} tin S03, lượt đầu ${bang[0][1]} phát biểu`);
if (bang[2][1] !== 0) loi.push(`GT22-AC-11 lượt lùi còn ${bang[2][1]} phát biểu luật`);
await c.end();
ket("GT22-AC-11 bước trạng thái dưới 60 giây", loi);
