// kho-thuoc-tinh-du-an — phép đo KTT-AC-1…8 (_acceptance/kho-thuoc-tinh-du-an, DA15).
// DB riêng của lượt, dựng từ db/migrations trên máy chủ của DATABASE_URL (không bao giờ là DB chung): «truoc» tới 170 (có 169 của TS1), «sau» = bản sao
// của «truoc» cộng tệp 171 (KTT_MIG thay bằng bản đột biến). Mỗi ca chạy trong một giao dịch rồi lùi.
// Bảng kỳ vọng viết tay, không đọc từ migration hay sổ.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import pg from "pg";
import YAML from "yaml";

const DB_URL = process.env.DATABASE_URL;
const BO = DB_URL ? false : "thiếu DATABASE_URL — chạy qua db/db-thu.sh";
if (DB_URL) process.env.DBV_PG_SERVER = DB_URL.replace(/\/[^/]*$/, "");
const { GOC, MAY_CHU, taoDbThu, xoaDbThu } = await import("./db-thu-dbv.mjs");
const { RULE_ID, LY_DO, tinhKeThua, chay } = await import("../lib/ke-thua-chu-dau-tu.mjs");
const { checkDb, readMappings } = await import("../lib/vocab-core.mjs");
const { KIEM_TRUONG_NOI, kiemEnum, kiemTruongNut } = await import("../dq-enum-vocab.mjs");
const PIPE = join(import.meta.dirname, "..");
const HOSO = join(GOC, "_acceptance/kho-thuoc-tinh-du-an");
const MIG = process.env.KTT_MIG ?? join(GOC, "db/migrations/171_kho_thuoc_tinh_du_an.sql");
const SQL171 = readFileSync(MIG, "utf8");
// PB37: «truoc» dừng ở 170 còn CHECK khuôn mã nhà cũ (082/088) — áp 172 lên «truoc» (nên cả «sau», bản sao của nó) để toà thử
// mang mã nhà khuôn mới; 172 chỉ đổi ràng buộc và dữ liệu mã nhà, không chạm phần 171 đo.
const SQL172 = readFileSync(join(GOC, "db/migrations/172_doi_khong_gian_upi.sql"), "utf8");
const TRUOC = `oneinvest_dbv_ktt_${process.pid}_truoc`, SAU = `oneinvest_dbv_ktt_${process.pid}_sau`;

// ---------- bảng §3 viết tay: trường → [nơi ghi D/P/T, giá trị đúng, các giá trị ngoài miền, các giá trị biên đúng] ----------
const D = "Subdivision", P = "Complex", T = "Building";
const BANG = {
  builder_name: ["DPT", "Công ty Thử", ["A", " "], ["AB"]],
  unparsed_address: ["DPT", "Số 1 đường Thử", ["", "  "], []],
  street_raw: ["DPT", "Đường Thử", [" "], []],
  street_number: ["DPT", "12A", ["0", " "], []],
  latitude: ["DPT", "21.0278", ["7.99", "24.01", "abc"], ["8", "24"]],
  longitude: ["DPT", "105.8342", ["101.99", "118.01", "abc"], ["102", "118"]],
  lot_size_area: ["DP", "4200000", ["0", "-1", "abc"], ["100001", "0.5"]],
  number_of_units_total: ["DPT", "1200", ["0", "1.5", "-3", "abc"], ["1"]],
  number_of_buildings_total: ["DP", "12", ["0", "1.5", "abc"], ["1"]],
  development_status: ["DPT", "under_construction", ["dang_xay", ""], ["proposed", "site_plan_filed", "site_plan_approved", "completed"]],
  documents_available: ["DPT", "so_hong", ["so_xanh", ""],
    ["so_do", "hop_dong_mua_ban", "cho_so", "quyet_dinh_chu_truong", "giay_phep_xay_dung", "du_dieu_kien_ban"]],
  building_id: ["T", "CT-01", [" "], []],
  short_term_rental_allowed_yn: ["DPT", "true", ["yes", "TRUE"], ["false"]],
  lease_restrictions_yn: ["DPT", "false", ["1"], ["true"]],
  certificate_of_occupancy_yn: ["DPT", "true", ["co"], ["false"]],
  parcel_number: ["DPT", "thửa 12 tờ 3", [" "], []],
  zoning: ["DPT", "đất ở đô thị", [" "], []],
  common_interest: ["DPT", "condominium", ["timeshare"], ["planned_development", "community_apartment"]],
  association_name: ["DPT", "Ban quản trị Thử", [" "], []],
  project_scale: ["D", "dai_do_thi", ["lon"], ["khu_do_thi", "cum_toa", "toa_don"]],
  sales_status: ["DP", "dang_mo_ban", ["mo"], ["sap_mo_ban", "da_ban_het"]],
  handover_date: ["DPT", "2026-05-03", ["2026-02-30", "03/05/2026", "2026-5-3", "2026-13-01", "2026-01-32"], ["2028-02-29", "2026-12-31"]],
  construction_start_date: ["DP", "2024-01-01", ["2026-02-30", "2023-02-29"], ["2026-02-28"]],
  land_use_term: ["DPT", "lau_dai", ["50 năm"], ["co_thoi_han"]],
  land_use_expiration_date: ["DPT", "2074-06-30", ["2026-02-30", "2074-06-31"], ["2074-02-28"]],
  delivery_standard: ["DP", "hoan_thien", ["xin"], ["tho", "co_ban", "day_du_noi_that"]],
  building_coverage_ratio: ["D", "32.5", ["0", "100.01", "-1", "abc"], ["100", "0.01"]],
};
const TRUONG = Object.keys(BANG);
const NOI = { D, P, T };
const duoc = (f, r) => [...BANG[f][0]].some((k) => NOI[k] === r);
/** Trường cũ và nơi ghi ngoài D, P, T mà luật 131 cho phép (viết tay). */
const CU_TIN = { street_raw: ["Property", "Stack", "Unit"], street_number: ["Property", "Stack", "Unit"],
  latitude: ["Property", "Stack", "Unit"], longitude: ["Property", "Stack", "Unit"], lot_size_area: ["Property", "Unit"],
  documents_available: ["Property"] }; // giấy tờ ở tin: TS1 (169), miền chín mã riêng — ca «giấy tờ theo resource»

let a, c; // a = «truoc», c = «sau»
const id = {};
const bld = (n) => `bld_${String(n).padStart(26, "0")}`;
const KHOA = { Property: "S06:ktt-1", Stack: `stk_${"0".repeat(26)}`, Unit: `unt_${"0".repeat(26)}`, Building: bld(1) };
const khoaCua = (r) => (r === D ? `node:${id.du_an}` : r === P ? `node:${id.phan_khu}` : KHOA[r]);

async function noi(ten) {
  const x = new pg.Client({ connectionString: `${MAY_CHU}/${ten}` });
  await x.connect();
  return x;
}
async function quanTri(sql) {
  const x = new pg.Client({ connectionString: `${MAY_CHU}/postgres` });
  await x.connect();
  try { await x.query(sql); } finally { await x.end(); }
}
/** Chạy `fn` trong giao dịch rồi lùi. */
async function trongGd(x, fn) {
  await x.query("BEGIN");
  try { return await fn(); } finally { await x.query("ROLLBACK"); }
}
/** Trả null nếu câu chạy được, thông báo lỗi nếu không; giao dịch vẫn dùng tiếp được. */
async function thu(x, fn) {
  await x.query("SAVEPOINT s");
  try { await fn(); await x.query("RELEASE SAVEPOINT s"); return null; } catch (e) { await x.query("ROLLBACK TO SAVEPOINT s"); return e.message; }
}
async function ghi(x, o) {
  const p = { tier: "fact", method: "source_field", rule: "S08:thu", nguon: undefined, ...o };
  const nguon = p.nguon === undefined ? p.rule?.split(":")[0] : p.nguon;
  const { rows } = await x.query(
    `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, rule_id, evidence, observed_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now()) RETURNING id::int`,
    [p.r, p.k ?? khoaCua(p.r), p.f, p.v, p.tier, p.method, p.rule, nguon ? { nguon } : {}]);
  return rows[0].id;
}
const rut = (x, i, ly = "thử") => x.query("UPDATE field_assertions SET retracted_at = now(), retract_reason = $2 WHERE id = $1", [i, ly]);
const dem = async (x) => (await x.query("SELECT count(*)::int AS n FROM field_assertions")).rows[0].n;
async function nut(x, loai, ten, cha = null, meta = {}) {
  return (await x.query(
    `INSERT INTO asset_nodes (node_type, name, slug, parent_id, meta) VALUES ($1, $2, $2, $3, $4) RETURNING id::int`,
    [loai, `ktt-${ten}`, cha, meta])).rows[0].id;
}
async function toa(x, n, node) {
  await x.query(
    `INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
     VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'mot_loi_khai')`, [bld(n), node]);
  return bld(n);
}

