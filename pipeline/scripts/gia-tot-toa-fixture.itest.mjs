// gia-tot-toa-fixture.itest.mjs — hạ tầng test CG11 gia-tot-cap-toa (_acceptance/gia-tot-cap-toa).
// Mỗi ca chạy trên DB thử TRẮNG dựng từ db/migrations của nhánh (gồm 117, 131/138, 147) bằng db-thu-dbv.mjs — view
// offer_building, offer_unit, v_toa_nut_vung là thân THẬT của migration. Tin gắn toà qua phát biểu universal_property_id
// (rule ghep-toa-cot), gắn vùng qua phát biểu subzone_node_id, gắn căn qua universal_property_sub_id — đúng chứng cứ view đọc.
// Số là số bịa; không tên nguồn thật.
import pg from "pg";

import { MAY_CHU, taoDbThu, xoaDbThu } from "./db-thu-dbv.mjs";
import { kyVong, pct, so } from "./gia-tot-du-an-fixture.itest.mjs";

export { kyVong, pct, so };
export const M = 1_000_000;
const TEN = (k) => `oneinvest_dbv_cg11_${process.pid}_${k}`;

async function quanTri(sql) {
  const c = new pg.Client({ connectionString: `${MAY_CHU}/postgres` });
  await c.connect();
  try { await c.query(sql); } finally { await c.end(); }
}

const moi = [];
export async function dungMau() { await taoDbThu(TEN("mau")); }
export async function donHet() {
  for (const x of moi.splice(0)) { await x.c.end().catch(() => {}); await xoaDbThu(x.ten); }
  await xoaDbThu(TEN("mau"));
}

let nCa = 0;
/**
 * DB sạch cho một ca. `boView`: gỡ view offer_building (và view phụ thuộc); `bo147`: gỡ bảng offer_price_rank_toa;
 * `luocDo`: dời offer_building sang lược đồ khác có trong search_path. Mồi một tỉnh, một phường thử.
 */
export async function dbCa({ boView = false, bo147 = false, luocDo = null } = {}) {
  const ten = TEN(`ca${++nCa}`);
  await quanTri(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`);
  await quanTri(`CREATE DATABASE ${ten} TEMPLATE ${TEN("mau")}`);
  const c = new pg.Client({ connectionString: `${MAY_CHU}/${ten}` });
  await c.connect();
  moi.push({ ten, c });
  if (bo147) await c.query(`DROP TABLE IF EXISTS offer_price_rank_toa`);
  if (boView) await c.query(`DROP VIEW IF EXISTS offer_building CASCADE`);
  if (luocDo) {
    await c.query(`CREATE SCHEMA ${luocDo}`);
    await c.query(`ALTER VIEW offer_building SET SCHEMA ${luocDo}`);
    await c.query(`SET search_path TO public, ${luocDo}`);
  }
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ('cg11-tinh', NULL, 'market', 'Tỉnh thử', 'vn')`);
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ('cg11-a1', 'cg11-tinh', 'submarket', 'cg11-a1', 'vn')`);
  return c;
}

let nNut = 0;
/** Một nút danh bạ (project | subzone | building). Trả id số. */
export async function nut(c, { loai = "project", cha = null, ten = null } = {}) {
  const k = ++nNut;
  const { rows: [r] } = await c.query(
    `INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ($1, $2, $3, $4) RETURNING id`,
    [loai, ten ?? `Nút thử ${k}`, `cg11-${process.pid}-${k}-${Math.random().toString(36).slice(2, 8)}`, cha]);
  return Number(r.id);
}

const khoa = (tien, k) => `${tien}_${String(k).padStart(26, "0")}`;
let nToa = 0;
/** Một toà danh bạ dưới nút vùng `vung`. Trả { bk, upi }. */
export async function toa(c, vung) {
  const bk = khoa("bld", ++nToa);
  const upi = `urn:onehub:upi:1:VN:VN-HN:${bk}`;
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
                 VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`, [bk, vung, upi]);
  return { bk, upi };
}

let nCan = 0;
/** Một căn danh bạ (trục + căn) trên toà, ở tầng `tang`. Trả sub_id «<trục>:<tầng>». */
export async function canDanhBa(c, bk, tang) {
  const k = ++nCan;
  const sk = khoa("stk", k), uk = khoa("unt", k);
  await c.query(`INSERT INTO stacks (stack_key, building_key, catalog_tier) VALUES ($1, $2, 'xac_minh')`, [sk, bk]);
  await c.query(`INSERT INTO units (unit_key, building_key, stack_key, floor, sub_id, catalog_tier)
                 VALUES ($1, $2, $3, $4, $5, 'xac_minh')`, [uk, bk, sk, String(tang), `${sk}:${tang}`]);
  return `${sk}:${tang}`;
}

