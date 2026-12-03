// muc-gan.itest.mjs — hồ sơ _acceptance/chi-so-muc-gan (DA14, gánh DF7): dòng do1-muc-gan do do-hang-ngay.mjs ghi, và «Có phường» của
// 600_data_flow.sql chỉ nhận khu cấp phường. Chỉ chạy trên DB của riêng lượt (bash db/db-thu.sh oneinvest_suite_<tên> --chay-trong …).
// Lược đồ tạm `dg14_<pid>` đứng TRƯỚC public trong search_path: tin rao (bảng bản ghi + view sống dựng từ đúng định nghĩa của public),
// khu vực, danh bạ và phát biểu (bảng chép khuôn kèm trigger kiểm giá trị), ba view gắn offer_project · offer_building · offer_unit dựng
// từ ĐÚNG định nghĩa của public; gắn đi qua bên ghi thật (ghiGan của toà và của trục căn), nên tin xung đột có muc NULL như máy thu. Mọi bảng khác (mẫu soát, nhãn bạc, sổ nguồn…) là của public — DB trống từ migration — nên lượt do-hang-ngay là lượt thật.
// Đột biến đi qua dotBien của chính bên ghi hoặc thay chữ trên chính văn bản 600, rồi qua cùng phép kiểm với chiều xanh.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { after, before, test } from "node:test";

import pg from "pg";

import { doHangNgay } from "../do-hang-ngay.mjs";
import { ngayVn } from "../lib/do-hang-ngay.mjs";
import { writeAssertions } from "../lib/assert.mjs";
import { RULE as RULE_TOA } from "../lib/ghep-tin-danh-muc.mjs";
import { dongPhatBieu as dongToa, ghiGan as ghiToa } from "../lib/ghep-tin-danh-muc-ghi.mjs";
import { RULE as RULE_CAN } from "../lib/ghep-tin-truc-can.mjs";
import { dongPhatBieu as dongCan, ghiGan as ghiCan } from "../lib/ghep-tin-truc-can-ghi.mjs";
import { luiNgay, MUC, NGUON, sqlDem } from "../lib/muc-gan.mjs";
import { chayLamTuoi } from "../refresh-data-flow.mjs";
import { localReadSql } from "../sync-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) {
  throw new Error("muc-gan.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*, không chạy trên oneinvest");
}

const GOC = join(import.meta.dirname, "..", "..");
const SQL600 = readFileSync(join(GOC, "pipeline/sql/600_data_flow.sql"), "utf8");
const KIEM = "do1-muc-gan";
const S = `dg14_${process.pid}`;
const D = "2026-11-20";
const BANG_LIKE = ["sale_offer_records", "areas", "stg_zalo_posts", "stg_chotot_ads", "stg_abnb_listings", "listings", "property_offers",
  "enrichment_proposals"];

let admin;
before(async () => {
  admin = new pg.Client({ connectionString: DB_URL });
  await admin.connect();
  const { rows: [v] } = await admin.query(`SELECT pg_get_viewdef('public.sale_offers'::regclass, true) AS def`);
  await admin.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`);
  await admin.query(`CREATE SCHEMA ${S}`);
  // areas chép cả khoá chính: gieo trùng mã thì lỗi ngay, không nhân đôi dòng khi nối.
  for (const t of BANG_LIKE) await admin.query(`CREATE TABLE ${S}.${t} (LIKE public.${t} ${t === "areas" ? "INCLUDING ALL" : "INCLUDING DEFAULTS"})`);
  await admin.query(`CREATE TABLE ${S}.offer_price_rank (LIKE public.offer_price_rank INCLUDING DEFAULTS INCLUDING CONSTRAINTS INCLUDING INDEXES)`);
  await admin.query(`CREATE TABLE ${S}.dq_check_results (LIKE public.dq_check_results INCLUDING ALL)`);
  await admin.query(`CREATE TABLE ${S}.data_flow_snapshot (LIKE public.data_flow_snapshot INCLUDING ALL)`);
  for (const t of ["buildings", "stacks", "units", "asset_nodes", "field_assertions", "s06_offer_project"])
    await admin.query(`CREATE TABLE ${S}.${t} (LIKE public.${t} INCLUDING ALL)`);
  // Định nghĩa view lấy khi search_path chỉ có public (tên không lược đồ), dựng lại khi lược đồ tạm đứng trước.
  const defs = {};
  for (const v2 of ["v_toa_nut_vung", "offer_project", "offer_building", "offer_unit"])
    defs[v2] = (await admin.query(`SELECT pg_get_viewdef($1::regclass, true) AS d`, [`public.${v2}`])).rows[0].d;
  const { rows: trg } = await admin.query(`SELECT pg_get_triggerdef(oid) AS d FROM pg_trigger WHERE tgrelid = 'public.field_assertions'::regclass
    AND NOT tgisinternal AND tgname <> 'field_assertions_no_truncate'`);
  await admin.query(`SET search_path = ${S}, public`);
  await admin.query(`CREATE VIEW ${S}.sale_offers AS ${v.def}`);
  for (const [ten, d] of Object.entries(defs)) await admin.query(`CREATE VIEW ${S}.${ten} AS ${d}`);
  for (const { d } of trg) await admin.query(d.replace("ON public.field_assertions", `ON ${S}.field_assertions`));
});
after(async () => {
  await admin?.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`).catch(() => {});
  await admin?.end();
});