before(async () => {
  if (BO) return;
  if (/:5433\/oneinvest($|\?)/.test(DB_URL)) throw new Error("không chạy trên DB chung — dùng db/db-thu.sh --chay-trong");
  await taoDbThu(TRUOC, { hetSo: 170, thay: null });
  { const x = await noi(TRUOC); try { await x.query(SQL172); } finally { await x.end(); } }
  await quanTri(`DROP DATABASE IF EXISTS ${SAU} WITH (FORCE)`);
  await quanTri(`CREATE DATABASE ${SAU} TEMPLATE ${TRUOC}`);
  a = await noi(TRUOC);
  c = await noi(SAU);
  await c.query(SQL171);
  for (const x of [a, c]) {
    const du_an = await nut(x, "project", "du-an");
    const phan_khu = await nut(x, "subzone", "phan-khu", du_an);
    const pk_con = await nut(x, "subzone", "pk-con", phan_khu);
    const cu = await nut(x, "building", "nut-cu", du_an);
    const nghi = await nut(x, "subzone", "nghi", du_an, { nghi: true });
    if (x === c) Object.assign(id, { du_an, phan_khu, pk_con, cu, nghi });
    await toa(x, 1, du_an);
  }
});
after(async () => {
  for (const x of [a, c]) await x?.end();
  if (!BO) for (const t of [SAU, TRUOC]) await xoaDbThu(t);
});

// ---------- AC-1 ----------
test("KTT-AC-1 ghi được đủ 70 ô, đọc lại đúng", { skip: BO }, () => trongGd(c, async () => {
  const ky = [];
  for (const f of TRUONG) for (const k of BANG[f][0]) ky.push([NOI[k], f, BANG[f][1]]);
  assert.equal(ky.length, 70);
  assert.deepEqual([D, P, T].map((r) => ky.filter((x) => x[0] === r).length), [26, 24, 20]);
  for (const [r, f, v] of ky) {
    const loi = await thu(c, () => ghi(c, { r, f, v }));
    assert.equal(loi, null, `KTT-AC-1 không ghi được ${f} ở ${r}: ${loi}`);
  }
  const { rows } = await c.query(`SELECT resource_name, field, value FROM field_assertions WHERE rule_id = 'S08:thu'`);
  assert.deepEqual(rows.map((x) => [x.resource_name, x.field, x.value].join("|")).sort(), ky.map((x) => x.join("|")).sort());
}));

test("KTT-AC-1 mọi biên đúng, nút building cũ, phân khu dưới phân khu, dự án 4.200.000 m²", { skip: BO }, () => trongGd(c, async () => {
  for (const f of TRUONG) for (const v of BANG[f][3]) {
    const r = duoc(f, D) ? D : T;
    const loi = await thu(c, async () => { await rut(c, await ghi(c, { r, f, v })); });
    assert.equal(loi, null, `KTT-AC-1 biên đúng ${f}=${v}: ${loi}`);
  }
  for (const k of ["cu", "pk_con"]) {
    for (const f of TRUONG.filter((x) => duoc(x, P))) {
      assert.equal(await thu(c, () => ghi(c, { r: P, k: `node:${id[k]}`, f, v: BANG[f][1] })), null, `KTT-AC-1 ${k} không ghi được ${f}`);
    }
  }
  await ghi(c, { r: D, f: "lot_size_area", v: "4200000" });
  const g = (await c.query("SELECT value FROM v_node_attributes WHERE node_id = $1 AND field = 'lot_size_area'", [id.du_an])).rows;
  assert.equal(g[0]?.value, "4200000");
}));

// ---------- AC-2 ----------
test("KTT-AC-2 ô không được phép bị từ chối, thông báo gọi tên trường", { skip: BO }, () => trongGd(c, async () => {
  const n0 = await dem(c);
  let so = 0;
  for (const f of TRUONG) for (const r of ["Property", "Stack", "Unit", T, D, P]) {
    if (duoc(f, r) || CU_TIN[f]?.includes(r)) continue;
    so++;
    const loi = await thu(c, () => ghi(c, { r, f, v: BANG[f][1] }));
    assert.ok(loi?.includes(f), `KTT-AC-2 nơi ghi: ${f} ở ${r} không bị từ chối đúng tên: ${loi}`);
  }
  assert.equal(so, 27 * 6 - 70 - 15);
  for (const f of ["truong_la", "source_system_name", "originating_system_name"]) {
    for (const r of [D, P, T, "Property"]) {
      const loi = await thu(c, () => ghi(c, { r, f, v: "x" }));
      assert.ok(loi && (loi.includes(f) || loi.includes("field_chk")), `KTT-AC-2 trường lạ ${f} ở ${r}: ${loi}`);
    }
  }
  assert.equal(await dem(c), n0);
}));

test("KTT-AC-2 giá trị ngoài miền bị từ chối", { skip: BO }, () => trongGd(c, async () => {
  const n0 = await dem(c);
  for (const f of TRUONG) {
    assert.ok(BANG[f][2].length, f);
    for (const v of BANG[f][2]) for (const r of [D, P, T].filter((x) => duoc(f, x))) {
      if (r === T && f === "builder_name") continue; // chủ đầu tư ở toà giữ luật 082
      const loi = await thu(c, () => ghi(c, { r, f, v }));
      assert.ok(loi?.includes(f), `KTT-AC-2 miền: ${f}=«${v}» ở ${r} không bị từ chối: ${loi}`);
    }
  }
  assert.equal(await dem(c), n0);
}));

test("KTT-AC-2 nút nghỉ bị từ chối", { skip: BO }, () => trongGd(c, async () => {
  const loi = await thu(c, () => ghi(c, { r: P, k: `node:${id.nghi}`, f: "builder_name", v: "Công ty" }));
  assert.ok(loi?.includes(`node:${id.nghi}`) && /nghỉ/.test(loi), `KTT-AC-2 nút nghỉ ghi được: ${loi}`);
}));

test("KTT-AC-2 sai loại nút bị từ chối", { skip: BO }, () => trongGd(c, async () => {
  for (const [r, k] of [[D, id.phan_khu], [D, id.cu], [P, id.du_an], [D, id.pk_con]]) {
    const loi = await thu(c, () => ghi(c, { r, k: `node:${k}`, f: "builder_name", v: "Công ty" }));
    assert.ok(loi?.includes(`node:${k}`), `KTT-AC-2 sai loại nút ghi được: ${r} node:${k}: ${loi}`);
  }
}));

