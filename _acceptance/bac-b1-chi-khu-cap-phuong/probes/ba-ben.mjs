// ba-ben.mjs — E7 (AC-7) của hồ sơ bac-b1-chi-khu-cap-phuong: trên bản chép DB máy thu (DATABASE_URL = oneinvest_suite_*), áp 146 trong
// giao dịch rồi so từng tin S03/S05/S06: offer_core_complete · đoạn COMPLETE của 600 · levelOf của app (ward = tên khu cấp phường như
// phiếu tin). Đối chứng: cùng phép so với thân 056 (tệp lùi) phải có lệch ở tin chỉ tới tỉnh. Thoát 0 khớp · 1 lệch · 2 sai đích.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "../../../pipeline/node_modules/pg/lib/index.js";
import { levelOf } from "../../../app/src/lib/data-level.ts";

const GOC = join(import.meta.dirname, "..", "..", "..");
const URL_ = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(URL_)) { console.error("ba-ben: DATABASE_URL phải là bản chép oneinvest_suite_*"); process.exit(2); }
const MIG = readFileSync(join(GOC, "db/migrations/146_bac_b1_chi_khu_cap_phuong.sql"), "utf8");
const LUI = readFileSync(join(GOC, "_acceptance/bac-b1-chi-khu-cap-phuong/ap-may-thu/146-lui.sql"), "utf8");
const COMPLETE = readFileSync(join(GOC, "pipeline/sql/600_data_flow.sql"), "utf8").match(/\/\*<<<COMPLETE\*\/([\s\S]*?)\/\*COMPLETE>>>\*\//)[1];
// COMPLETE của 600 đứng trong count(*) FILTER nên NULL tính như sai; đứng thành cột phải bọc coalesce.
const SO = `SELECT o.offer_id, o.kind, o.property_type, o.price_vnd::float8 AS price, o.area_m2::float8 AS area,
  (SELECT a.name FROM areas a WHERE a.id = o.area_id AND a.region_type = 'submarket') AS ward,
  offer_core_complete(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id) AS ham, coalesce((${COMPLETE}), false) AS dong_chay
  FROM sale_offers o WHERE o.source IN ('S03', 'S05', 'S06')`;
const so = async (c) => {
  const { rows } = await c.query(SO);
  const lech = rows.filter((r) => {
    const app = levelOf({ kind: r.kind, propertyType: r.property_type, priceVnd: r.price, areaM2: r.area, ward: r.ward, located: false }) !== "B0";
    return r.ham !== r.dong_chay || r.ham !== app;
  });
  return { n: rows.length, lech: lech.length, khongPhuong: lech.filter((r) => r.ward === null).length, mau: lech.slice(0, 5).map((r) => r.offer_id) };
};
const c = new pg.Client({ connectionString: URL_ });
await c.connect();
try {
  await c.query("BEGIN");
  await c.query(MIG);
  const moi = await so(c);
  await c.query(LUI);
  const cu = await so(c);
  await c.query("ROLLBACK");
  console.log(`ba-ben 146: ${moi.n} tin so, lệch ${moi.lech}${moi.lech ? ` (vd ${moi.mau.join(", ")})` : ""} · đối chứng thân 056: lệch ${cu.lech}`);
  if (cu.lech === 0 || cu.khongPhuong !== cu.lech) { console.error(`ba-ben: đối chứng hỏng — thân 056 phải lệch và chỉ ở tin không có phường (lệch ${cu.lech}, không phường ${cu.khongPhuong})`); process.exit(1); }
  process.exit(moi.lech ? 1 : 0);
} finally { await c.end().catch(() => {}); }