/** Kết nối mới với lược đồ tạm trước public (lượt do-hang-ngay / 600 như ở máy thu, chỉ khác bảng). */
async function noi() {
  const u = new URL(DB_URL);
  u.searchParams.set("options", `-c search_path=${S},public`);
  const c = new pg.Client({ connectionString: u.toString() });
  await c.connect();
  return c;
}
async function voi(fn) {
  const c = await noi();
  try { return await fn(c); } finally { await c.end().catch(() => {}); }
}

const donSach = async () => {
  await donTin();
  await admin.query(`TRUNCATE areas, dq_check_results, data_flow_snapshot, offer_price_rank`);
  await khuVuc();
};
/** Dọn tin và gắn, giữ dòng kiểm (dựng nhiều ngày qua bên ghi thật). */
async function donTin() {
  await admin.query(`TRUNCATE sale_offer_records, property_offers, field_assertions, s06_offer_project, units, stacks, buildings, asset_nodes`);
  toaMuon.clear(); canMuon.clear();
  await admin.query(`INSERT INTO asset_nodes (id, node_type, name, slug, parent_id, catalog_tier) OVERRIDING SYSTEM VALUE VALUES
    (900001, 'project', 'Dự án thử', 'dg14-da', NULL, 'mot_loi_khai'), (900002, 'subzone', 'Phân khu thử', 'dg14-pk', 900001, 'mot_loi_khai')`);
  for (const k of [TOA1, TOA2]) await admin.query(`INSERT INTO buildings (building_key, status, region_node_id, upi, iso_region, catalog_tier)
    VALUES ($1, 'active', 900001, 'urn:onehub:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'mot_loi_khai')`, [k]);
  for (const k of [TRUC1, TRUC2]) await admin.query(`INSERT INTO stacks (stack_key, status, building_key, catalog_tier) VALUES ($1, 'active', $2, 'mot_loi_khai')`, [k, TOA1]);
  await admin.query(`INSERT INTO units (unit_key, status, building_key, stack_key, floor, sub_id, catalog_tier)
    VALUES ($1, 'active', $2, $3, '9', $3 || ':9', 'mot_loi_khai')`, [CAN1, TOA1, TRUC1]);
}
const khoaVt = (p, so) => `${p}_${String(so).padStart(26, "0")}`;
const TOA1 = khoaVt("bld", 1), TOA2 = khoaVt("bld", 2), TRUC1 = khoaVt("stk", 1), TRUC2 = khoaVt("stk", 2), CAN1 = khoaVt("unt", 1);
const toaMuon = new Map(), canMuon = new Map();   // bài → kết quả luật gắn; ghiGan đưa phát biểu sống về đúng tập này
const DANH_BA = new Map([["900001", { upi: new Map([TOA1, TOA2].map((k) => [k, `urn:onehub:upi:1:VN:VN-HN:${k}`])) }]]);
/** Ghi mọi kết quả gắn đã gom bằng bên ghi thật của luật toà và luật trục căn. */
async function ghiGanHet() {
  await voi(async (k) => {
    await ghiToa(k, dongToa(toaMuon, DANH_BA));
    await ghiCan(k, dongCan(canMuon));
  });
}
async function khuVuc(ds = [["vn-hn", null, "market", "Hà Nội"], ["vn-hn-p", "vn-hn", "submarket", "Phường P"]]) {
  for (const [id, parent, type, name] of ds) {
    await admin.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, $2, $3, $4, 'VN')`, [id, parent, type, name]);
  }
}

let dem = 0;
const TOA_GAN = (k) => ({ muc: "toa", k, rule_id: RULE_TOA.cot, du_an: "900001", can_cu: { ma: "thu" } });
const VUNG_GAN = { muc: "vung", k: "900002", rule_id: RULE_TOA.cot, du_an: "900001", can_cu: { ma: "thu" } };
const TRUC_GAN = (truc) => ({ muc: "truc", stack: truc, rule_id: RULE_CAN.truc, can_cu: { ma: "thu" } });
const CAN_GAN = { muc: "can", stack: TRUC1, tang: "9", unit: CAN1, rule_id: RULE_CAN.ma, can_cu: { ma: "thu" } };
/** Một tin. `bai`: mỗi phần tử một bài {toa, vung, can} (kết quả luật gắn của bài ấy); `duAn` phát biểu dự án (S03) hay mã dự án nguồn (S06). */
async function tin({ nguon = "S03", loai = "apartment", kv = "vn-hn-p", bai = [{}], duAn = false, nghi = false, gia = 3e9, dt = 70 } = {}) {
  const id = `dg14-${++dem}`;
  const ma = bai.map((_, i) => `${id}-b${i}`);
  await admin.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, confidence, first_seen,
      last_seen, n_reposts, post_ids, source, field_provenance, offer_status, retired_at)
    VALUES ($1, 'sale', $2, $3, $4, $5, 'medium', $6, $6, 1, $9, $7, '{}', 'active', $8)`,
  [id, loai, gia, dt, kv, `${D}T03:00:00Z`, nguon, nghi ? `${D}T04:00:00Z` : null, ma]);
  bai.forEach((b, i) => {
    if (b.toa) toaMuon.set(ma[i], TOA_GAN(b.toa));
    if (b.vung) toaMuon.set(ma[i], VUNG_GAN);
    if (b.can) canMuon.set(ma[i], b.can);
  });
  if (duAn && nguon === "S06") await admin.query(`INSERT INTO s06_offer_project (offer_id, source_project_id, node_id) VALUES ($1, '1', 900001)`, [id]);
  else if (duAn) await writeAssertions(admin, [{ subject_key: `S03:${ma[0]}`, field: "project_node_id", value: "900001", evidence_tier: "inferred",
    method: "e1_rule", method_version: "thu@1", rule_id: "du-an-thu", evidence: {} }]);
  return id;
}