test("KTT-AC-2 khoá nút sai dạng hay nút không có bị từ chối", { skip: BO }, () => trongGd(c, async () => {
  const n0 = await dem(c);
  // mỗi ca ghim đúng lời từ chối gọi tên khoá — lỗi khác (tràn số, luật cũ) không làm ca xanh
  const SAI_DANG = /khoá nút phải là node:<id>/, KHONG_CO = /không có nút/, LECH = /resource không khớp khoá/;
  for (const [k, mau] of [["node:0", SAI_DANG], ["node:012", SAI_DANG], ["node:abc", SAI_DANG], ["node:", SAI_DANG],
    ["node:999999999999", KHONG_CO], ["node:-1", SAI_DANG], [`bld_${"0".repeat(26)}`, LECH], ["S08:x", LECH]]) {
    for (const r of [D, P]) {
      const loi = await thu(c, () => ghi(c, { r, k, f: "builder_name", v: "Công ty" }));
      assert.ok(loi?.includes(k) && mau.test(loi), `KTT-AC-2 khoá ${k} ở ${r} không bị từ chối đúng lời: ${loi}`);
    }
  }
  for (const r of [T, "Property"]) {
    const k = `node:${id.du_an}`;
    const loi = await thu(c, () => ghi(c, { r, k, f: "street_raw", v: "x" }));
    assert.ok(loi?.includes(k) && loi.includes(r) && LECH.test(loi), `KTT-AC-2 khoá nút ở ${r} không bị từ chối đúng lời: ${loi}`);
  }
  assert.equal(await dem(c), n0);
}));

test("KTT-AC-2 phát biểu nút từ nguồn mà thiếu mã nguồn bị từ chối", { skip: BO }, () => trongGd(c, async () => {
  for (const o of [{ rule: null, nguon: "S08" }, { rule: "thu", nguon: "S08" }, { rule: "S08:", nguon: "S08" }, { rule: "S08:x", nguon: null }, { rule: "S08:x", nguon: "S07" }]) {
    const loi = await thu(c, () => ghi(c, { r: D, f: "builder_name", v: "Công ty", ...o }));
    assert.ok(loi?.includes("builder_name") && /mã nguồn/.test(loi), `KTT-AC-2 thiếu mã nguồn ghi được: ${JSON.stringify(o)}: ${loi}`);
  }
  assert.equal(await thu(c, () => ghi(c, { r: D, f: "builder_name", v: "Công ty", method: "hitl", rule: null, nguon: null })), null);
}));

test("KTT-AC-2 giấy tờ theo resource: nút bảy mã dự án, tin chín mã của 169", { skip: BO }, () => trongGd(c, async () => {
  // một trường documents_available, hai miền (171 trên nền 169): mã của bên này ghi vào bên kia bị từ chối, gọi đúng tên trường
  for (const r of [D, P, T]) {
    assert.equal(await thu(c, () => ghi(c, { r, f: "documents_available", v: "so_do" })), null, `KTT-AC-2 giấy tờ dự án ở ${r} không ghi được`);
    const loi = await thu(c, () => ghi(c, { r, f: "documents_available", v: "da_co_so" }));
    assert.ok(loi?.includes("documents_available") && /bảy mã giấy tờ dự án/.test(loi), `KTT-AC-2 mã tin ghi được ở ${r}: ${loi}`);
  }
  assert.equal(await thu(c, () => ghi(c, { r: "Property", f: "documents_available", v: "da_co_so" })), null, "KTT-AC-2 giấy tờ ở tin không ghi được");
  const loi = await thu(c, () => ghi(c, { r: "Property", f: "documents_available", v: "so_do" }));
  assert.ok(loi?.includes("documents_available") && /chín mã pháp lý/.test(loi), `KTT-AC-2 mã dự án ghi được ở tin: ${loi}`);
  for (const r of ["Stack", "Unit"]) {
    const l2 = await thu(c, () => ghi(c, { r, f: "documents_available", v: "da_co_so" }));
    assert.ok(l2?.includes("documents_available") && /không thuộc resource/.test(l2), `KTT-AC-2 giấy tờ ghi được ở ${r}: ${l2}`);
  }
  const nhan = (await c.query("SELECT label_vi FROM ref_lookup WHERE lookup_name = 'assertion_field' AND lookup_value = 'documents_available'")).rows;
  assert.deepEqual(nhan.map((x) => x.label_vi), ["Pháp lý"], "KTT-AC-2 nhãn trường của 169 bị đè");
}));

// ---------- AC-3 ----------
const PHUONG = "ktt-phuong";
/** Danh sách cũ viết tay: [resource, trường, giá trị, được ghi?]. */
const CU = [
  ["Property", "property_type", "apartment", true], ["Property", "bedrooms", "2", true], ["Property", "bedrooms", "hai", false],
  ["Property", "street_raw", "Đường", true], ["Property", "street_number", "12", true], ["Property", "floor_raw", "12", true],
  ["Property", "floor_raw", "0", false], ["Property", "floor_band", "lower", true], ["Property", "floor_band", "x", false],
  ["Property", "latitude", "21", true], ["Property", "latitude", "91", false], ["Property", "stories", "3", true], ["Property", "stories", "0", false],
  ["Property", "lot_size_area", "100000", true], ["Property", "lot_size_area", "100001", false], ["Property", "living_area", "100000", true],
  ["Property", "living_area", "100001", false], ["Property", "building_area_total", "100001", false], ["Property", "direction_faces", "east", true],
  ["Property", "direction_faces", "dong", false], ["Property", "builder_name", "X", false], ["Property", "project_node_id", "@du_an", true],
  ["Property", "project_node_id", "@phan_khu", false], ["Property", "subzone_node_id", "@phan_khu", true], ["Property", "subzone_node_id", "@du_an", false],
  ["Property", "area_id", PHUONG, true], ["Property", "area_id", "khong-co", false],
  ["Property", "universal_property_id", `urn:vnre:upi:1:VN:VN-HN:${bld(1)}`, true], ["Property", "universal_property_id", "urn:x", false],
  ["Property", "universal_property_sub_id", "stk_x:1", false], ["Building", "builder_name", "Chủ đầu tư", true], ["Building", "builder_name", "A", true],
  ["Building", "area_id", PHUONG, true], ["Building", "property_type", "apartment", false], ["Building", "living_area", "50", false],
  ["Building", "lot_size_area", "50", false], ["Building", "universal_property_id", "urn:x", false], ["Building", "floor_raw", "2", false],
  ["Stack", "bedrooms", "2", true], ["Stack", "living_area", "50", false], ["Stack", "area_id", PHUONG, false], ["Stack", "builder_name", "X", false],
  ["Unit", "living_area", "100000", true], ["Unit", "living_area", "100001", false], ["Unit", "lot_size_area", "100000", true],
  ["Unit", "lot_size_area", "100001", false], ["Unit", "direction_faces", "west", true], ["Unit", "area_id", PHUONG, false],
  ["Unit", "project_node_id", "@du_an", false], ["Unit", "floor_raw", "12", true],
];
test("KTT-AC-3 phát biểu kiểu cũ: trước và sau migration cùng kết quả", { skip: BO }, async () => {
  const kq = [];
  for (const x of [a, c]) {
    await trongGd(x, async () => {
      await x.query("INSERT INTO areas (id, region_type, name, country_code) VALUES ('ktt-tinh', 'market', 'x', 'VN')");
      await x.query("INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, 'ktt-tinh', 'submarket', 'x', 'VN')", [PHUONG]);
      const ds = [];
      for (const [r, f, v] of CU) {
        const gt = v.startsWith("@") ? String(id[v.slice(1)]) : v;
        ds.push((await thu(x, () => ghi(x, { r, k: KHOA[r], f, v: gt, rule: `ktt-${ds.length}` }))) === null);
      }
      kq.push(ds);
    });
  }
  CU.forEach(([r, f, v, dung], i) => {
    assert.equal(kq[0][i], dung, `KTT-AC-3 kỳ vọng sai trên DB trước: ${r}.${f}=${v}`);
    assert.equal(kq[1][i], dung, `KTT-AC-3 đổi luật cũ: ${r}.${f}=${v}`);
  });
});

