// cay.mjs — BT11: cấy dữ liệu bịa vào DB dùng một lần của lượt (db-thu.sh --chay-trong). Từ chối mọi DB khác.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { GOC } from "./ban-sao.mjs";

const pg = (await import(pathToFileURL(createRequire(path.join(GOC, "pipeline/package.json")).resolve("pg")).href)).default;
export const TT = "vn-bt11", PH = "vn-bt11-phuong-1";
export const id = (nguon, kind, i) => `offer_000bt11-${nguon.toLowerCase()}-${kind}-${i}`;
export const N_BAN = 4, N_THUE = 3;

export async function noi() {
  const url = process.env.DATABASE_URL ?? "";
  if (!/\/oneinvest_suite_bt11\w*$/.test(url.split("?")[0]) || !process.env.DB_THU_CONTAINER) {
    throw new Error("BT11 từ chối chạy: chỉ trong cụm dùng một lần của db-thu.sh --chay-trong");
  }
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  return c;
}

/** Khu, dự án, và mỗi nguồn 4 tin bán, 3 tin thuê dài hạn đủ điều kiện hiện, có số, gắn dự án, có hạng giá. Trả mã nút dự án. */
export async function cay(c, nguon) {
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'Thành phố BT11', 'vn'), ($2, $1, 'submarket', 'Phường BT11', 'vn')`, [TT, PH]);
  // Nơi gắn: trên cloud là bảng đồng bộ, ở đây dựng đúng khuôn cột của view để cấy thẳng.
  await c.query(`CREATE TABLE orl_bt11 AS SELECT * FROM offer_registry_link WITH NO DATA; DROP VIEW offer_registry_link CASCADE; ALTER TABLE orl_bt11 RENAME TO offer_registry_link`);
  const nut = String((await c.query(`INSERT INTO asset_nodes (node_type, name, slug, area_ids) VALUES ('project', 'Dự án BT11', 'du-an-bt11', $1) RETURNING id`, [[TT, PH]])).rows[0].id);
  let so = 0;
  for (const s of nguon) for (const [kind, n] of [["sale", N_BAN], ["rent_lt", N_THUE]]) for (let i = 1; i <= n; i++) {
    const oid = id(s, kind, i);
    const gia = kind === "sale" ? 2_800_000_000 : 15_000_000;
    so++;
    await c.query(
      `INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, bedrooms, bathrooms, confidence, first_seen, last_seen,
         n_reposts, source, property_type, offer_status, seller_name, seller_phone)
       VALUES ($1, $2, $3, $4, 70, $5, 2, 2, 'high', now() - interval '3 days', now() - interval '1 day', 1, $6, 'apartment', 'active', 'Người bán thử', $7)`,
      [oid, kind, PH, gia, Math.round(gia / 70), s, `+849000${String(10000 + so)}`]);
    await c.query(`INSERT INTO offer_registry_link (offer_id, muc, project_node_id) VALUES ($1, 'du_an', $2)`, [oid, nut]);
    await c.query(
      `INSERT INTO offer_price_rank (offer_id, kind, property_type, thuoc, cap, nut, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, ly_do, run_id)
       VALUES ($1, $2, 'apartment', 'gia-m2', 'phuong', $3, 12, 90000000, 75000000, 8, 20.0, 're-trong-phuong', false, 'bt11', 'bt11')`, [oid, kind, PH]);
  }
  return nut;
}

/** Ba tin thuê ngắn hạn S01. */
export async function cayNganHan(c) {
  for (let i = 1; i <= 3; i++) await c.query(
    `INSERT INTO listings (id, area_id, name, room_type, property_type, bedrooms, bathrooms, accommodates, price_listed, minimum_nights, latitude, longitude, last_seen, review_count)
     VALUES ($1, $2, $3, 'Entire home/apt', 'Apartment', 2, 1, 3, 900000, 2, 21.03, 105.85, now(), 1)`, [`abnb_bt11${i}`, PH, `BT11 ngắn hạn ${i}`]);
}

export const maTin = (nguon) => nguon.flatMap((s) => [["sale", N_BAN], ["rent_lt", N_THUE]].flatMap(([k, n]) => Array.from({ length: n }, (_, i) => id(s, k, i + 1))));
/** Nguồn của một mã tin cấy. */
export const nguonCua = (ma) => /^offer_000bt11-(s\d{2})-/.exec(ma)?.[1].toUpperCase() ?? null;
/** Tập mã của một nguồn trong một mặt. */
export const cua = (ds, nguon) => ds.filter((m) => nguonCua(m) === nguon).sort();
