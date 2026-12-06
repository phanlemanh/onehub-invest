// gio-600.mjs — số cho thẻ DA14 (không phải eval): giây chạy 600_data_flow.sql của main và của nhánh, ba lần xen kẽ trên cùng bản chép
// DB máy thu (bash db/db-thu.sh oneinvest_suite_<tên> --chay node …/gio-600.mjs). Một lần chạy làm nóng bỏ đi. In tải trước và sau từng lần;
// tải 1 phút từ 8 trở lên ở bất kỳ lần nào thì ghi KHONG DUNG ĐƯỢC và thoát 3. Không có trần: chỉ đo.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { loadavg } from "node:os";
import { join } from "node:path";
import pg from "../../../pipeline/node_modules/pg/lib/index.js";
import { chayLamTuoi } from "../../../pipeline/refresh-data-flow.mjs";

const GOC = join(import.meta.dirname, "..", "..", "..");
const URL_ = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(URL_)) { console.error("gio-600: DATABASE_URL phải là bản chép oneinvest_suite_*"); process.exit(2); }
const git = (...a) => execFileSync("git", ["-C", GOC, ...a], { encoding: "utf8", maxBuffer: 1 << 26 });
const goc = git("merge-base", "HEAD", "origin/main").trim();
const SQL = { main: git("show", `${goc}:pipeline/sql/600_data_flow.sql`), nhanh: readFileSync(join(GOC, "pipeline/sql/600_data_flow.sql"), "utf8") };
if (SQL.main === SQL.nhanh) { console.error("gio-600: hai bản 600 giống nhau, không có gì để so"); process.exit(2); }
const c = new pg.Client({ connectionString: URL_ });
await c.connect();
const giay = { main: [], nhanh: [] };
let cao = 0;
try {
  await chayLamTuoi(c, SQL.main);
  for (let i = 0; i < 3; i++) for (const b of i % 2 ? ["nhanh", "main"] : ["main", "nhanh"]) {
    const tai = loadavg()[0], t = performance.now();
    await chayLamTuoi(c, SQL[b]);
    const s = (performance.now() - t) / 1000, taiSau = loadavg()[0];
    cao = Math.max(cao, tai, taiSau);
    giay[b].push(s);
    console.log(`${b} ${s.toFixed(1)} giây · tải ${tai.toFixed(1)} → ${taiSau.toFixed(1)}`);
  }
} finally { await c.end().catch(() => {}); }
const tv = (x) => [...x].sort((a, b) => a - b)[1];
console.log(`main ${goc.slice(0, 9)} ${tv(giay.main).toFixed(1)} giây · nhánh ${tv(giay.nhanh).toFixed(1)} giây · đổi ${(tv(giay.nhanh) - tv(giay.main)).toFixed(1)} giây (trung vị ba lần) · tải cao nhất ${cao.toFixed(1)}`);
if (cao >= 8) { console.log("KHONG DUNG DUOC: tải từ 8 trở lên"); process.exit(3); }
