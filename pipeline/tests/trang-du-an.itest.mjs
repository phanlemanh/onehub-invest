// trang-du-an.itest.mjs — DA13 trang-du-an-invest E1–E3: view project_public_profiles (migration 164) trên lược đồ cấy.
// Chạy: bash db/db-thu.sh oneinvest_suite_da13v --chay node --test --test-concurrency=1 pipeline/tests/trang-du-an.itest.mjs
// Mỗi ca một giao dịch ROLLBACK: chép rỗng các bảng nguồn sang lược đồ riêng (luocDoRieng), dựng lại hai view S09 của 130 trên bản
// chép, đặt bảng giả cho ba view không cần dựng lại (offer_registry_link, sale_offers, v_toa_nut_vung), cấy dự án viết tay, rồi
// nạp chính câu view của migration (hoặc bản đột biến của nó). Không đụng public.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";
import YAML from "yaml";

import { luocDoRieng } from "../lib/luoc-do-rieng.mjs";
import { ap172NeuCu } from "../lib/ap-172-neu-cu.mjs";

// CI (GitHub, lệnh chấm M5 trong container) có Postgres riêng dựng từ migration ở :5433, tên `oneinvest`, không đặt DATABASE_URL —
// db-thu.sh --chay chạy thẳng lệnh khi CI=true. Ngoài CI thì DB chung bị từ chối.
const CI = process.env.CI === "true";
const DB_URL = process.env.DATABASE_URL ?? (CI ? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" : "");
// Cùng luật với db/db-thu.sh --chay: chỉ từ chối DB chung (`oneinvest` ở :5433 máy này); DB riêng lượt, Postgres của CI hay
// bản chép M5 do lệnh chấm truyền sẵn đều nhận.
const laDbChung = (u) => {
  try {
    const x = new URL(u);
    return x.pathname.replace(/^\//, "") === "oneinvest" && ["localhost", "127.0.0.1"].includes(x.hostname) && x.port === "5433";
  } catch {
    return true;
  }
};
if (!DB_URL || (!CI && laDbChung(DB_URL))) throw new Error("trang-du-an.itest: cần DATABASE_URL trỏ DB riêng lượt (db/db-thu.sh oneinvest_suite_* --chay), không phải DB chung");
const MIG = readFileSync(new URL("../../db/migrations/164_project_public_profiles.sql", import.meta.url), "utf8");
const YAML_MAP = YAML.parse(readFileSync(new URL("../mappings.yaml", import.meta.url), "utf8")).project_status_map;

const BANG = ["areas", "asset_nodes", "project_link_rules", "project_links", "s08_project_links", "stg_s08_project",
  "stg_s08_inventory", "stg_s09_danh_ba", "buildings"];
const VIEW_S09 = ["v_s09_db_quy_can_doi_soat", "v_s09_db_quy_can"]; // thứ tự dựng: view sau đọc view trước
const GIA = (ty) => Math.round(ty * 1e9);

let c;
let dinhNghiaS09; // câu view S09 đọc từ public TRƯỚC khi đặt search_path (tên bảng không gắn lược đồ)
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  // PB37: DB lượt chép máy thu có thể còn CHECK mã nhà khuôn cũ — tự áp migration đổi không gian tên trước khi chèn toà.
  await ap172NeuCu(DB_URL);
  dinhNghiaS09 = [];
  for (const v of VIEW_S09) dinhNghiaS09.push([v, (await c.query(`SELECT pg_get_viewdef($1::regclass, true) AS d`, [`public.${v}`])).rows[0].d]);
});
after(async () => { await c?.end(); });

/** Đổi đúng một đoạn của câu view; đoạn vắng thì ném (đột biến không được lặng lẽ thành câu gốc). */
function dotBien(sql, cu, moi) {
  assert.ok(sql.includes(cu), `đột biến: không thấy đoạn «${cu.slice(0, 60)}…» trong migration`);
  return sql.replace(cu, moi);
}

// ---------- cấy ----------
let soNguon = 0;
const ma = (tien) => `${tien}-${++soNguon}`;
const RULE = {};