/** Ma trận AC-1: mười một tin, mỗi ô một tin — kèm số viết trước cho ô (S03, vn-hn, apartment) và ô (S03, chua-ro, apartment). */
async function maTran() {
  const t = {};
  t.can = await tin({ bai: [{ toa: TOA1, can: CAN_GAN }] });
  t.truc = await tin({ bai: [{ toa: TOA1, can: TRUC_GAN(TRUC1) }] });
  t.toa = await tin({ bai: [{ toa: TOA1 }] });
  t.phan_khu = await tin({ bai: [{ vung: true }] });
  t.du_an = await tin({ duAn: true });
  t.phuong = await tin({});                                     // khu cấp phường
  t.chi_tinh = await tin({ kv: "vn-hn" });                      // chỉ tới tỉnh
  t.khong_kv = await tin({ kv: null });                         // chưa có khu vực
  t.xung_dot = await tin({ bai: [{ toa: TOA1 }, { toa: TOA2 }] });   // hai bài hai toà → xung đột, không tính gắn, rơi về phường
  t.nghi = await tin({ bai: [{ toa: TOA1, can: CAN_GAN }], nghi: true });   // tin đã nghỉ → không đếm
  t.du_an_tinh = await tin({ kv: "vn-hn", duAn: true });        // dự án + khu cấp tỉnh → mức dự án
  await ghiGanHet();
  return t;
}
const MONG = { can: 1, truc: 1, toa: 1, phan_khu: 1, du_an: 2, phuong: 2, chi_tinh: 1, khong_kv: 0 };

/** Lượt do-hang-ngay thật (ghi), trả dòng do1-muc-gan của ngày. */
async function chay(ngay = D, opts = {}) {
  await voi(async (c) => {
    await c.query("BEGIN");
    try {
      await doHangNgay(c, { ngay, write: true, ...opts });
      await c.query("COMMIT");
    } catch (e) {
      await c.query("ROLLBACK");
      throw e;
    }
  });
}
const dongKiem = async (ngay) => (await admin.query(
  `SELECT id, status, detail FROM dq_check_results WHERE check_name = $1 AND detail::jsonb ->> 'ngay' = $2 ORDER BY id`, [KIEM, ngay])).rows;
const oCua = (d, nguon, vung, loai) => d.o.find((c) => c.nguon === nguon && c.vung === vung && c.loai === loai);
const theoMuc = (c) => Object.fromEntries(MUC.map((m, i) => [m, c?.n[i] ?? 0]));