const DAU = `SELECT md5(string_agg(x, E'\\n' ORDER BY x)) AS d FROM (
  SELECT 'c|' || conrelid::regclass || '|' || conname || '|' || pg_get_constraintdef(oid) AS x FROM pg_constraint WHERE connamespace = 'public'::regnamespace
  UNION ALL SELECT 'i|' || indexdef FROM pg_indexes WHERE schemaname = 'public'
  UNION ALL SELECT 'v|' || viewname || '|' || definition FROM pg_views WHERE schemaname = 'public'
  UNION ALL SELECT 't|' || pg_get_triggerdef(oid) FROM pg_trigger WHERE NOT tgisinternal
  UNION ALL SELECT 'f|' || proname || '|' || prosrc FROM pg_proc p WHERE pronamespace = 'public'::regnamespace AND prokind = 'f'
       AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e')
  UNION ALL SELECT 'r|' || lookup_name || '|' || lookup_value || '|' || coalesce(standard_lookup_value, '') || '|' || label_vi FROM ref_lookup) s`;
test("KTT-AC-3 áp lần hai không lỗi, không đổi lược đồ", { skip: BO }, () => trongGd(c, async () => {
  const d1 = (await c.query(DAU)).rows[0].d;
  await ghi(c, { r: D, f: "builder_name", v: "Công ty" });
  const n = await dem(c);
  await c.query(SQL171);
  assert.equal((await c.query(DAU)).rows[0].d, d1);
  assert.equal(await dem(c), n);
}));

// ---------- AC-4 ----------
const xem = async (node, f) => (await c.query("SELECT value, conflict, n_sources FROM v_node_attributes WHERE node_id = $1 AND field = $2", [node, f])).rows;
const N = (v, n = 1) => [{ value: v, conflict: false, n_sources: n }];
const LECH = (n) => [{ value: null, conflict: true, n_sources: n }];
const s = (nguon, v, o = {}) => ({ v, rule: `${nguon}:thu`, ...o });
const ng = (v, ai = "1") => ({ v, method: "hitl", rule: `nguoi-${ai}`, nguon: null });
const suy = (nguon, v) => s(nguon, v, { tier: "inferred", method: "e2_llm" });
function hoanVi(ds) {
  if (ds.length < 2) return [ds];
  return ds.flatMap((x, i) => hoanVi([...ds.slice(0, i), ...ds.slice(i + 1)]).map((r) => [x, ...r]));
}
/** [tên ca, trường, các lời, kỳ vọng] */
const CA4 = [
  ["một nguồn", "builder_name", [s("S08", "An Phát")], N("An Phát")],
  ["hai nguồn cùng giá trị", "builder_name", [s("S08", "An Phát"), s("S07", "an  phát ")], N("An Phát", 2)],
  ["nguồn tự thắng", "builder_name", [s("S08", "An Phát"), s("S07", "Bình Minh")], LECH(2)],
  ["người quyết", "builder_name", [s("S08", "An Phát"), s("S07", "Bình Minh"), ng("Cửu Long")], N("Cửu Long")],
  ["hai người khác nhau", "builder_name", [ng("An Phát", "1"), ng("Bình Minh", "2")], LECH(1)],
  ["lớp suy luận", "builder_name", [suy("S08", "An Phát")], []],
  ["lớp cao thắng lớp thấp", "builder_name", [s("S08", "An Phát"), s("S07", "Bình Minh", { tier: "observed", method: "parser" })], N("An Phát")],
  ["số 100 và 100.0", "lot_size_area", [s("S08", "100"), s("S07", "100.0")], N("100", 2)],
  ["diện tích dưới 1 m²", "lot_size_area", [s("S08", "4200000.2"), s("S07", "4200000.4")], N("4200000.2", 2)],
  ["diện tích lệch", "lot_size_area", [s("S08", "4200000"), s("S07", "4200002")], LECH(2)],
  ["tỉ lệ 32.5 và 32.50", "building_coverage_ratio", [s("S08", "32.5"), s("S07", "32.50")], N("32.5", 2)],
  ["ngày cùng tháng", "handover_date", [s("S08", "2026-05-03"), s("S07", "2026-05-28")], N("2026-05-03", 2)],
  ["ngày khác tháng", "handover_date", [s("S08", "2026-05-31"), s("S07", "2026-06-01")], LECH(2)],
  ["giấy tờ gom hợp", "documents_available", [s("S08", "so_hong"), s("S08", "cho_so", {}), s("S07", "so_do")], N("cho_so,so_do,so_hong", 2)],
  ["giấy tờ có người quyết", "documents_available", [s("S08", "so_hong"), ng("so_do")], N("so_do")],
];
for (const [ten, f, loi, ky] of CA4) {
  test(`KTT-AC-4 ${ten}`, { skip: BO }, async () => {
    for (const ds of hoanVi(loi)) {
      await trongGd(c, async () => {
        for (const o of ds) await ghi(c, { r: D, f, ...o });
        assert.deepEqual(await xem(id.du_an, f), ky, `KTT-AC-4 ${ten}: thứ tự ${ds.map((o) => o.v).join(" → ")}`);
      });
    }
  });
}

test("KTT-AC-4 lời đã rút, nút nghỉ không có dòng", { skip: BO }, () => trongGd(c, async () => {
  const i = await ghi(c, { r: D, f: "builder_name", ...s("S08", "An Phát") });
  await rut(c, i);
  assert.deepEqual(await xem(id.du_an, "builder_name"), []);
  await ghi(c, { r: P, f: "builder_name", ...s("S08", "An Phát") });
  assert.deepEqual(await xem(id.phan_khu, "builder_name"), N("An Phát"));
  const n = await dem(c);
  await c.query(`UPDATE asset_nodes SET meta = meta || '{"nghi": true}' WHERE id = $1`, [id.phan_khu]);
  assert.deepEqual(await xem(id.phan_khu, "builder_name"), []);
  assert.equal((await c.query("SELECT count(*)::int n FROM v_project_attributes WHERE node_id = $1", [id.phan_khu])).rows[0].n, 0);
  assert.equal(await dem(c), n);
}));

test("KTT-AC-4 hai nguồn cùng giá trị là hai dòng sống, rút một còn giá trị", { skip: BO }, async () => {
  // mọi thứ tự ghi của hai nguồn, rút lời ghi trước hay lời ghi sau: kết quả như nhau
  for (const [dau, sau] of hoanVi(["S08", "S07"])) for (const rutDau of [true, false]) {
    await trongGd(c, async () => {
      const i = await ghi(c, { r: D, f: "builder_name", ...s(dau, "An Phát") });
      const j = await ghi(c, { r: D, f: "builder_name", ...s(sau, "An Phát") });
      const thuTu = `ghi ${dau} → ${sau}, rút ${rutDau ? dau : sau}`;
      const { rows } = await c.query("SELECT count(*)::int n FROM field_assertions WHERE subject_key = $1 AND retracted_at IS NULL", [`node:${id.du_an}`]);
      assert.equal(rows[0].n, 2, `KTT-AC-4 hai nguồn cùng giá trị không là hai dòng sống: ${thuTu}`);
      await rut(c, rutDau ? i : j);
      assert.deepEqual(await xem(id.du_an, "builder_name"), N("An Phát"), `KTT-AC-4 rút một mất giá trị: ${thuTu}`);
    });
  }
});

test("KTT-AC-4 một nguồn một giá trị: ghi giá trị mới khi chưa rút thì từ chối, rút rồi ghi thì không lệch", { skip: BO }, async () => {
  // cả hai thứ tự giá trị: giá trị nào ghi trước thì giá trị kia bị từ chối tới khi rút
  for (const [a, b] of hoanVi(["An Phát", "Bình Minh"])) {
    await trongGd(c, async () => {
      const i = await ghi(c, { r: D, f: "builder_name", ...s("S08", a) });
      const loi = await thu(c, () => ghi(c, { r: D, f: "builder_name", v: b, rule: "S08:luat-khac" }));
      assert.match(String(loi), /field_assertions_node_source_uq/, `KTT-AC-4 một nguồn hai giá trị sống: ${a} rồi ${b}`);
      await rut(c, i);
      await ghi(c, { r: D, f: "builder_name", ...s("S08", b) });
      assert.deepEqual(await xem(id.du_an, "builder_name"), N(b), `KTT-AC-4 rút rồi ghi mà lệch: ${a} rồi ${b}`);
    });
  }
});