async function phatBieu(c, postId, field, value, rule) {
  await c.query(`INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, observed_at, rule_id)
                 VALUES ($1, $2, $3, 'observed', 'e1_rule', now(), $4)`, [`S03:${postId}`, field, value, rule]);
}

let nNgay = 0;
/**
 * Một tin S03 đang rao. `toa`: { upi } (gắn toà) · `vung`: id nút (gắn vùng) · `xungDot`: hai upi → xung_dot ·
 * `canSub`: sub_id căn danh bạ (tầng danh bạ) · `floorRaw`: tầng ghi trên tin. last_seen tăng theo thứ tự chèn.
 */
export async function tin(c, o) {
  const ngay = new Date(Date.now() - 86_400_000 + (++nNgay) * 1000).toISOString();
  const bai = `${o.id}-b0`;
  await c.query(
    `INSERT INTO sale_offer_records (offer_id, kind, property_type, area_id, area_m2, price_perm2, price_vnd, bedrooms,
                                     first_seen, last_seen, source, price_tier, post_ids, floor_raw)
     VALUES ($1, $2, $3, 'cg11-a1', $4, $5, $6, $7, $8, $8, 'S03', 'P1', $9, $10)`,
    [o.id, o.kind ?? "sale", o.loai === undefined ? "apartment" : o.loai, o.m2 ?? null, o.perm2 ?? null,
      o.gia ?? (o.m2 && o.perm2 ? Math.round(o.m2 * o.perm2) : null), o.pn ?? null, ngay, [bai], o.floorRaw ?? null]);
  if (o.toa) await phatBieu(c, bai, "universal_property_id", o.toa.upi, "ghep-toa-cot");
  if (o.xungDot) for (const t of o.xungDot) await phatBieu(c, bai, "universal_property_id", t.upi, "ghep-toa-cot");
  if (o.vung != null) await phatBieu(c, bai, "subzone_node_id", String(o.vung), "ghep-toa-cot");
  if (o.canSub) await phatBieu(c, bai, "universal_property_sub_id", o.canSub, "ghep-can-truc-tang");
}

/** Một căn S06 gồm các tin cho trước (một phiếu). */
export async function can(c, offerIds) {
  const { rows: [p] } = await c.query(`INSERT INTO properties DEFAULT VALUES RETURNING id`);
  for (const id of offerIds) await c.query(`INSERT INTO property_offers (property_id, offer_id) VALUES ($1, $2)`, [p.id, id]);
  return p.id;
}

export const dongToa = async (c) =>
  Object.fromEntries((await c.query(`SELECT * FROM offer_price_rank_toa`)).rows.map((r) => [r.offer_id, r]));
export const dongDuAn = async (c) =>
  (await c.query(`SELECT * FROM offer_price_rank ORDER BY offer_id`)).rows.map(({ computed_at: _a, run_id: _b, ...r }) => r);

/** So một dòng cấp toà/phân khu với kỳ vọng của nhóm; trả mảng lỗi nêu mã tin. */
export function soDongToa(r, kv, id) {
  const loi = [];
  if (!r) return [`${id}: không có dòng`];
  const gan = (a, b) => a != null && Math.abs(Number(a) - b) <= 0.1 + 1e-9 * Math.abs(b);
  if (so(r.n) !== kv.n) loi.push(`${id}: n=${r.n} ≠ ${kv.n}`);
  if (!gan(r.trung_vi, kv.trungVi)) loi.push(`${id}: trung_vi=${r.trung_vi} ≠ ${kv.trungVi}`);
  if (!gan(r.p20, kv.p20)) loi.push(`${id}: p20=${r.p20} ≠ ${kv.p20}`);
  return loi;
}
/** So hạng, dưới trung vị, nhãn của một tin với giá trị `v` trong nhóm `kv`. */
export function soHangToa(r, kv, v, id) {
  const loi = soDongToa(r, kv, id);
  if (!r) return loi;
  const k = kv.cua(v);
  const gan = (a, b) => a != null && Math.abs(Number(a) - b) <= 0.1 + 1e-9 * Math.abs(b);
  if (!gan(r.hang_pct, k.hang)) loi.push(`${id}: hang_pct=${r.hang_pct} ≠ ${k.hang}`);
  if (!gan(r.duoi_trung_vi_pct, k.duoi)) loi.push(`${id}: duoi_trung_vi_pct=${r.duoi_trung_vi_pct} ≠ ${k.duoi}`);
  if ((r.nhan ?? null) !== k.nhan) loi.push(`${id}: nhan=${r.nhan} ≠ ${k.nhan}`);
  return loi;
}