async function kiemMaTran(dotBien) {
  await donSach();
  await maTran();
  await chay(D, { dotBien });
  const r = await dongKiem(D);
  assert.equal(r.length, 1, `${KIEM}: phải đúng một dòng ngày ${D}, thấy ${r.length}`);
  const d = JSON.parse(r[0].detail);
  const o = oCua(d, "S03", "vn-hn", "apartment");
  for (const m of MUC) assert.equal(theoMuc(o)[m], MONG[m], `mức ${m}: ô S03 · vn-hn · căn hộ phải ${MONG[m]} tin, thấy ${theoMuc(o)[m]}`);
  assert.equal(theoMuc(oCua(d, "S03", "chua-ro", "apartment")).khong_kv, 1, "mức khong_kv: tin không khu vực ở vùng chua-ro");
  for (const c of [...d.o, ...d.gop]) assert.equal(c.n.reduce((s, x) => s + x, 0), c.tong, `tổng tám ô ≠ số tin ở ô ${c.vung}|${c.loai}`);
  const ca = d.gop.find((c) => c.nguon === "S03" && c.vung === "*" && c.loai === "*");
  assert.deepEqual(ca.n, MUC.map((_, i) => d.o.filter((c) => c.nguon === "S03").reduce((s, c) => s + c.n[i], 0)), "dòng gộp = tổng ô nhỏ nhất");
  assert.equal(ca.tong, 10, "mười tin đang rao (tin đã nghỉ không đếm)");
}

// ---------- AC-1 ----------
test("DA14-AC-1 ma trận đi qua view thật: mỗi tin đúng hình dạng máy thu (xung đột muc NULL, căn và trục có dòng toà)", async () => {
  await donSach();
  const t = await maTran();
  const b = async (id) => (await admin.query(`SELECT status, muc FROM offer_building WHERE offer_id = $1`, [id])).rows.map((x) => `${x.status}/${x.muc}`);
  const u = async (id) => (await admin.query(`SELECT status, muc FROM offer_unit WHERE offer_id = $1`, [id])).rows.map((x) => `${x.status}/${x.muc}`);
  assert.deepEqual([await b(t.xung_dot), await u(t.xung_dot)], [["xung_dot/null"], []], "tin xung đột");
  assert.deepEqual([await b(t.can), await u(t.can)], [["gan/toa"], ["gan/can"]], "tin căn");
  assert.deepEqual([await b(t.truc), await u(t.truc)], [["gan/toa"], ["gan/truc"]], "tin trục");
  assert.deepEqual([await b(t.toa), await u(t.toa)], [["gan/toa"], ["gan/toa"]], "tin toà");
  assert.deepEqual([await b(t.phan_khu), await u(t.phan_khu)], [["gan/vung"], []], "tin phân khu");
  const { rows } = await admin.query(`SELECT offer_id, status FROM offer_project WHERE status = 'mot_du_an' ORDER BY 1`);
  assert.deepEqual(rows.map((x) => x.offer_id).sort(), [t.du_an, t.du_an_tinh].sort(), "tin dự án");
});
test("DA14-AC-1 xung đột ở trục (hai trục một toà): tin giữ mức toà, không lên trục", async () => {
  await donSach();
  await tin({ bai: [{ toa: TOA1, can: TRUC_GAN(TRUC1) }, { toa: TOA1, can: TRUC_GAN(TRUC2) }] });
  await ghiGanHet();
  assert.deepEqual((await admin.query(`SELECT status, muc FROM offer_unit`)).rows, [{ status: "xung_dot", muc: "toa" }]);
  await chay(D);
  assert.deepEqual(theoMuc(oCua(JSON.parse((await dongKiem(D))[0].detail), "S03", "vn-hn", "apartment")),
    { can: 0, truc: 0, toa: 1, phan_khu: 0, du_an: 0, phuong: 0, chi_tinh: 0, khong_kv: 0 });
});
test("DA14-AC-1 gỡ một phát biểu toà của tin xung đột thì tin lên mức toà (đối chứng: luật đọc phát biểu sống)", async () => {
  await donSach();
  await tin({ bai: [{ toa: TOA1 }, { toa: TOA2 }] });
  await ghiGanHet();
  toaMuon.delete([...toaMuon.keys()][1]);
  await ghiGanHet();
  await chay(D);
  assert.equal(theoMuc(oCua(JSON.parse((await dongKiem(D))[0].detail), "S03", "vn-hn", "apartment")).toa, 1);
});
test("DA14-AC-1 ma trận mười một tin: mỗi tin đang rao đúng một ô ở mức sâu nhất", () => kiemMaTran());
for (const [dot, mau] of [["dem-xung-dot", /mức toa: ô S03 .* phải 1 tin, thấy 2/],
  ["tinh-la-phuong", /mức phuong: ô S03 .* phải 2 tin, thấy 3/],
  // Ba view gắn chỉ đọc tin đang rao, nên tin đã nghỉ bị đếm nhầm thì rơi về khu của nó (phường).
  ["dem-tin-nghi", /mức phuong: ô S03 .* phải 2 tin, thấy 3/]]) {
  test(`DA14-AC-1 đột biến ${dot} đỏ, thông điệp nêu tên mức`, async () => {
    await assert.rejects(() => kiemMaTran(dot), (e) => mau.test(e.message) || assert.fail(`đột biến ${dot}: thông điệp lạ ${e.message}`));
  });
}
for (const [ten, co, mong] of [
  ["offer_unit", { p: true, b: true, u: false }, { can: 0, truc: 0, toa: 3, phan_khu: 1, du_an: 2, phuong: 2, chi_tinh: 1, khong_kv: 1 }],
  ["offer_building", { p: true, b: false, u: true }, { can: 1, truc: 1, toa: 0, phan_khu: 0, du_an: 2, phuong: 4, chi_tinh: 1, khong_kv: 1 }],
  ["offer_project", { p: false, b: true, u: true }, { can: 1, truc: 1, toa: 1, phan_khu: 1, du_an: 0, phuong: 3, chi_tinh: 2, khong_kv: 1 }],
]) test(`DA14-AC-1 chưa có ${ten}: câu đếm chạy được, mức của nó rỗng, tin rơi về mức kế`, async () => {
  await donSach();
  await maTran();
  const { rows } = await admin.query(sqlDem({ co }), [NGUON]);
  assert.deepEqual(Object.fromEntries(MUC.map((m) => [m, rows.filter((x) => x.muc === m).reduce((n, x) => n + x.n, 0)])), mong);
});