/** [tên, lời vĩ độ, lời kinh độ, kỳ vọng vĩ độ, kỳ vọng kinh độ] */
const CAP = [
  ["đủ cặp", [s("S08", "21.00001")], [s("S08", "105.1")], N("21.00001"), N("105.1")],
  ["cùng giá trị sau làm tròn 4 số lẻ", [s("S08", "21.00001"), s("S07", "21.00002")], [s("S08", "105.1"), s("S07", "105.10")], N("21.00001", 2), N("105.1", 2)],
  ["lệch một bên thì cả cặp lệch", [s("S08", "21"), s("S07", "21.5")], [s("S08", "105"), s("S07", "105")], LECH(2), LECH(2)],
  ["thiếu một bên thì cả cặp trống", [s("S08", "21")], [], N(null), []],
  ["hai nửa của hai nguồn thì trống", [s("S08", "21")], [s("S07", "105")], N(null), N(null)],
  ["người quyết một bên thì trống", [s("S08", "21"), ng("22")], [s("S08", "105")], N(null), N(null)],
];
for (const [ten, vi, kinh, kv, kk] of CAP) {
  test(`KTT-AC-4 toạ độ: ${ten}`, { skip: BO }, async () => {
    // mọi hoán vị thứ tự ghi của cả cặp (vĩ độ, kinh độ xen nhau, nguồn nào trước): kết quả bằng nhau
    const loi = [...vi.map((o) => ({ f: "latitude", ...o })), ...kinh.map((o) => ({ f: "longitude", ...o }))];
    for (const ds of hoanVi(loi)) {
      await trongGd(c, async () => {
        for (const o of ds) await ghi(c, { r: D, ...o });
        const thuTu = ds.map((o) => `${o.f}=${o.v}`).join(" → ");
        assert.deepEqual(await xem(id.du_an, "latitude"), kv, `KTT-AC-4 toạ độ: ${ten}: vĩ độ, thứ tự ${thuTu}`);
        assert.deepEqual(await xem(id.du_an, "longitude"), kk, `KTT-AC-4 toạ độ: ${ten}: kinh độ, thứ tự ${thuTu}`);
      });
    }
  });
}