async function gieoNen() {
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES
    ('vn-thu', NULL, 'market', 'Thị trường thử', 'VN'),
    ('vn-thu-xa-b', 'vn-thu', 'submarket', 'Xã B', 'VN'),
    ('vn-thu-xa-a', 'vn-thu', 'submarket', 'Xã A', 'VN')`);
  for (const [k, src, canCu, dao] of [["S08", "S08", "S08-danh-muc", false], ["S09", "S09", "S09-the-luat-du-an", false],
    ["S06", "S06", "S06-ma-nguon", false], ["S08dao", "S08", "S08-danh-muc-dao", true]]) {
    RULE[k] = (await c.query(`INSERT INTO project_link_rules (source, can_cu, mau_bam, so_ma, decided_by, dao_by, dao_at)
      VALUES ($1, $2, repeat('a', 64), 1, 'thu', $3, $4) RETURNING id`, [src, canCu, dao ? "thu" : null, dao ? "2026-12-01T00:00:00Z" : null])).rows[0].id;
  }
}

/** Nút dự án; `xa` = false → area_ids chỉ có thị trường (thiếu vế b). */
async function duAn(slug, { xa = true } = {}) {
  const areaIds = xa ? ["vn-thu", "vn-thu-xa-b", "vn-thu-xa-a"] : ["vn-thu"];
  return Number((await c.query(`INSERT INTO asset_nodes (node_type, name, slug, area_ids) VALUES ('project', $1, $1, $2) RETURNING id`,
    [slug, areaIds])).rows[0].id);
}
async function noiLuat(id, nguon, { rule = RULE[nguon], canCu = `${nguon}-the`, maNguon = ma(nguon) } = {}) {
  const src = nguon.slice(0, 3);
  await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, rule_id) VALUES ($1, $2, $3, 'noi', $4, $5)`,
    [src, maNguon, id, canCu, rule]);
  return maNguon;
}
async function noiKhongLuat(id, nguon, canCu) {
  const m = ma(nguon);
  await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status, can_cu, rule_id) VALUES ($1, $2, $3, 'noi', $4, NULL)`,
    [nguon, m, id, canCu]);
  return m;
}
async function noiS08Links(id) {
  const m = ma("S08L");
  await c.query(`INSERT INTO s08_project_links (project_id, asset_node_id, status) VALUES ($1, $2, 'noi')`, [m, id]);
  return m;
}
let soTin = 0;
async function tin(id, { kind = "sale", source = "S03" } = {}) {
  const o = `tin-${++soTin}`;
  await c.query(`INSERT INTO sale_offers (offer_id, kind, source) VALUES ($1, $2, $3)`, [o, kind, source]);
  await c.query(`INSERT INTO offer_registry_link (offer_id, project_node_id) VALUES ($1, $2)`, [o, id]);
}
/** Thuộc tính S08: một dòng stg_s08_project (cột sinh từ payload). */
async function thuocTinhS08(maS08, snap, luc, { investor, ownership, area, progress } = {}) {
  await c.query(`INSERT INTO stg_s08_project (snapshot_id, project_id, catalog_payload, detail_payload, fetched_at) VALUES ($1, $2, $3, $4, $5)`,
    [snap, maS08, { investor }, { project_info: { ownership_type: ownership, total_area: area, progress } }, luc]);
}
let soCan = 0;
/** Quỹ S08: mỗi căn [state, giá VND | null]. */
async function quyS08(maS08, snap, luc, can) {
  for (const [state, gia] of can) {
    const k = ++soCan;
    await c.query(`INSERT INTO stg_s08_inventory (source_id, snapshot_id, project_id, state, product_code, apartment_price, payload, fetched_at)
      VALUES ($1, $2, $3, $4, $5, $6, '{}', $7)`, [`u-${k}`, snap, maS08, state, `C-${k}`, gia, luc]);
  }
}
/** Quỹ S09: một bản chụp đủ (tongNguon = số căn), mỗi căn [trạng thái bán, giá min, giá max]. */
async function quyS09(maS09, snap, luc, can) {
  const data = can.map(([tt, gmin, gmax], i) => ({ id: `${snap}-${i}`, property_code: `S9-${i}`, available_for_sale_status: tt,
    min_selling_price: gmin, max_selling_price: gmax }));
  await c.query(`INSERT INTO stg_s09_danh_ba (snapshot_id, dong, kind, source_id, payload, meta, fetched_at) VALUES ($1, 1, 'quy-can', 'S09', $2, $3, $4)`,
    [snap, { meta: { code: "200", total: data.length }, data }, { duAnId: maS09, trang: 0, tongNguon: data.length }, luc]);
}

/**
 * Dựng lược đồ cấy trong giao dịch, gọi `gieo` (trả bản đồ tên → id), nạp `sql` (mặc định migration thật), trả mọi dòng view.
 * @param {(ids: Record<string, number>) => Promise<void>} gieo
 */
async function docView(gieo, sql = MIG) {
  await c.query("BEGIN");
  try {
    const sc = await luocDoRieng(c, BANG, { tienTo: "da13v" });
    await c.query(`CREATE TABLE ${sc}.sale_offers (offer_id text PRIMARY KEY, kind text, source text)`);
    await c.query(`CREATE TABLE ${sc}.offer_registry_link (offer_id text, project_node_id bigint, muc text)`);
    await c.query(`CREATE TABLE ${sc}.v_toa_nut_vung (building_key text, region_node_id bigint)`);
    for (const [v, d] of dinhNghiaS09) await c.query(`CREATE VIEW ${sc}.${v} AS ${d}`);
    await gieoNen();
    const ids = {};
    await gieo(ids);
    await c.query(sql);
    const { rows } = await c.query(`SELECT *, inventory_as_of::text AS quy_ngay, cdt_price_as_of::text AS gia_ngay FROM ${sc}.project_public_profiles ORDER BY project_node_id`);
    return { rows, ids };
  } finally {
    await c.query("ROLLBACK");
  }
}
const theoId = (rows) => new Map(rows.map((r) => [Number(r.project_node_id), r]));
const tenLech = (ids, a, b) => Object.entries(ids).filter(([, id]) => a.has(id) !== b.has(id)).map(([t]) => t).join(", ");

// ---------- E1 / AC-1: ma trận mười một ô ----------
async function gieoAc1(ids) {
  ids.s08Luat = await duAn("da13-s08-luat"); await noiLuat(ids.s08Luat, "S08"); await tin(ids.s08Luat);
  ids.s09Luat = await duAn("da13-s09-luat"); await noiLuat(ids.s09Luat, "S09"); await tin(ids.s09Luat);
  ids.noiTay = await duAn("da13-noi-tay"); await noiKhongLuat(ids.noiTay, "S09", "noi-tay"); await tin(ids.noiTay);
  ids.s08Links = await duAn("da13-s08-links"); await noiS08Links(ids.s08Links); await tin(ids.s08Links);
  ids.s06Luat = await duAn("da13-s06-luat"); await noiLuat(ids.s06Luat, "S06"); await tin(ids.s06Luat, { kind: "rent_lt", source: "S06" });
  ids.ungVien = await duAn("da13-ung-vien"); await noiKhongLuat(ids.ungVien, "S09", "ung-vien"); await tin(ids.ungVien);
  ids.daoLuat = await duAn("da13-dao-luat"); await noiLuat(ids.daoLuat, "S08", { rule: RULE.S08dao }); await tin(ids.daoLuat);
  ids.khongXa = await duAn("da13-khong-xa", { xa: false }); await noiLuat(ids.khongXa, "S08"); await tin(ids.khongXa);
  ids.khongTinQuy = await duAn("da13-khong-tin-quy"); await noiLuat(ids.khongTinQuy, "S08");
  ids.chiQuy = await duAn("da13-chi-quy"); { const m = await noiLuat(ids.chiQuy, "S08"); await quyS08(m, "q1", "2026-12-01T03:00:00Z", [["sold", GIA(2)]]); }
  ids.chiTin = await duAn("da13-chi-tin"); await noiLuat(ids.chiTin, "S08"); await tin(ids.chiTin);
  // Bộ lọc công khai của vế c: tin S02, S08 và kind khác bán/thuê dài không tính.
  ids.tinAn = await duAn("da13-tin-an"); await noiLuat(ids.tinAn, "S08");
  await tin(ids.tinAn, { source: "S02" }); await tin(ids.tinAn, { source: "S08" }); await tin(ids.tinAn, { kind: "rent_st" });
  // Review Focus 2: một dự án nối qua nhiều nguồn ở vế a (S08 thẻ luật, S06 thẻ luật, s08_project_links, hai dòng S08) → một dòng.
  ids.nhieuNguon = await duAn("da13-nhieu-nguon");
  await noiLuat(ids.nhieuNguon, "S08"); await noiLuat(ids.nhieuNguon, "S08"); await noiLuat(ids.nhieuNguon, "S06");
  await noiS08Links(ids.nhieuNguon); await tin(ids.nhieuNguon); await tin(ids.nhieuNguon);
}
// Bảng viết tay theo biến thể Rộng (Hỏi-2): ô đạt → căn cứ vế a; ô không đạt → vắng.
const KY_VONG_AC1 = {
  s08Luat: ["S08-the-luat"], s09Luat: ["S09-the-luat"], noiTay: ["noi-tay"], s08Links: ["s08-links"], s06Luat: ["S06-the-luat"],
  ungVien: null, daoLuat: null, khongXa: null, khongTinQuy: null, chiQuy: ["S08-the-luat"], chiTin: ["S08-the-luat"], tinAn: null,
  nhieuNguon: ["S06-the-luat", "S08-the-luat", "s08-links"],
};

test("DA13-E1/ma-tran-muoi-mot-o", async () => {
  const { rows, ids } = await docView(gieoAc1);
  const m = theoId(rows);
  assert.equal(m.size, rows.length, "một dự án hai dòng");
  for (const [o, basis] of Object.entries(KY_VONG_AC1)) {
    const r = m.get(ids[o]);
    if (basis === null) assert.equal(r, undefined, `ô ${o}: không đạt mà có dòng`);
    else {
      assert.ok(r, `ô ${o}: đạt mà vắng dòng`);
      assert.deepEqual(r.eligibility_basis, basis, `ô ${o}: eligibility_basis`);
    }
  }
  assert.deepEqual([...m.keys()].sort((a, b) => a - b), Object.entries(KY_VONG_AC1).filter(([, b]) => b).map(([o]) => ids[o]).sort((a, b) => a - b));
  // Vế b: xã nhỏ nhất theo id (tất định), thị trường là cha của xã.
  const r = m.get(ids.s08Luat);
  assert.equal(r.ward_area_id, "vn-thu-xa-a");
  assert.equal(r.market_area_id, "vn-thu");
});

const DOT_BIEN_AC1 = [
  ["bỏ dao_at IS NULL", "(l.rule_id IS NOT NULL AND r.dao_at IS NULL)", "(l.rule_id IS NOT NULL)"],
  ["nhận ung-vien", "(qua_the AND coalesce(can_cu, '') <> 'ung-vien')", "(qua_the OR can_cu = 'ung-vien')"],
  ["bỏ vế xã", "JOIN xa ON xa.id = p.id", "LEFT JOIN xa ON xa.id = p.id"],
  ["chỉ nhận nguồn S08", "WHERE l.status = 'noi' AND l.asset_node_id IS NOT NULL", "WHERE l.status = 'noi' AND l.asset_node_id IS NOT NULL AND l.source = 'S08'"],
];
for (const [ten, cu, moi] of DOT_BIEN_AC1) {
  test(`DA13-E1/dot-bien: ${ten}`, async () => {
    const that = await docView(gieoAc1);
    const db = await docView(gieoAc1, dotBien(MIG, cu, moi));
    const a = theoId(that.rows); const b = theoId(db.rows);
    const lech = tenLech(that.ids, a, b);
    assert.notEqual(lech, "", `đột biến «${ten}» không đổi tập dự án — phép đo không phân biệt`);
    console.log(`# đột biến «${ten}»: lệch ở ${lech}`);
  });
}