/** Tổng tám mức của một nguồn trong dòng ngày D. */
const ngayD = async () => JSON.parse((await dongKiem(D))[0].detail);
test("DA14-AC-1 tin S05 có ô của nguồn S05", async () => {
  await donSach();
  await tin({ nguon: "S05" });
  await chay(D);
  assert.deepEqual((await ngayD()).o.map((c) => [c.nguon, c.vung, c.loai, c.tong]), [["S05", "vn-hn", "apartment", 1]]);
});
test("DA14-AC-1 tin hai dự án (xung đột) không tính là mức dự án; tin vừa gắn toà vừa có dự án ở mức toà; loại rỗng thành unknown", async () => {
  await donSach();
  await admin.query(`INSERT INTO asset_nodes (id, node_type, name, slug, catalog_tier) OVERRIDING SYSTEM VALUE VALUES (900003, 'project', 'Dự án hai', 'dg14-da2', 'mot_loi_khai')`);
  const hai = await tin({ duAn: true, bai: [{}, {}] });
  await writeAssertions(admin, [{ subject_key: `S03:${hai}-b1`, field: "project_node_id", value: "900003", evidence_tier: "inferred",
    method: "e1_rule", method_version: "thu@1", rule_id: "du-an-thu", evidence: {} }]);
  assert.deepEqual((await admin.query(`SELECT status FROM offer_project WHERE offer_id = $1`, [hai])).rows, [{ status: "xung_dot" }]);
  await tin({ duAn: true, bai: [{ toa: TOA1 }] });
  await tin({ loai: "" });
  await ghiGanHet();
  await chay(D);
  const d = await ngayD();
  const co = (c) => Object.fromEntries(Object.entries(theoMuc(c)).filter(([, n]) => n));
  assert.deepEqual(co(oCua(d, "S03", "vn-hn", "apartment")), { toa: 1, phuong: 1 });
  assert.deepEqual(co(oCua(d, "S03", "vn-hn", "unknown")), { phuong: 1 });
});

// ---------- AC-2 (đường thật: lịch sử cấy, ngày VN) ----------
/** Ô (S06, vn-hn, apartment) 50 tin: `p` tin ở mức dự án, phần còn lại ở phường. */
async function o50(duAn) {
  for (let i = 0; i < 50; i++) await tin({ nguon: "S06", duAn: i < duAn });
}
/** Dựng lịch sử qua bên ghi thật: D−8 100%, D−7…D−1 50%; rồi đặt checked_at như lượt sáng sớm giờ VN (06:30 ngày X = 23:30Z ngày X−1),
 * chỗ ngày UTC của checked_at lệch ngày đo. */
