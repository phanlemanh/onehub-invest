// cay-tang-a.mjs — FR1: chứng ca canh tầng A của trang độ phủ vẫn đỏ sau khi ca AU12-AC-6 dựng thêm bảng stg_s10_stock.
// Chạy hai lượt tests/coverage-cloud-got-tang-a.test.tsx: mã thật phải xanh; rồi cấy cột real_name (tên nguồn thật đọc từ sổ) vào phản hồi của
// máy chủ, ca AU12-AC-2 quét phản hồi phải đỏ. Chỉ in tên ca và số đếm, không in giá trị. Trả lại tệp dù lượt cấy ra sao.
//   bash db/db-thu.sh oneinvest_suite_fr1 --chay node _acceptance/do-s10-tren-stg/rang/cay-tang-a.mjs    (chạy trên DB của lượt, ở máy chấm)
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const APP = join(import.meta.dirname, "../../../app"), ROUTE = join(APP, "src/app/api/v1/ops/coverage/route.ts");
if (!/\/oneinvest_suite_/.test(process.env.DATABASE_URL ?? "")) { console.error("chỉ chạy trên DB của lượt (oneinvest_suite_*)"); process.exit(2); }
const NEO = "rows: toCoverageRows(rows as FreshnessRow[]) };";
const CAY = `rows: await (async () => {
      const { pool } = await import("@/lib/db");
      const ten = new Map((await pool.query("SELECT code, real_name FROM public.source_registry")).rows.map((r) => [r.code, r.real_name]));
      return toCoverageRows(rows as FreshnessRow[]).map((r) => ({ ...r, real_name: ten.get(r.code) }));
    })() };`;
const chay = () => {
  const r = spawnSync("node", ["--import", "tsx", "--test", "--test-reporter=spec", "tests/coverage-cloud-got-tang-a.test.tsx"], { cwd: APP, encoding: "utf8", maxBuffer: 1 << 28 });
  const so = (k) => Number(r.stdout.match(new RegExp(`^ℹ ${k} (\\d+)`, "m"))?.[1] ?? -1);
  const than = r.stdout.split(/^✖ failing tests:/m)[0];
  return { ma: r.status, dat: so("pass"), hong: so("fail"), boQua: so("skipped"), xanh: [...than.matchAll(/✔ (AU12-AC-\d [^(]{0,60})/g)].map((m) => m[1]), do_: [...than.matchAll(/✖ (AU12-AC-\d [^(]{0,60})/g)].map((m) => m[1]) };
};
const goc = readFileSync(ROUTE, "utf8");
if (goc.split(NEO).length !== 2) { console.error("neo cấy không thấy đúng một lần"); process.exit(2); }
const CA = "AU12-AC-2 phản hồi tươi";
const that = chay();
console.log(`mã thật: thoát ${that.ma}, ${that.dat} đạt, ${that.hong} đỏ, ${that.boQua} bỏ qua`);
that.do_.forEach((t) => console.log(`  ✖ ${t}`));
let cay;
try { writeFileSync(ROUTE, goc.replace(NEO, () => CAY)); cay = chay(); } finally { writeFileSync(ROUTE, goc); }
console.log(`cấy cột real_name: thoát ${cay.ma}, ${cay.dat} đạt, ${cay.hong} đỏ`);
cay.do_.forEach((t) => console.log(`  ✖ ${t}`));
const dung = that.ma === 0 && that.hong === 0 && that.boQua === 0 && that.xanh.some((t) => t.startsWith(CA)) && that.xanh.some((t) => t.startsWith("AU12-AC-6 DB máy thu")) && cay.ma !== 0 && cay.do_.some((t) => t.startsWith(CA));
console.log(dung ? "XANH: mã thật sạch, cột tầng A cấy vào bị ca AU12-AC-2 bắt" : "ĐỎ: ca canh tầng A không như khai");
process.exit(dung ? 0 : 1);