test("KTT-AC-4 v_project_attributes: một dòng mỗi nút đang dùng, cột khớp bảng §3, giấy tờ gom hợp", { skip: BO }, () => trongGd(c, async () => {
  const cot = (await c.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'v_project_attributes'`)).rows.map((r) => r.column_name);
  assert.deepEqual(cot.sort(), ["node_id", "node_type", ...TRUONG.filter((f) => f !== "building_id")].sort());
  const { rows: [n] } = await c.query(`SELECT (SELECT count(*)::int FROM v_project_attributes) AS v, (SELECT count(DISTINCT node_id)::int FROM v_project_attributes) AS k,
    (SELECT count(*)::int FROM asset_nodes WHERE meta ->> 'nghi' IS DISTINCT FROM 'true') AS dung`);
  assert.ok(n.dung >= 5);
  assert.deepEqual([n.v, n.k], [n.dung, n.dung]);
  for (const f of TRUONG.filter((x) => duoc(x, D))) await ghi(c, { r: D, f, v: BANG[f][1] });
  await ghi(c, { r: D, f: "documents_available", ...s("S07", "so_do") });
  const { rows: [dong] } = await c.query("SELECT * FROM v_project_attributes WHERE node_id = $1", [id.du_an]);
  for (const f of TRUONG.filter((x) => duoc(x, D) && x !== "documents_available")) assert.equal(dong[f], BANG[f][1], f);
  assert.equal(dong.documents_available, "so_do,so_hong");
}));

// ---------- AC-5, AC-6: hàm thuần ----------
const nutMap = (ds) => new Map(Object.entries(ds).map(([k, v]) => [Number(k), { node_type: "subzone", parent_id: null, nghi: false, catalog_tier: "xac_minh", ...v }]));
const gt = (v, i = [1]) => ({ value: v, conflict: false, assertion_ids: i });
const tk = (node_id, status = "active") => [{ building_key: "b", status, node_id }];
const R0 = { rieng: new Map(), dangSong: [] };
test("KTT-AC-5 hàm thuần: vòng parent_id dừng ở 16 nấc, đếm vào lệch", () => {
  const nut = nutMap({ 1: { parent_id: 2 }, 2: { parent_id: 1 } });
  assert.deepEqual(tinhKeThua({ toa: tk(1), nut, giaTri: new Map(), ...R0 }), { ghi: [], rut: [], lech: ["b"], mauThuan: [] });
  const sau = nutMap(Object.fromEntries(Array.from({ length: 16 }, (_, i) => [i + 1, { parent_id: i < 15 ? i + 2 : null, node_type: i < 15 ? "subzone" : "project" }])));
  assert.equal(tinhKeThua({ toa: tk(1), nut: sau, giaTri: new Map([[16, gt("X")]]), ...R0 }).ghi[0].value, "X");
});
test("KTT-AC-5 hàm thuần: toà không có nút, nút không có trong danh bạ thì không ghi", () => {
  for (const n of [null, 99]) assert.deepEqual(tinhKeThua({ toa: tk(n), nut: new Map(), giaTri: new Map(), ...R0 }).ghi, []);
});
test("KTT-AC-5 hàm thuần: chủ đầu tư riêng cùng tên khác hoa thường không tính là mâu thuẫn", () => {
  const p = { toa: tk(1), nut: nutMap({ 1: { node_type: "project" } }), giaTri: new Map([[1, gt("An Phát")]]), dangSong: [] };
  assert.deepEqual(tinhKeThua({ ...p, rieng: new Map([["b", ["an  phát"]]]) }).mauThuan, []);
  assert.deepEqual(tinhKeThua({ ...p, rieng: new Map([["b", ["Khác"]]]) }).mauThuan, ["b"]);
});

// ---------- AC-5: lệnh thật trên DB ----------
/** Cảnh bảy toà: khoá kỳ vọng viết tay. */
async function canh(x) {
  const cha = await nut(x, "project", "cha");
  const da = await nut(x, "project", "da", cha);
  const pk = await nut(x, "subzone", "pk", da);
  const pkc = await nut(x, "subzone", "pkc", pk);
  const cu = await nut(x, "building", "cu", da);
  const trong = await nut(x, "project", "trong", cha);
  const daLech = await nut(x, "project", "da-lech");
  const pkLech = await nut(x, "subzone", "pk-lech", daLech);
  const g = {};
  g.cha = await ghi(x, { r: D, k: `node:${cha}`, f: "builder_name", ...s("S08", "Cha") });
  g.da = await ghi(x, { r: D, k: `node:${da}`, f: "builder_name", ...s("S08", "Dự án") });
  g.pk = await ghi(x, { r: P, k: `node:${pk}`, f: "builder_name", ...s("S08", "Phân khu") });
  await ghi(x, { r: D, k: `node:${daLech}`, f: "builder_name", ...s("S08", "Trên lệch") });
  await ghi(x, { r: P, k: `node:${pkLech}`, f: "builder_name", ...s("S08", "A một") });
  await ghi(x, { r: P, k: `node:${pkLech}`, f: "builder_name", ...s("S07", "B hai") });
  const ds = { da: [11, da], pk: [12, pk], pkc: [13, pkc], cu: [14, cu], trong: [15, trong], lech: [16, pkLech], rieng: [17, da] };
  for (const [n, nd] of Object.values(ds)) await toa(x, n, nd);
  await ghi(x, { r: T, k: bld(17), f: "builder_name", v: "Riêng", rule: "S09:thu" });
  return { cha, da, pk, pkc, cu, trong, daLech, pkLech, g,
    ky: [[bld(11), "Dự án", da, g.da], [bld(12), "Phân khu", pk, g.pk], [bld(13), "Phân khu", pk, g.pk], [bld(14), "Dự án", da, g.da]] };
}
const song = async (x) => (await x.query(
  `SELECT subject_key, value, (evidence ->> 'node_id')::int AS nd, evidence -> 'assertion_ids' AS ids, evidence_tier, method FROM field_assertions
    WHERE rule_id = $1 AND retracted_at IS NULL ORDER BY 1`, [RULE_ID])).rows;
/** Lệnh trong giao dịch của ca: BEGIN, COMMIT, ROLLBACK của lệnh thành điểm lưu. */
const nhung = (x) => ({
  query: (q, p) => x.query(q === "BEGIN" ? "SAVEPOINT lenh" : q === "COMMIT" ? "RELEASE SAVEPOINT lenh" : q === "ROLLBACK" ? "ROLLBACK TO SAVEPOINT lenh" : q, p),
});
const lenh = (x, ghiThat = true) => chay({ client: nhung(x), ghi: ghiThat });
const bam = async (x) => (await x.query("SELECT md5(coalesce(string_agg(f::text, E'\\n' ORDER BY id), '')) AS d FROM field_assertions f")).rows[0].d;

test("KTT-AC-5 bảy ca toà: nút gần nhất, không leo qua dự án, không qua nút lệch, không đè toà có giá trị", { skip: BO }, () => trongGd(c, async () => {
  const x = await canh(c);
  const d0 = await bam(c);
  const dem0 = await lenh(c, false);
  assert.equal(await bam(c), d0, "KTT-AC-5 không --ghi mà bảng đổi");
  const kq = await lenh(c);
  const rows = await song(c);
  const co = new Set(rows.map((r) => r.subject_key));
  // ba ca có tên kiểm trước số đếm, để đột biến của từng ca đỏ đúng tên ca
  assert.ok(!co.has(bld(15)), "KTT-AC-5 leo qua dự án cha");
  assert.ok(!co.has(bld(16)), "KTT-AC-5 nhảy qua nút lệch");
  assert.ok(!co.has(bld(17)), "KTT-AC-5 đè toà có giá trị");
  assert.equal(dem0.ghi, 4, "KTT-AC-5 đếm sai khi không ghi");
  assert.deepEqual(rows.map((r) => [r.subject_key, r.value, r.nd, r.ids[0]]), x.ky);
  assert.ok(rows.every((r) => r.evidence_tier === "inferred" && r.method === "registry_inherit" && r.ids.length === 1));
  assert.deepEqual(kq.lech, [bld(16)]);
  assert.deepEqual(kq.mauThuan, [bld(17)]);
}));

test("KTT-AC-5 đích ngoài máy: thoát khác 0, không mở kết nối", async () => {
  let luot = 0;
  const sv = createServer((k) => { luot++; k.destroy(); });
  await new Promise((r) => sv.listen(0, "127.0.0.1", r));
  // ngoai.test không phải máy này theo tên; PGHOSTADDR không được pg dùng, nên cổng nghe chỉ có lượt khi lệnh nối thật
  const cong = sv.address().port;
  const chayLenh = (url) => new Promise((r) => {
    const p = spawn(process.execPath, [join(PIPE, "ke-thua-chu-dau-tu.mjs"), "--ghi"], { env: { ...process.env, DATABASE_URL: url }, stdio: ["ignore", "pipe", "pipe"] });
    let ra = "";
    p.stderr.on("data", (b) => { ra += b; });
    p.on("close", (ma) => r({ ma, ra }));
  });
  // Bảng ca [đích, vai] — đích giả trên cổng nghe của ca, không phải chuỗi nối DB chung (dòng bảng dữ liệu theo lưới DT-AC-7).
  // 127.0.0.2 không nằm trong danh sách máy này; đối chứng: cùng cổng qua 127.0.0.1 thì lệnh có nối
  const CA_DICH = [
    [`postgres://u:mk@127.0.0.2:${cong}/oneinvest`, "ngoai"],
    [`postgres://u:mk@localhost:${cong}/oneinvest?host=ngoai.test`, "ngoai"],
    [`postgres://u:mk@ngoai.test:${cong}/oneinvest`, "ngoai"],
    [`postgres://u:mk@127.0.0.1:${cong}/oneinvest`, "doi-chung"],
  ];
  try {
    for (const [url] of CA_DICH.filter(([, vai]) => vai === "ngoai")) {
      const kq = await chayLenh(url);
      assert.equal(kq.ma, 2, `KTT-AC-5 đích ngoài máy không bị chặn: ${kq.ra}`);
      assert.ok(!kq.ra.includes("mk@"));
    }
    assert.equal(luot, 0, "KTT-AC-5 đích ngoài máy mà đã mở kết nối");
    const doi = await chayLenh(CA_DICH.find(([, vai]) => vai === "doi-chung")[0]);
    assert.notEqual(doi.ma, 0);
    assert.ok(luot > 0, "đối chứng: cổng nghe không đếm được lượt nối");
  } finally { sv.close(); }
});

// ---------- AC-6 ----------
const motDongMoiToa = async (x) => {
  const { rows } = await x.query(`SELECT subject_key FROM field_assertions WHERE rule_id = $1 AND retracted_at IS NULL GROUP BY 1 HAVING count(*) > 1`, [RULE_ID]);
  assert.deepEqual(rows, [], "KTT-AC-6 còn dòng cũ: hai dòng kế thừa sống ở một toà");
};
test("KTT-AC-6 chạy lại 0 dòng mới; kế thừa không thành căn cứ của nút", { skip: BO }, () => trongGd(c, async () => {
  await canh(c);
  const xemNut = async () => (await c.query("SELECT * FROM v_node_attributes ORDER BY node_id, field")).rows;
  const t = await xemNut();
  await lenh(c);
  assert.deepEqual(await xemNut(), t, "KTT-AC-6 kế thừa quay lại nút");
  const d = await bam(c);
  const kq = await lenh(c);
  assert.deepEqual([kq.ghi, kq.rut], [0, 0]);
  assert.equal(await bam(c), d);
}));
/** [tên, đổi gì, toà, lý do rút, giá trị sống sau (null = không còn)] */
const DOI = [
  ["giá trị đổi", async (x) => { await rut(c, x.g.da); await ghi(c, { r: D, k: `node:${x.da}`, f: "builder_name", ...s("S08", "Mới") }); }, 11, LY_DO.doi, "Mới"],
  ["toà đổi nút", async (x) => c.query("UPDATE asset_nodes SET parent_id = $1 WHERE id = $2", [x.cha, x.cu]), 14, LY_DO.doi, "Cha"],
  ["nút nghỉ", async (x) => c.query(`UPDATE asset_nodes SET meta = meta || '{"nghi": true}' WHERE id = $1`, [x.pk]), 12, LY_DO.doi, "Dự án"],
  ["nút thành lệch", async (x) => ghi(c, { r: P, k: `node:${x.pk}`, f: "builder_name", ...s("S07", "Khác") }), 12, LY_DO.lech, null],
  ["phát biểu gốc rút", async (x) => rut(c, x.g.da), 11, LY_DO.mat, null],
  ["toà có chủ đầu tư riêng", async () => ghi(c, { r: T, k: bld(11), f: "builder_name", v: "Riêng mới", rule: "S09:x" }), 11, LY_DO.rieng, null],
  ["toà gộp", async () => c.query("UPDATE buildings SET status = 'merged', merged_into = $2 WHERE building_key = $1", [bld(11), bld(12)]), 11, LY_DO.toa, null],
  ["toà nghỉ", async () => c.query("UPDATE buildings SET status = 'retired' WHERE building_key = $1", [bld(11)]), 11, LY_DO.toa, null],
];
for (const [ten, doi, n, lyDo, con] of DOI) {
  test(`KTT-AC-6 ${ten}: dòng cũ rút kèm lý do`, { skip: BO }, () => trongGd(c, async () => {
    const x = await canh(c);
    await lenh(c);
    const cu = (await c.query("SELECT id FROM field_assertions WHERE rule_id = $1 AND subject_key = $2", [RULE_ID, bld(n)])).rows[0].id;
    await doi(x);
    await lenh(c);
    const dong = (await c.query("SELECT retracted_at, retract_reason FROM field_assertions WHERE id = $1", [cu])).rows[0];
    assert.ok(dong.retracted_at, `KTT-AC-6 còn dòng cũ: ${ten}`);
    assert.equal(dong.retract_reason, lyDo);
    const moi = (await song(c)).filter((r) => r.subject_key === bld(n));
    assert.deepEqual(moi.map((r) => r.value), con === null ? [] : [con]);
    await motDongMoiToa(c);
    const l = await lenh(c);
    assert.deepEqual([l.ghi, l.rut], [0, 0]);
  }));
}
test("KTT-AC-6 hai lượt --ghi cùng lúc không nhân dòng", { skip: BO }, async () => {
  const ten = `oneinvest_dbv_ktt_${process.pid}_hai`;
  await c.end();
  await quanTri(`CREATE DATABASE ${ten} TEMPLATE ${SAU}`);
  c = await noi(SAU);
  const [x, y] = [await noi(ten), await noi(ten)];
  try {
    await canh(x);
    const kq = await Promise.all([chay({ client: x, ghi: true }), chay({ client: y, ghi: true })]);
    assert.deepEqual(kq.map((k) => k.ghi).sort(), [0, 4]);
    assert.equal((await song(x)).length, 4);
    await motDongMoiToa(x);
  } finally {
    await x.end(); await y.end();
    await xoaDbThu(ten);
  }
});

// ---------- AC-7 ----------
const LN = "Hưng Yên (cũ) — sáp nhập Hà Nội 2025";
test("KTT-AC-7 Ecopark mất legal_note, ops_audit giữ giá trị cũ, meta nút khác không đổi", { skip: BO }, async () => {
  const tr = (await a.query("SELECT meta ->> 'legal_note' AS v FROM asset_nodes WHERE slug = 'ecopark'")).rows[0];
  assert.equal(tr.v, LN, "tiền đề: 026 gieo legal_note");
  const sa = (await c.query("SELECT meta FROM asset_nodes WHERE slug = 'ecopark'")).rows[0];
  assert.deepEqual(sa.meta, { city: "hanoi" });
  const so = (await c.query("SELECT detail FROM ops_audit WHERE action = 'asset_nodes:go-legal-note'")).rows;
  assert.equal(so.length, 1);
  assert.equal(so[0].detail.legal_note, LN);
  const bm = (x) => x.query("SELECT md5(string_agg(slug || meta::text, E'\\n' ORDER BY slug)) AS d FROM asset_nodes WHERE slug <> 'ecopark'");
  assert.equal((await bm(c)).rows[0].d, (await bm(a)).rows[0].d);
});
test("KTT-AC-7 legal_note khác giá trị đã biết: migration dừng, giá trị còn nguyên", { skip: BO }, () => trongGd(a, async () => {
  await a.query(`UPDATE asset_nodes SET meta = jsonb_set(meta, '{legal_note}', '"giá trị lạ"') WHERE slug = 'ecopark'`);
  const loi = await thu(a, () => a.query(SQL171));
  assert.ok(loi?.includes("legal_note"), `KTT-AC-7 migration không dừng: ${loi}`);
  assert.equal((await a.query("SELECT meta ->> 'legal_note' AS v FROM asset_nodes WHERE slug = 'ecopark'")).rows[0].v, "giá trị lạ");
}));
test("KTT-AC-7 rào: khoá trùng tên trường không ghi được vào meta", { skip: BO }, () => trongGd(c, async () => {
  for (const k of [...TRUONG, "legal_note"]) {
    const l1 = await thu(c, () => nut(c, "project", `rao-${k}`, null, { [k]: "x" }));
    assert.ok(l1?.includes(k), `KTT-AC-7 rào INSERT hở: ${k}: ${l1}`);
    const l2 = await thu(c, () => c.query("UPDATE asset_nodes SET meta = meta || $2 WHERE id = $1", [id.du_an, { [k]: "x" }]));
    assert.ok(l2?.includes(k), `KTT-AC-7 rào UPDATE hở: ${k}: ${l2}`);
  }
  assert.equal(await thu(c, () => nut(c, "project", "diem", null, { diem: { lng: 105, lat: 21 }, city: "hanoi" })), null);
}));
test("KTT-AC-7 rào: nút mang khoá cấm từ trước sửa được khoá khác, không sửa được khoá cấm", { skip: BO }, () => trongGd(c, async () => {
  await c.query("ALTER TABLE asset_nodes DISABLE TRIGGER asset_nodes_meta_162");
  const n = await nut(c, "project", "cu-cam", null, { zoning: "cũ" });
  await c.query("ALTER TABLE asset_nodes ENABLE TRIGGER asset_nodes_meta_162");
  assert.equal(await thu(c, () => c.query(`UPDATE asset_nodes SET meta = meta || '{"city": "hanoi"}' WHERE id = $1`, [n])), null);
  const loi = await thu(c, () => c.query(`UPDATE asset_nodes SET meta = meta || '{"zoning": "mới"}' WHERE id = $1`, [n]));
  assert.ok(loi?.includes("«zoning»") && /phải ghi thành phát biểu/.test(loi), `KTT-AC-7 khoá cấm sửa được hay từ chối sai lời: ${loi}`);
  assert.equal(await thu(c, () => c.query(`UPDATE asset_nodes SET meta = meta - 'zoning' WHERE id = $1`, [n])), null);
}));
test("KTT-AC-7 rào: meta không phải object không làm nổ", { skip: BO }, () => trongGd(c, async () => {
  assert.equal(await thu(c, () => c.query(`UPDATE asset_nodes SET meta = '[]' WHERE id = $1`, [id.du_an])), null);
  assert.equal(await thu(c, () => c.query(`UPDATE asset_nodes SET meta = '{"city": "x"}' WHERE id = $1`, [id.du_an])), null);
}));
test("KTT-AC-7 chạy lại 026 không lỗi, Ecopark vẫn không có legal_note", { skip: BO }, () => trongGd(c, async () => {
  const loi = await thu(c, () => c.query(readFileSync(join(GOC, "db/migrations/026_asset_nodes.sql"), "utf8")));
  assert.equal(loi, null, `KTT-AC-7 chạy lại 026 lỗi: ${loi}`);
  assert.equal((await c.query("SELECT meta ? 'legal_note' AS co FROM asset_nodes WHERE slug = 'ecopark'")).rows[0].co, false);
}));

// ---------- AC-8 ----------
const SO = YAML.parse(readFileSync(process.env.KTT_SO ?? join(PIPE, "mappings.yaml"), "utf8")).node_attributes;
const DD = JSON.parse(readFileSync(join(HOSO, "discovery/dd-2.1-trich.json"), "utf8"));
/** Field RESO của từng trường, viết tay theo thiết kế §3. */
const RESO = { builder_name: "BuilderName", unparsed_address: "UnparsedAddress", street_raw: "StreetName", street_number: "StreetNumber",
  latitude: "Latitude", longitude: "Longitude", lot_size_area: "LotSizeArea", number_of_units_total: "NumberOfUnitsTotal",
  number_of_buildings_total: "NumberOfBuildingsTotal", development_status: "DevelopmentStatus", documents_available: "DocumentsAvailable",
  building_id: "BuildingId", short_term_rental_allowed_yn: "ShortTermRentalAllowedYN", lease_restrictions_yn: "LeaseRestrictionsYN",
  certificate_of_occupancy_yn: "CertificateOfOccupancyYN", parcel_number: "ParcelNumber", zoning: "Zoning", common_interest: "CommonInterest",
  association_name: "AssociationName" };
test("KTT-AC-8 mỗi trường có trong sổ, đúng field RESO, đúng nơi", () => {
  assert.deepEqual(Object.keys(SO.fields).sort(), [...TRUONG].sort());
  const co = new Set(DD.building_fields.map((x) => `${x.resource}.${x.field}`));
  for (const f of TRUONG) {
    const m = SO.fields[f];
    assert.deepEqual([...m.noi].sort(), [...BANG[f][0]].map((k) => NOI[k]).sort(), `KTT-AC-8 sai nơi: ${f}`);
    assert.equal(m.dd, RESO[f] ?? null, `KTT-AC-8 sai field RESO: ${f}`);
    if (m.dd) assert.ok(co.has(`${m.dd_resource}.${m.dd}`), `KTT-AC-8 DD 2.1 không có ${m.dd_resource}.${m.dd}`);
  }
  assert.deepEqual(Object.keys(KIEM_TRUONG_NOI).sort(), [...TRUONG].sort());
});
/** dd-2.1.json gốc (gitignored, research-local của checkout chính); DD_JSON đè đường. */
const DD_GOC = process.env.DD_JSON ?? join(homedir(), "dev/onehub-invest/research-local/reso/dd-2.1.json");
// Chỉ CI được bỏ qua khi vắng tệp gốc (gitignored, giấy phép RESO); máy thu, M5 vẫn đo thật, vắng tệp ngoài CI vẫn đỏ
// (sổ d-20261210T140834Z-26, chờ Mạnh duyệt).
const BO_DD_GOC = process.env.CI && !existsSync(DD_GOC) ? "CI không có dd-2.1.json gốc ở research-local — đối chiếu bản trích chạy ở làn ghim M5" : false;
test("KTT-AC-8 bản trích DD 2.1 rút đúng từ dd-2.1.json gốc", { skip: BO_DD_GOC }, () => {
  assert.ok(existsSync(DD_GOC), `KTT-AC-8 thiếu dd-2.1.json gốc ở ${DD_GOC}: không đối chiếu được bản trích`);
  const buf = readFileSync(DD_GOC);
  assert.equal(createHash("sha256").update(buf).digest("hex"), DD.sha256, "KTT-AC-8 băm dd-2.1.json gốc khác băm ghi trong bản trích");
  const g = JSON.parse(buf.toString("utf8"));
  assert.equal(g.generatedOn, DD.generatedOn, "KTT-AC-8 generatedOn của bản trích khác tệp gốc");
  const kieu = (x) => x.replace(/^Edm\./, "").replace(/^org\.reso\.metadata\.enums\./, "");
  const goc = new Map(g.fields.map((x) => [`${x.resourceName}.${x.fieldName}`, kieu(x.type)]));
  for (const x of DD.building_fields)
    assert.equal(goc.get(`${x.resource}.${x.field}`), x.type, `KTT-AC-8 bản trích có ${x.resource}.${x.field}:${x.type} mà gốc không có đúng như vậy`);
  for (const [ten, ds] of Object.entries(DD.lookups)) {
    const gv = g.lookups.filter((l) => l.lookupName === `org.reso.metadata.enums.${ten}`).map((l) => l.lookupValue).sort();
    assert.deepEqual([...ds].sort(), gv, `KTT-AC-8 lookup ${ten} của bản trích khác gốc`);
  }
  for (const r of DD.khong_co.resource) assert.ok(!g.resources.includes(r), `KTT-AC-8 bản trích nói gốc không có resource ${r} mà gốc có`);
  for (const f of DD.khong_co.field) assert.ok(!g.fields.some((x) => x.fieldName === f), `KTT-AC-8 bản trích nói gốc không có field ${f} mà gốc có`);
});
test("KTT-AC-8 mỗi extension đủ sáu điều kiện", () => {
  const ext = [...Object.entries(SO.fields).filter(([, v]) => !v.dd), ...Object.entries(SO.resources)];
  assert.equal(ext.length, 10);
  for (const [f, v] of ext) {
    const khuc = String(v.rationale).split(/\((?=[1-6]\))/).slice(1);
    assert.deepEqual(khuc.map((k) => k[0]), ["1", "2", "3", "4", "5", "6"], `KTT-AC-8 thiếu điều kiện: ${f}`);
    assert.ok(khuc.every((k) => k.slice(2).trim().length >= 12), `KTT-AC-8 điều kiện rỗng: ${f}`);
  }
});
test("KTT-AC-8 DB thử khớp sổ; mã trong trigger bằng mã trong sổ", { skip: BO }, async () => {
  const reg = readMappings(GOC);
  const truc = ["assertion_field", "project_scale", "sales_status", "land_use_term", "delivery_standard", "development_status", "common_interest", "project_documents"];
  const truongCua = (t) => (t === "project_documents" ? "documents_available" : t); // trục của giấy tờ ở nút (171)
  const lech = (await checkDb(c, reg)).filter((x) => truc.includes(x.axis));
  assert.deepEqual(lech, []);
  const than = (await c.query("SELECT prosrc FROM pg_proc WHERE proname = 'field_assertions_node_162'")).rows[0].prosrc;
  for (const t of truc.slice(1)) {
    const m = than.match(new RegExp(`NEW\\.field = '${truongCua(t)}' THEN\\s+sai := NEW\\.value NOT IN \\(([^)]*)\\)`));
    assert.deepEqual([...(m?.[1] ?? "").matchAll(/'([^']+)'/g)].map((x) => x[1]).sort(), reg.axes.find((x) => x.name === t).values.map((v) => v.code).sort(), t);
  }
});
test("KTT-AC-8 kiểm đêm đỏ khi trường ngoài sổ, sai nơi, giá trị ngoài miền", { skip: BO }, async () => {
  const cot = { bang: "field_assertions", cot: "field", truc: "assertion_field" };
  await trongGd(c, async () => {
    assert.equal((await kiemTruongNut(c)).status, "pass");
    assert.equal((await kiemEnum(c, cot)).status, "pass");
  });
  const chenThang = (f, r, v, k) => trongGd(c, async () => {
    await c.query("ALTER TABLE field_assertions DISABLE TRIGGER USER");
    await c.query("ALTER TABLE field_assertions DROP CONSTRAINT field_assertions_field_chk");
    await ghi(c, { r, f, v, k });
    const n = await kiemTruongNut(c), e = await kiemEnum(c, cot);
    const ds = (await c.query("SELECT check_name FROM dq_check_results WHERE status = 'fail' AND entity = 'field_assertions' ORDER BY 1")).rows.map((x) => x.check_name);
    return { n, e, ds };
  });
  assert.deepEqual((await chenThang("truong_la", D, "x")).ds, ["enum-vocab:field", "node-attribute:noi-ghi"], "KTT-AC-8 trường ngoài sổ");
  assert.deepEqual((await chenThang("project_scale", P, "toa_don")).ds, ["node-attribute:noi-ghi"], "KTT-AC-8 trường sai nơi");
  assert.deepEqual((await chenThang("handover_date", "Property", "2026-05-03")).ds, ["node-attribute:noi-ghi"], "KTT-AC-8 trường dự án ở tin");
  assert.deepEqual((await chenThang("project_scale", D, "lon")).ds, ["node-attribute:gia-tri"], "KTT-AC-8 giá trị ngoài miền");
  assert.deepEqual((await chenThang("documents_available", D, "da_co_so")).ds, ["node-attribute:gia-tri"], "KTT-AC-8 mã tin ở nút");
  assert.deepEqual((await chenThang("documents_available", "Property", "da_co_so")).ds, [], "KTT-AC-8 giấy tờ ở tin (169) bị coi là lệch");
});