async function lichSu() {
  const ids = {};
  for (let k = 8; k >= 1; k--) {
    const ngay = luiNgay(D, k);
    await donTin();
    await o50(k === 8 ? 50 : 25);
    await chay(ngay);
    const r = await dongKiem(ngay);
    assert.equal(r.length, 1, `lịch sử ${ngay}`);
    ids[ngay] = r[0].id;
    await admin.query(`UPDATE dq_check_results SET checked_at = $2 WHERE detail::jsonb ->> 'ngay' = $1`, [ngay, `${luiNgay(ngay, 1)}T23:30:00Z`]);
  }
  await donTin();
  return ids;
}
async function kiemCanhBao(dotBien) {
  await donSach();
  const ids = await lichSu();
  await o50(22);                                // hôm nay 44%
  await chay(D, { dotBien });
  const r = await dongKiem(D);
  assert.equal(r.length, 1);
  const d = JSON.parse(r[0].detail);
  const cb = d.canh_bao.filter((c) => c.nguon === "S06" && c.vung === "vn-hn" && c.loai === "apartment" && c.muc === "du_an");
  assert.equal(cb.length, 1, `tb7: phải một cảnh báo mức du_an cho ô S06 · vn-hn · căn hộ, thấy ${JSON.stringify(d.canh_bao)}`);
  assert.deepEqual([cb[0].hom_nay, cb[0].tb7, cb[0].giam, cb[0].so_ngay], [44, 50, 6, 7], "tb7, so_ngay");
  assert.equal(d.so_ngay_ls, 7, "so_ngay_ls: bảy ngày trong cửa sổ, D−8 không tính");
  assert.deepEqual(Object.keys(d.bo_qua).sort(), ["chua-du-ngay", "o-nho"], "bo_qua phải nằm trong detail");
  assert.equal(r[0].status, "warn", "status phải warn khi có cảnh báo");
  return ids;
}
/** 46% (tụt 4 điểm): không cảnh báo, status pass. */
async function kiemBinhThuong(dotBien) {
  await donSach();
  await lichSu();
  await o50(23);
  await chay(D, { dotBien });
  const [r] = await dongKiem(D);
  assert.deepEqual(JSON.parse(r.detail).canh_bao, [], "46% không được cảnh báo");
  assert.equal(r.status, "pass", "status phải pass khi không cảnh báo");
}
test("DA14-AC-2 46% (4 điểm) qua lượt thật: không cảnh báo, status pass", () => kiemBinhThuong());
test("DA14-AC-2 đột biến luon-warn đỏ ở chiều pass", async () => { await assert.rejects(() => kiemBinhThuong("luon-warn"), /status phải pass/); });
test("DA14-AC-2 đột biến luon-pass đỏ ở chiều warn", async () => { await assert.rejects(() => kiemCanhBao("luon-pass"), /status phải warn/); });
test("DA14-AC-2 lượt do-hang-ngay thật với bảy ngày lịch sử 50% và D−8 100%: dòng D warn, tb7 50, so_ngay 7", () => kiemCanhBao());
test("DA14-AC-2 đột biến lich-su-theo-checked-at đỏ, thông điệp nêu tb7", async () => {
  await assert.rejects(() => kiemCanhBao("lich-su-theo-checked-at"), /tb7/);
});
test("DA14-AC-2 lượt 17:30Z ngày D−1 ghi vào ngày VN D; dòng D−1 giữ nguyên id", async () => {
  const ngay = ngayVn(Date.parse(`${luiNgay(D, 1)}T17:30:00Z`));
  assert.equal(ngay, D, "17:30Z là 00:30 giờ VN ngày kế");
  await donSach();
  const ids = await lichSu();
  await o50(22);
  await chay(ngay);
  const d1 = (await dongKiem(luiNgay(D, 1)));
  assert.deepEqual(d1.map((x) => x.id), [ids[luiNgay(D, 1)]], "dòng D−1 giữ nguyên id");
  assert.equal((await dongKiem(D)).length, 1);
});

test("DA14-AC-2 lệnh thật `do-hang-ngay.mjs --write` lúc 17:30Z ghi vào ngày VN kế tiếp", async () => {
  await donSach();
  await tin({});
  const u = new URL(DB_URL);
  u.searchParams.set("options", `-c search_path=${S},public`);
  const gio = Date.parse(`${luiNgay(D, 1)}T17:30:00Z`);
  // Lệnh chạy trong tiến trình riêng, chỉ giả đồng hồ Date.now.
  execFileSync(process.execPath, ["--import", `data:text/javascript,Date.now=()=>${gio}`, join(GOC, "pipeline/do-hang-ngay.mjs"), "--write"],
    { env: { ...process.env, DATABASE_URL: u.toString() }, encoding: "utf8" });
  assert.equal((await dongKiem(D)).length, 1, "phải ghi vào ngày VN D");
  assert.equal((await dongKiem(luiNgay(D, 1))).length, 0, "không ghi vào ngày UTC");
});