// ---------- E2 / AC-2: bản chụp, một nguồn quỹ ----------
const BAN_CU = "2026-11-01T03:00:00Z";
const BAN_MOI = "2026-11-30T18:30:00Z"; // 01:30 ngày 01/12 giờ VN → as_of 2026-12-01
async function gieoAc2(ids) {
  // A: hai bản chụp S08 (thuộc tính + quỹ), Review Focus 1: thêm một dòng thuộc tính cùng fetched_at với bản mới.
  ids.a = await duAn("da13-hai-ban-s08");
  const mA = await noiLuat(ids.a, "S08");
  await thuocTinhS08(mA, "p-cu", BAN_CU, { investor: "CĐT A", ownership: "Sổ hồng lâu dài", area: "10 ha", progress: "Đã bàn giao" });
  await thuocTinhS08(mA, "p-moi-1", BAN_MOI, { investor: "CĐT Z", ownership: "Sổ đỏ", area: "9 ha", progress: "Đang thi công" });
  await thuocTinhS08(mA, "p-moi-2", BAN_MOI, { investor: "CĐT B", ownership: "", area: "KHÁC", progress: "Đang thi công" });
  await quyS08(mA, "i-cu", BAN_CU, Array.from({ length: 10 }, (_, i) => ["notSold", GIA(1 + i)]));
  await quyS08(mA, "i-moi", BAN_MOI, [["notSold", GIA(3)], ["notSold", GIA(5)], ["notSold", GIA(7)], ["notSold", null],
    ["sold", GIA(4)], ["sold", GIA(6)]]);
  await tin(ids.a);
  // Toà và phân khu của A: một phân khu, hai toà sống + một toà đã gộp dưới phân khu.
  const pk = Number((await c.query(`INSERT INTO asset_nodes (node_type, name, slug, parent_id) VALUES ('subzone', 'PK', 'da13-pk', $1) RETURNING id`, [ids.a])).rows[0].id);
  for (const [k, st] of [["1", "active"], ["2", "active"], ["3", "merged"]]) {
    const key = `bld_${"0".repeat(25)}${k}`;
    await c.query(`INSERT INTO buildings (building_key, status, region_node_id, upi, iso_region, catalog_tier)
      VALUES ($1, $2, $3, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [key, st, pk]);
    await c.query(`INSERT INTO v_toa_nut_vung (building_key, region_node_id) VALUES ($1, $2)`, [key, pk]);
  }
  // B: S09 hai bản chụp; view 130 chỉ giữ bản đủ mới nhất.
  ids.b = await duAn("da13-hai-ban-s09");
  const mB = await noiLuat(ids.b, "S09");
  await quyS09(mB, "s9-cu", BAN_CU, [["AVAILABLE", GIA(1), GIA(2)], ["AVAILABLE", GIA(1), GIA(2)], ["AVAILABLE", GIA(1), GIA(2)]]);
  await quyS09(mB, "s9-moi", BAN_MOI, [["AVAILABLE", GIA(8), GIA(9)], ["SOLD", GIA(10), null]]);
  // C: quỹ S08 bản cũ hơn, S09 bản mới hơn → trọn S09.
  ids.c = await duAn("da13-hai-nguon");
  const mC8 = await noiLuat(ids.c, "S08"); const mC9 = await noiLuat(ids.c, "S09");
  await quyS08(mC8, "c-s08", BAN_CU, [["notSold", GIA(2)], ["notSold", GIA(3)], ["sold", GIA(4)]]);
  await quyS09(mC9, "c-s09", BAN_MOI, [["SOLD", GIA(11), GIA(12)]]);
  // D: S08 và S09 cùng ngày VN (giờ khác) → S08.
  ids.d = await duAn("da13-cung-ngay");
  const mD8 = await noiLuat(ids.d, "S08"); const mD9 = await noiLuat(ids.d, "S09");
  await quyS08(mD8, "d-s08", "2026-12-01T01:00:00Z", [["notSold", GIA(2)]]);
  await quyS09(mD9, "d-s09", "2026-12-01T09:00:00Z", [["AVAILABLE", GIA(20), GIA(21)], ["AVAILABLE", GIA(20), GIA(21)]]);
}

test("DA13-E2/ban-chup-moi-nhat-mot-nguon", async () => {
  const { rows, ids } = await docView(gieoAc2);
  const m = theoId(rows);
  assert.equal(m.size, rows.length, "một dự án hai dòng");
  const a = m.get(ids.a);
  assert.equal(a.investor, "CĐT B", "A: investor từ bản mới nhất (cùng fetched_at → snapshot_id lớn hơn)");
  assert.equal(a.legal_status, null, "A: chuỗi rỗng → NULL");
  assert.equal(a.project_scale, null, "A: «KHÁC» → NULL");
  assert.equal(a.inventory_total, 6, "A: tổng căn bản mới");
  assert.equal(a.inventory_available, 4, "A: căn còn bán bản mới");
  assert.equal(Number(a.cdt_price_min_vnd), GIA(3), "A: giá thấp nhất trên căn có giá của bản mới");
  assert.equal(Number(a.cdt_price_max_vnd), GIA(7), "A: giá cao nhất bản mới");
  assert.equal(a.quy_ngay, "2026-12-01", "A: inventory_as_of = ngày VN của bản mới");
  assert.equal(a.gia_ngay, "2026-12-01", "A: cdt_price_as_of = ngày của bản quỹ");
  assert.equal(a.subzone_count, 1);
  assert.equal(a.building_count, 2, "A: toà đã gộp không đếm");
  const b = m.get(ids.b);
  assert.equal(b.inventory_total, 2, "B: chỉ bản S09 mới nhất");
  assert.equal(b.inventory_available, 1);
  assert.equal(Number(b.cdt_price_min_vnd), GIA(8));
  assert.equal(Number(b.cdt_price_max_vnd), GIA(10), "B: căn thiếu giá max lấy giá min");
  const cc = m.get(ids.c);
  assert.equal(cc.inventory_total, 1, "C: trọn quỹ S09 (mới hơn), không cộng S08");
  assert.equal(cc.inventory_available, 0);
  assert.equal(Number(cc.cdt_price_min_vnd), GIA(11));
  assert.equal(Number(cc.cdt_price_max_vnd), GIA(12));
  assert.equal(cc.sales_status, null);
  const d = m.get(ids.d);
  assert.equal(d.inventory_total, 1, "D: cùng ngày VN → S08");
  assert.equal(Number(d.cdt_price_max_vnd), GIA(2));
  // Giá S16 không vào: câu view không đọc nguồn S16 nào.
  assert.doesNotMatch(MIG.replace(/^--.*$/gm, ""), /s16/i, "view đọc nguồn S16");
});

const DOT_BIEN_AC2 = [
  ["đọc mọi bản chụp S08", "JOIN stg_s08_inventory i ON i.project_id = m.ma AND i.snapshot_id = b.snapshot_id",
    "JOIN stg_s08_inventory i ON i.project_id = m.ma", "a"],
  ["cộng hai nguồn quỹ",
    "SELECT DISTINCT ON (id) id, nguon, gia_min, gia_max, tong, con,\n         (luc AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS as_of\n    FROM (SELECT * FROM quy_s08 UNION ALL SELECT * FROM quy_s09) u\n   ORDER BY id, (luc AT TIME ZONE 'Asia/Ho_Chi_Minh')::date DESC NULLS LAST, (nguon = 'S08') DESC",
    "SELECT id, min(nguon) AS nguon, min(gia_min) AS gia_min, max(gia_max) AS gia_max, sum(tong) AS tong, sum(con) AS con,\n         max((luc AT TIME ZONE 'Asia/Ho_Chi_Minh')::date) AS as_of\n    FROM (SELECT * FROM quy_s08 UNION ALL SELECT * FROM quy_s09) u\n   GROUP BY id", "c"],
];
for (const [ten, cu, moi, o] of DOT_BIEN_AC2) {
  test(`DA13-E2/dot-bien: ${ten}`, async () => {
    const that = theoId((await docView(gieoAc2)).rows);
    const { rows, ids } = await docView(gieoAc2, dotBien(MIG, cu, moi));
    const r = theoId(rows).get(ids[o]);
    assert.notEqual(r?.inventory_total, that.get(ids[o]).inventory_total, `đột biến «${ten}» không đổi quỹ dự án ${o}`);
  });
}

// ---------- E3 / AC-3: huy hiệu trạng thái ----------
const TIEN_DO = { banGiao: "Đã bàn giao", soHong: "Nhận sổ hồng ngay", hoanThien: "Đã hoàn thiện", thiCong: "Đang thi công",
  rong: "", la: "Chữ lạ chưa có trong ánh xạ" };
const QUY = ["s08Con", "s09Con", "hetCan", "khongQuy"];
async function gieoAc3(ids) {
  for (const q of QUY) for (const [t, chu] of Object.entries(TIEN_DO)) {
    const id = await duAn(`da13-${q}-${t}`.toLowerCase());
    ids[`${q}.${t}`] = id;
    const m8 = await noiLuat(id, "S08");
    await thuocTinhS08(m8, `t-${id}`, BAN_MOI, { investor: "CĐT", progress: chu });
    await tin(id);
    if (q === "s08Con") await quyS08(m8, `q-${id}`, BAN_MOI, [["notSold", GIA(2)], ["sold", GIA(3)]]);
    if (q === "hetCan") await quyS08(m8, `q-${id}`, BAN_MOI, [["sold", GIA(2)]]);
    if (q === "s09Con") await quyS09(await noiLuat(id, "S09"), `q-${id}`, BAN_MOI, [["AVAILABLE", GIA(2), GIA(3)], ["SOLD", GIA(4), GIA(5)]]);
  }
}
const COMPLETE = new Set(["banGiao", "soHong"]);
const huyHieu = (q, t) => (q === "s08Con" || q === "s09Con" ? "dang_mo_ban" : COMPLETE.has(t) ? "da_ban_giao" : null);

test("DA13-E3/huy-hieu-ma-tran", async () => {
  const { rows, ids } = await docView(gieoAc3);
  const m = theoId(rows);
  for (const q of QUY) for (const t of Object.keys(TIEN_DO)) {
    const r = m.get(ids[`${q}.${t}`]);
    assert.ok(r, `${q} × ${t}: vắng dòng`);
    assert.equal(r.status_badge, huyHieu(q, t), `${q} × ${t}: status_badge`);
    assert.equal(r.development_status, COMPLETE.has(t) ? "Complete" : null, `${q} × ${t}: development_status`);
    assert.equal(r.sales_status, q === "s08Con" || q === "s09Con" ? "OnSale" : null, `${q} × ${t}: sales_status`);
  }
});

test("DA13-E3/dot-bien: đảo thứ tự ưu tiên", async () => {
  const sql = dotBien(MIG, "CASE WHEN q.con > 0 THEN 'dang_mo_ban'\n            WHEN td.code = 'Complete' THEN 'da_ban_giao' END",
    "CASE WHEN td.code = 'Complete' THEN 'da_ban_giao'\n            WHEN q.con > 0 THEN 'dang_mo_ban' END");
  const { rows, ids } = await docView(gieoAc3, sql);
  const m = theoId(rows);
  const lech = QUY.flatMap((q) => Object.keys(TIEN_DO).map((t) => [q, t])).filter(([q, t]) => m.get(ids[`${q}.${t}`])?.status_badge !== huyHieu(q, t));
  assert.ok(lech.length > 0, "đảo ưu tiên mà bảng viết tay vẫn khớp — phép đo không phân biệt");
});

/** Các bộ (raw, code) của một CTE VALUES trong câu view. */
function valuesCua(cte) {
  const khoi = MIG.match(new RegExp(`${cte} \\([^)]*\\) AS \\(VALUES([\\s\\S]*?)\\n\\),`));
  assert.ok(khoi, `không thấy CTE ${cte}`);
  return [...khoi[1].matchAll(/\(([^)]*)\)/g)].map((x) => x[1].split(",").map((s) => s.trim().replace(/^'|'$/g, "")));
}
test("DA13-E3/anh-xa-yaml-khop-view", () => {
  const yamlTd = YAML_MAP.development_status.values.filter((v) => v.code).map((v) => [v.raw, v.code]).sort();
  assert.deepEqual(valuesCua("anh_xa_tien_do").sort(), yamlTd, "tiến độ: VALUES của view khác mappings.yaml");
  const yamlBan = YAML_MAP.sales_status.values.filter((v) => v.code).map((v) => [v.nguon, v.raw, v.code]).sort();
  assert.deepEqual(valuesCua("anh_xa_ban").sort(), yamlBan, "trạng thái bán: VALUES của view khác mappings.yaml");
  assert.deepEqual(YAML_MAP.status_badge.map((x) => x.code), ["dang_mo_ban", "da_ban_giao"], "thứ tự ưu tiên huy hiệu");
});

test("DA13-E3/chu-la-duoc-dem", async () => {
  // Chữ tiến độ trên DB không có dòng trong mappings.yaml → đếm được (câu đếm của probe AC-3 dùng cùng cách so).
  const biet = YAML_MAP.development_status.values.map((v) => v.raw);
  let dem;
  await docView(async (ids) => {
    await gieoAc3(ids);
    dem = Number((await c.query(`SELECT count(DISTINCT progress_raw) AS n FROM stg_s08_project
      WHERE NULLIF(btrim(progress_raw), '') IS NOT NULL AND NOT (progress_raw = ANY ($1))`, [biet])).rows[0].n);
  });
  assert.equal(dem, 1, "đúng một chữ lạ trong bộ cấy");
});