// ---------- AC-5 ----------
const BON_LOAI = ["do1-chuyen-bac", "do1-giu-nhap", "do1-bo-sot", "do1-tin-hieu"];
/** Ngày D là NGÀY VN HÔM NAY: lượt bù D−3 ghi với giờ thật trong ngày D (không lùi checked_at), rồi D chạy hai lần. */
async function kiemGhiLai(dotBien) {
  await donSach();
  await maTran();
  const ngay = ngayVn(Date.now()), cu = luiNgay(ngay, 3);
  await chay(cu);                             // chạy bù ngày cũ: ghi đủ năm dòng do1-*
  const khac = (await admin.query(`SELECT id, check_name, status, detail, checked_at FROM dq_check_results WHERE detail::jsonb ->> 'ngay' = $1`, [cu])).rows;
  assert.deepEqual(khac.map((x) => x.check_name).sort(), [...BON_LOAI, KIEM].sort(), "lượt bù phải ghi đủ năm loại");
  for (const x of khac) assert.equal(ngayVn(x.checked_at.getTime()), ngay, "dòng bù phải mang giờ ghi trong ngày D");
  const { rows: [ss] } = await admin.query(`INSERT INTO dq_check_results (check_name, entity, status, detail)
    VALUES ('do1-so-sanh', 'thu', 'skip', $1) RETURNING id, status, detail`, [JSON.stringify({ ngay })]);
  await chay(ngay, { dotBien });
  await tin({ kv: "vn-hn" });                 // dữ liệu đổi trong ngày
  await chay(ngay, { dotBien });
  for (const x of khac) {
    const { rows } = await admin.query(`SELECT status, detail FROM dq_check_results WHERE id = $1`, [x.id]);
    assert.deepEqual(rows[0], { status: x.status, detail: x.detail }, `bước xoá đụng dòng ngày khác của ${x.check_name}`);
  }
  assert.deepEqual((await admin.query(`SELECT id, status, detail FROM dq_check_results WHERE id = $1`, [ss.id])).rows, [ss], "do1-so-sanh của ngày không thuộc năm loại, phải giữ nguyên");
  for (const k of [...BON_LOAI, KIEM]) {
    const { rows } = await admin.query(`SELECT count(*)::int AS n FROM dq_check_results WHERE check_name = $1 AND detail::jsonb ->> 'ngay' = $2`, [k, ngay]);
    assert.equal(rows[0].n, 1, `${k}: chạy lại cùng ngày vẫn một dòng`);
  }
  assert.equal(theoMuc(oCua(JSON.parse((await dongKiem(ngay))[0].detail), "S03", "vn-hn", "apartment")).chi_tinh, 2, "số mới sau khi dữ liệu đổi");
}
test("DA14-AC-5 đột biến xoa-theo-gio (câu trước 03/12) đỏ: lượt D xoá dòng chạy bù D−3", async () => {
  await assert.rejects(() => kiemGhiLai("xoa-theo-gio"), /bước xoá đụng dòng ngày khác/);
});
test("DA14-AC-5 dòng cũ thiếu ngay: trong ngày D bị thay, ngoài ngày D giữ nguyên; cả năm loại", async () => {
  await donSach();
  await maTran();
  const ngay = ngayVn(Date.now());
  const cay = async (k, luc) => (await admin.query(`INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail)
    VALUES (${luc}, $1, 'tat-ca', 'skip', '{"ly_do":"dong-cu"}') RETURNING id`, [k])).rows[0].id;
  const trong = [], ngoai = [];
  for (const k of [...BON_LOAI, KIEM]) { trong.push(await cay(k, "clock_timestamp()")); ngoai.push(await cay(k, "clock_timestamp() - interval '3 days'")); }
  await chay(ngay);
  const con = async (ids) => (await admin.query(`SELECT count(*)::int AS n FROM dq_check_results WHERE id = ANY ($1)`, [ids])).rows[0].n;
  assert.deepEqual([await con(trong), await con(ngoai)], [0, 5]);
});
test("DA14-AC-5 chạy lại cùng ngày: một dòng, số mới; dòng ngày khác của cả năm loại do1-* giữ nguyên id và detail", () => kiemGhiLai());
for (const k of [...BON_LOAI, KIEM]) test(`DA14-AC-5 đột biến xoá nhầm ${k} đỏ đúng ở ${k}`, async () => {
  await assert.rejects(() => kiemGhiLai(`xoa-moi-ngay:${k}`), new RegExp(`bước xoá đụng dòng ngày khác của ${k}`));
});
test("DA14-AC-5 đột biến khong-xoa đỏ: thêm dòng trùng ngày", async () => {
  await assert.rejects(() => kiemGhiLai("khong-xoa"), /chạy lại cùng ngày vẫn một dòng/);
});
test("DA14-AC-5 cấy tên nguồn thật vào mã vùng: lượt dừng LO TEN NGUON, không dòng nào được ghi", async () => {
  await donSach();
  const { rows: [ten] } = await admin.query(`SELECT real_name FROM public.source_registry WHERE code = 'S03'`);
  const vung = `vn-${ten.real_name.toLowerCase()}`;
  await khuVuc([[vung, null, "market", "Thị trường cấy"]]);
  await tin({ kv: vung });
  await assert.rejects(() => chay(D), /LO TEN NGUON/);
  assert.equal((await dongKiem(D)).length, 0, "không dòng nào được ghi");
});

// ---------- AC-5 cloud: câu đọc thật của sync-cloud ----------
test("DA14-AC-5-CLOUD câu đọc của sync-cloud mang dòng do1-muc-gan nguyên vẹn; s03-moc-ngay bị loại (đối chứng)", async () => {
  await donSach();
  await maTran();
  await chay(D);
  await admin.query(`INSERT INTO dq_check_results (check_name, entity, status, detail) VALUES ('s03-moc-ngay', 'S03', 'pass', '{"ngay":"x"}')`);
  const goc = (await dongKiem(D))[0].detail;
  const { rows } = await admin.query(localReadSql("dq_check_results", "check_name, detail"));
  const doc = rows.map((r) => JSON.parse(r.j));
  const dong = doc.filter((x) => x.check_name === KIEM);
  assert.equal(dong.length, 1, "dòng do1-muc-gan phải có trong tập đẩy");
  assert.equal(dong[0].detail, goc, "detail đi nguyên vẹn");
  assert.ok(!doc.some((x) => x.check_name === "s03-moc-ngay"), "đối chứng: s03-moc-ngay chỉ ở máy thu");
});

// ---------- AC-7: «Có phường» của 600 ----------
function sql600Goc() {
  for (const base of ["origin/main", "main"]) {
    try {
      const mb = execFileSync("git", ["-C", GOC, "merge-base", "HEAD", base], { encoding: "utf8" }).trim();
      return execFileSync("git", ["-C", GOC, "show", `${mb}:pipeline/sql/600_data_flow.sql`], { encoding: "utf8", maxBuffer: 1 << 24 });
    } catch { /* thử nhánh kế */ }
  }
  throw new Error("không đọc được 600 trên merge-base");
}
async function lamTuoi(sql) {
  await voi(async (c) => {
    await c.query(`SELECT set_config('oneinvest.flow_now', $1, false)`, [`${D}T05:00:00Z`]);
    await chayLamTuoi(c, sql);
  });
  const { rows } = await admin.query(`SELECT facts FROM data_flow_snapshot WHERE time_window = 'all'`);
  return rows[0].facts;
}
const nguonFacts = (f, s) => f.sources.find((x) => x.source === s);
async function kiem600(sql) {
  await donSach();
  await maTran();
  const moi = nguonFacts(await lamTuoi(sql), "S03");
  // Tin đang rao có khu cấp phường: căn, trục, toà, phân khu, dự án, phường, xung đột = 7; chỉ tới tỉnh 2, không khu vực 1.
  assert.equal(moi.withWard, 7, `with_ward: chỉ đếm khu cấp phường, thấy ${moi.withWard}`);
  assert.equal(moi.complete, 7, `complete: chỉ đếm khu cấp phường, thấy ${moi.complete}`);
  const cu = nguonFacts(await lamTuoi(sql600Goc()), "S03");
  for (const k of Object.keys(cu)) if (!["withWard", "complete"].includes(k)) assert.deepEqual(moi[k], cu[k], `cột ${k} đổi so với 600 trên main`);
  assert.equal(cu.withWard, 9, "đối chứng: 600 trên main đếm cả tin chỉ tới tỉnh");
}
test("DA14-AC-7 600: with_ward và complete chỉ đếm khu cấp phường; cột khác bằng 600 trên main", () => kiem600(SQL600));
test("DA14-AC-7 đột biến trả area_id IS NOT NULL đỏ, thông điệp nêu with_ward", async () => {
  const dot = SQL600.replace("/*<<<CO_PHUONG*/a.region_type = 'submarket'/*CO_PHUONG>>>*/", "/*<<<CO_PHUONG*/o.area_id IS NOT NULL/*CO_PHUONG>>>*/");
  assert.notEqual(dot, SQL600, "khuôn đột biến không khớp 600");
  await assert.rejects(() => kiem600(dot), /with_ward/);
});
test("DA14-AC-7 đột biến complete trả area_id IS NOT NULL đỏ, thông điệp nêu complete", async () => {
  const dot = SQL600.replace("AND o.area_id IN (SELECT id FROM areas WHERE region_type = 'submarket')/*COMPLETE>>>*/", "AND o.area_id IS NOT NULL/*COMPLETE>>>*/");
  assert.notEqual(dot, SQL600, "khuôn đột biến không khớp 600");
  await assert.rejects(() => kiem600(dot), /complete: chỉ đếm/);
});
test("DA14-AC-7 600: khu cấp quốc gia không phải phường; tin phường thiếu giá có phường mà không đủ trường lõi", async () => {
  await donSach();
  await khuVuc([["vn-qg", null, "country", "Quốc gia thử"]]);
  await tin({});
  await tin({ kv: "vn-qg" });
  await tin({ gia: null });
  await tin({ dt: null });
  const f = nguonFacts(await lamTuoi(SQL600), "S03");
  assert.deepEqual([f.withWard, f.complete], [3, 1]);
});
