// thuoc-tinh-can-nguon-kho.itest.mjs — hồ sơ chuan-hoa-thuoc-tinh-can (DA77): ca «DA77-AC-4, 5, 6, 7» trên cụm PostGIS dùng một lần.
// Chạy: bash _acceptance/chuan-hoa-thuoc-tinh-can/probes/db.sh DA77-AC-<4|5|6|7>. DB phải tên oneinvest_suite_* (db/db-thu.sh --chay-trong).
// Mỗi ca một giao dịch ROLLBACK; ca cuối tệp chạy lệnh thật nên COMMIT, cụm dùng một lần tự huỷ. Mã căn, tên snapshot trong tệp là chữ bịa.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { promisify } from "node:util";
import pg from "pg";
import { ghi, inBang, keHoach, rutNguon, tinh, tomTat } from "../scripts/thuoc-tinh-can-nguon-kho.mjs";
import { ghi as ghiS16, tinh as tinhS16 } from "../scripts/thuoc-tinh-can-s16.mjs";

const LENH = join(import.meta.dirname, "../scripts/thuoc-tinh-can-nguon-kho.mjs");
const URL_DB = process.env.DATABASE_URL ?? "";
const TEN = URL_DB.split("?")[0].split("/").pop();
let c;
before(async () => {
  assert.match(TEN, /^oneinvest_suite_/, "chỉ chạy trên DB thử của riêng lượt (db/db-thu.sh … --chay-trong)");
  c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
});
after(async () => { await c?.end(); });
const q = async (s, p) => (await c.query(s, p)).rows;
const ca = (ten, ham) => test(ten, async () => { await c.query("BEGIN"); try { await ham(); } finally { await c.query("ROLLBACK"); } });
const bamPB = async (loc = "true") => (await q(`SELECT md5(coalesce(string_agg(id || '|' || subject_key || '|' || field || '|' || value || '|' || coalesce(retracted_at::text, '-'), ',' ORDER BY id), '')) AS b FROM field_assertions WHERE ${loc}`))[0].b;
const bamView = async () => (await q(`SELECT md5(coalesce(string_agg(v::text, ',' ORDER BY unit_key), '')) AS b FROM v_unit_thuoc_tinh v`))[0].b;

let so = 0;
const T16 = "2026-11-24T01:00:00Z", T10 = "2026-12-21T01:00:00Z", T08 = "2026-12-19T01:00:00Z";
const SNAP = { S16: "zz-snap-muoi-sau", S10: "zz-snap-muoi", S08: "zz-snap-tam" };
/** Một dự án: căn = [{ ma, s16, s10, s08, khongCan }]. Nối S08 ở bảng riêng, S10 ở project_links (hai bảng bù nhau). */
async function dung(ten, can, { noi10 = true, noi08 = true } = {}) {
  const du = `zz-${ten}`;
  for (const [n, l] of [["S16", T16], ["S10", T10], ["S08", T08]]) {
    await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', $2, $3, '{}') ON CONFLICT DO NOTHING`, [SNAP[n], n, l]);
  }
  const nut = (await q(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, dd_field, meta) VALUES ('project', $1, $1, '{}', '{}', 'SubdivisionName', '{}') RETURNING id`, [du]))[0].id;
  const con = (await q(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, dd_field, meta, parent_id) VALUES ('subzone', $1, $1, '{}', '{}', 'ComplexName', '{}', $2) RETURNING id`, [`${du}-khu`, nut]))[0].id;
  const bld = `bld_${String(++so).padStart(26, "0")}`;
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [bld, nut]);
  await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status) VALUES ('S16', $1, $2, 'noi')`, [du, nut]);
  if (noi10) await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status) VALUES ('S10', $1, $2, 'noi')`, [`t${ten}`, con]);
  if (noi08) await c.query(`INSERT INTO s08_project_links (project_id, asset_node_id, status) VALUES ($1, $2, 'noi')`, [`e${ten}`, nut]);
  const unit = {};
  for (const [i, x] of can.entries()) {
    await c.query(`INSERT INTO stg_s16_can (snapshot_id, du_an, khu_nhan, toa_ten, ma_can, pha) VALUES ($1, $2, 'K', 'T', $3, 1)`, [SNAP.S16, du, x.ma]);
    if (!x.khongCan) {
      unit[x.ma] = `unt_${String(so).padStart(6, "0")}${String(i + 1).padStart(20, "0")}`;
      await c.query(`INSERT INTO units (unit_key, building_key, sub_id, catalog_tier) VALUES ($1, $2, $1, 'xac_minh')`, [unit[x.ma], bld]);
      await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S16')`, [unit[x.ma], `${du}/${x.ma}`]);
    }
    if (x.s16) await them16(du, x.ma, x.s16);
    if (x.s10) await them10(ten, x.ma, x.s10);
    if (x.s08) await them08(ten, x.ma, x.s08);
  }
  return { du, nut, unit };
}
async function them16(du, ma, x, snap = SNAP.S16) {
  await c.query(`INSERT INTO stg_s16_can_chi_tiet (snapshot_id, du_an, toa, ma_can, dong, height_type, property_type, bedroom, bathroom, direction, balcony_direction, area_using, area_building, house_style)
    VALUES ($1, $2, 'T', $3, 0, $4, $5, $6, 0, $7, $8, $9, $10, 'TWO_BEDROOMS')`, [snap, du, ma, x.cao ? "HIGH_RISE" : "LOW_RISE", x.loai ?? "UNDEF", x.pn ?? 0, x.huong ?? "", x.bc ?? "", x.san ?? 0, x.dat ?? 0]);
}
let dem = 0;
const them10 = (ten, ma, x, snap = SNAP.S10, luc = T10) => c.query(`INSERT INTO stg_s10_stock (stock_id, source_id, project_id, block_type, unit_number, property_sub_type_raw, lot_size_m2, building_area_m2, direction_faces_raw, snapshot_id, captured_at, raw_row)
    VALUES ($1, $1, $2, 178, $3, $4, $5, $6, $7, $8, $9, '-')`, [`k${++dem}`, `t${ten}`, ma, x.loai ?? null, x.dat ?? null, x.san ?? null, x.huong ?? null, snap, luc]);
const them08 = (ten, ma, x, snap = SNAP.S08, luc = T08) => c.query(`INSERT INTO stg_s08_inventory (source_id, snapshot_id, project_id, project_type, state, product_code, land_area, construction_area, base_direction_name, number_of_room, payload, fetched_at)
    VALUES ($1, $2, $3, $4, 'notSold', $5, $6, $7, $8, $9, jsonb_build_object('carpet_area', $11::numeric), $10)`, [`k${++dem}`, snap, `e${ten}`, x.cao ? "high_rise" : "low_rise", ma, x.dat ?? null, x.san ?? null, x.huong ?? null, x.pn ?? null, luc, x.tt ?? null]);
const day = (n, ham) => Array.from({ length: n }, (_, i) => ham(i));
const chay = async (opts, optsGhi) => { const kq = await tinh(c, opts); const kh = keHoach(kq); const r = await ghi(c, kh, "thu", optsGhi); return { kq, kh, r }; };
const moi = () => q(`SELECT subject_key, field, value, evidence_tier, method, rule_id, evidence, observed_at FROM field_assertions WHERE rule_id LIKE 'ttc-%' AND retracted_at IS NULL ORDER BY subject_key, field, value`);
const phan = (kq, nguon, field) => kq.nhom.find((x) => x.nguon === nguon && x.field === field)?.phan;

/** Dự án A chỉ S08, thấp tầng: đất 27/30 khớp (có cặp lệch đúng 0,5 và 0,51), sàn 26/30, hướng 29/29; 5 căn trống có trong danh bạ, 2 mã trống chưa có căn. */
const duAnA = (hong = 0) => [
  ...day(30, (i) => ({ ma: `ZA1-${100 + i}`, s16: { dat: 100, san: 200, huong: i < 29 ? "SE" : "" },
    s08: { dat: i < 27 - hong ? (i % 2 ? 100.5 : 100) : 100.51, san: i < 26 ? 200 : 300, huong: "Đông Nam" } })),
  ...day(5, (i) => ({ ma: `ZA2-${100 + i}`, s08: { dat: 90, san: 180, huong: "Đông" } })),
  ...day(2, (i) => ({ ma: `ZA3-${100 + i}`, khongCan: true, s08: { dat: 90, san: 180, huong: "Đông" } })),
];
/** Dự án B: 29 căn so S16 lệch gần hết, S10 trùng S08; 3 căn trống. */
const duAnB = () => [
  ...day(29, (i) => ({ ma: `ZB1-${100 + i}`, s16: { dat: 50 }, s10: { dat: 70, loai: "Liền kề" }, s08: { dat: 70 } })),
  ...day(3, (i) => ({ ma: `ZB2-${100 + i}`, s10: { dat: 70, loai: "Liền kề" }, s08: { dat: 70 } })),
];
/** Dự án C: đất đạt ở cả hai nguồn. S10 30/30, S08 27/30 (hay 30/30 khi `bang`). Ba căn trống: gần nhau, lệch, và mã trùng lệch. */
const duAnC = (bang = false) => [
  ...day(30, (i) => ({ ma: `ZC1-${100 + i}`, s16: { dat: 100 }, s10: { dat: 100, loai: "Liền kề" }, s08: { dat: bang || i < 27 ? 100 : 120 } })),
  { ma: "ZC2-1", s10: { dat: 85.2, loai: "Liền kề" }, s08: { dat: 85.4 } },
  { ma: "ZC2-2", s10: { dat: 85.2, loai: "Liền kề" }, s08: { dat: 86 } },
];

ca("DA77-AC-4 nhóm so, bốn phán, số bù, số chờ căn; không ghi dòng nào", async () => {
  await dung("thua", duAnA());
  await dung("thub", duAnB());
  await dung("thuc", duAnC());
  const truoc = await bamPB();
  const kq = await tinh(c);
  const kh = keHoach(kq);
  const nh = (d, n, f) => { const x = kq.nhom.find((y) => y.du_an === `zz-${d}` && y.nguon === n && y.field === f); return [x.k, x.n, x.phan]; };
  assert.deepEqual(nh("thua", "S08", "lot_size_area"), [27, 30, "dat"], "0,5 m² phải khớp, 0,51 m² phải lệch");
  assert.deepEqual(nh("thua", "S08", "living_area"), [26, 30, "duoi-nguong"]);
  assert.deepEqual(nh("thua", "S08", "direction_faces"), [29, 29, "thieu-mau"]);
  assert.deepEqual(nh("thub", "S10", "lot_size_area"), [0, 29, "thieu-mau"], "S10 trùng S08 không thay được S16");
  const t = tomTat(kq, kh);
  // thiếu mẫu: A sáu ô hướng (5 căn trống + 1 căn S16 không ghi hướng); B 3 đất + 32 loại; C 32 loại (S16 không ghi loại căn nào)
  assert.deepEqual(t.bu.phan, { dat: 6, "hai-nguon-lech": 1, "duoi-nguong": 5, "thieu-mau": 6 + 35 + 32 }, "số ô có căn theo phán");
  assert.deepEqual([t.bu.truong.lot_size_area, t.cho_can.tong, t.cho_can.phan["thieu-mau"], t.trung_hai_nguon.co_can], [6, 2, 2, 3]);
  const ra = inBang(kq, kh);
  assert.match(ra, /BÙ ĐƯỢC 6 ô · CHỜ CĂN 2 ô/);
  assert.match(ra, /trùng hai nguồn .*: có căn 3 · chờ căn 0/);
  for (const chu of ["dat", "duoi-nguong", "thieu-mau", "hai-nguon-lech"]) assert.ok(ra.includes(`| ${chu}`), `đầu ra thiếu phán ${chu}`);
  assert.equal(await bamPB(), truoc, "DA77-AC-4 đối chiếu mà đổi phát biểu");
});
ca("DA77-AC-4 đầu ra của lệnh không có mã căn, tên snapshot, tên nguồn; dự án in tên ngắn", async () => {
  await dung("thua", duAnA());
  const kq = await tinh(c);
  const ra = inBang(kq, keHoach(kq)) + JSON.stringify(tomTat(kq, keHoach(kq)));
  for (const cam of [/Z[ABC]\d-/, /unt_|bld_/, /zz-/, ...Object.values(SNAP).map((s) => new RegExp(s))]) assert.doesNotMatch(ra, cam, `DA77-AC-4 đầu ra lộ ${cam}`);
});
ca("DA77-AC-4 chiều đỏ: thêm một căn lệch vào nhóm 27/30 thì phán thành dưới ngưỡng", async () => {
  await dung("thua", duAnA(1));
  const kq = await tinh(c);
  assert.equal(phan(kq, "S08", "lot_size_area"), "duoi-nguong");
  assert.equal(tomTat(kq, keHoach(kq)).bu.tong, 0);
});
ca("DA77-AC-4 lần thu mới thiếu hẳn một dự án thì dự án đó giữ lần thu trước; dự án chưa nối thì không so", async () => {
  await dung("thua", duAnA());
  await dung("thud", duAnA(), { noi08: false });
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ('zz-snap-sau', 'vn', 'S08', '2026-12-26', '{}')`);
  await them08("khac", "ZZ-1", { dat: 1 }, "zz-snap-sau", "2026-12-26T00:00:00Z");
  const kq = await tinh(c);
  assert.deepEqual([...new Set(kq.nhom.map((x) => x.du_an))], ["zz-thua"]);
  assert.equal(tomTat(kq, keHoach(kq)).bu.tong, 5);
});

ca("DA77-AC-5 chỉ ghi ô đạt, căn có trong danh bạ, ô S16 trống; đủ khoá bằng chứng; lượt hai 0 dòng", async () => {
  const a = await dung("thua", duAnA());
  await dung("thub", duAnB());
  const cc = await dung("thuc", duAnC());
  const { r } = await chay();
  const ds = await moi();
  assert.deepEqual([r.them, r.rut, ds.length], [6, 0, 6]);
  assert.deepEqual(ds.filter((x) => x.rule_id === "ttc-s08").map((x) => [x.subject_key, x.field, x.value]), day(5, (i) => [a.unit[`ZA2-${100 + i}`], "lot_size_area", "90"]));
  assert.deepEqual(ds.filter((x) => x.rule_id === "ttc-s10").map((x) => [x.subject_key, x.value]), [[cc.unit["ZC2-1"], "85.2"]], "nguồn có tỉ lệ cao hơn thắng; cặp lệch 0,8 m² không ghi");
  for (const x of ds) {
    assert.deepEqual([x.evidence_tier, x.method], ["observed", "e1_rule"]);
    assert.equal(LUAT_NGUON[x.rule_id], x.evidence.nguon);
    for (const k of ["nguon", "truong_nguon", "khop", "co_mau", "ti_le", "snap_bam", "lan_thu"]) assert.ok(x.evidence[k] !== undefined && x.evidence[k] !== null, `evidence thiếu ${k}`);
    assert.doesNotMatch(JSON.stringify(x.evidence), /zz-snap/, "evidence mang tên snapshot");
  }
  assert.deepEqual([ds.find((x) => x.rule_id === "ttc-s08").evidence.truong_nguon, ds.find((x) => x.rule_id === "ttc-s08").evidence.ti_le], ["land_area", 0.9]);
  const bam = await bamPB();
  const hai = await chay();
  assert.deepEqual([hai.r.them, hai.r.rut, await bamPB()], [0, 0, bam], "DA77-AC-5 lượt hai không phải 0 dòng");
});
const LUAT_NGUON = { "ttc-s08": "S08", "ttc-s10": "S10" };
ca("DA77-AC-5 hai nguồn bằng tỉ lệ thì lấy S08", async () => {
  const cc = await dung("thuc", duAnC(true));
  await chay();
  assert.deepEqual((await moi()).map((x) => [x.subject_key, x.value, x.rule_id]), [[cc.unit["ZC2-1"], "85.4", "ttc-s08"]]);
});
ca("DA77-AC-5 ô đã có phát biểu của người sửa hay nguồn khác thì không bù; mã trùng khác đất thì không ghi", async () => {
  const a = await dung("thua", duAnA());
  await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, observed_at, changed_by) VALUES ('Unit', $1, 'lot_size_area', '77', 'fact', 'hitl', now(), 'hitl:thu')`, [a.unit["ZA2-100"]]);
  await them08("thua", "ZA2.101", { dat: 90.1, san: 180 });
  await chay();
  assert.deepEqual((await moi()).map((x) => x.subject_key), [102, 103, 104].map((n) => a.unit[`ZA2-${n}`]));
});
function kiemNguong(ds) { assert.deepEqual([...new Set(ds.map((x) => x.field))], ["lot_size_area"], "DA77-AC-5 ghi từ nhóm chưa đạt"); }
ca("DA77-AC-5 chiều đỏ: hạ ngưỡng về 0 thì phép đo báo ghi từ nhóm chưa đạt", async () => {
  await dung("thua", duAnA());
  await chay();
  kiemNguong(await moi());
  await chay({ nguong: { ti_le: 0, mau: 0, lech: 0.5 } });
  const ds = await moi();
  assert.throws(() => kiemNguong(ds), /ghi từ nhóm chưa đạt/);
});
test("DA77-AC-5 ghi hay rút vào DB tên oneinvest thiếu --db-that thì thoát 2 trước khi nối; cờ sai thoát 2", () => {
  const goi = (...a) => spawnSync(process.execPath, [LENH, ...a], { encoding: "utf8", env: { ...process.env, DATABASE_URL: "postgres://127.0.0.1:1/oneinvest" } });
  for (const a of [["--ghi"], ["--rut", "S08"]]) { const r = goi(...a); assert.equal(r.status, 2, r.stderr); assert.match(r.stderr, /--db-that/); }
  assert.equal(goi("--ghi", "--db-that").status, 1, "có cờ thì đi tới bước nối (cổng 1 không ai nghe)");
  // URL không ghi tên DB: pg lấy PGDATABASE, rồi tên người dùng. Rào phải xét tên DB mà pg thật sự nối.
  const goiKhongTen = (url, env, ...a) => spawnSync(process.execPath, [LENH, ...a], { encoding: "utf8", env: { ...process.env, PGDATABASE: undefined, PGUSER: undefined, ...env, DATABASE_URL: url } });
  for (const [url, env] of [["postgres://127.0.0.1:1", { PGUSER: "oneinvest" }], ["postgres://127.0.0.1:1/", { PGUSER: "ai-do", PGDATABASE: "oneinvest" }]]) {
    for (const a of [["--ghi"], ["--rut", "S08"]]) { const r = goiKhongTen(url, env, ...a); assert.equal(r.status, 2, `DA77-AC-5 URL không tên DB lọt rào: ${r.stderr}`); assert.match(r.stderr, /--db-that/); }
  }
  for (const a of [["--rut"], ["--rut", "S16"], ["--rut", "S08", "--ghi"], ["--la"]]) assert.equal(goi(...a).status, 2, a.join(" "));
  const xa = spawnSync(process.execPath, [LENH], { encoding: "utf8", env: { ...process.env, DATABASE_URL: "postgres://vi-du.invalid:5432/oneinvest_thu" } });
  assert.equal(xa.status, 2);
  // PGHOST không che được máy chủ ngoài ghi trong URL: pg nối theo URL
  for (const [url, env] of [["postgres://vi-du.invalid:5432/oneinvest_thu", { PGHOST: "localhost" }], ["postgres:///oneinvest_thu", { PGHOST: "vi-du.invalid" }]]) {
    const r = goiKhongTen(url, env);
    assert.deepEqual([r.status, /ngoài máy này/.test(r.stderr)], [2, true], r.stderr);
  }
});
const nap16 = async (snap, luc, du, ma, x) => {
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', 'S16', $2, '{}')`, [snap, luc]);
  await them16(du, ma, x, snap);
  const kq = await tinhS16(c, { snapshot: snap });
  await ghiS16(c, kq.phat, kq.observed_at, "thu16");
};
const dat = async (u) => (await q(`SELECT lot_size_area::float8 AS d FROM v_unit_thuoc_tinh WHERE unit_key = $1`, [u]))[0]?.d ?? null;
async function s16Thang(optsGhi) {
  const a = await dung("thua", duAnA());
  await chay({}, optsGhi);
  assert.equal(await dat(a.unit["ZA2-100"]), 90);
  // số S16 cấy lệch dưới 0,5 m²: khác giá trị S08 để phân biệt được nguồn, mà nhóm vẫn trên ngưỡng
  await nap16("zz-16-truoc", "2026-11-25T00:00:00Z", a.du, "ZA2-100", { dat: 90.3 });
  assert.equal(await dat(a.unit["ZA2-100"]), 90.3, "S16 thắng khi thu trước");
  await nap16("zz-16-sau", "2027-01-05T00:00:00Z", a.du, "ZA2-101", { dat: 90.4 });
  assert.equal(await dat(a.unit["ZA2-101"]), 90.4, "S16 thắng khi thu sau");
  return a;
}
ca("DA77-AC-6 S16 có số, thu trước hay thu sau, thì view trả S16; lượt ghi kế rút dòng thừa có lý do; dòng S16 không đổi", async () => {
  const a = await s16Thang();
  const goc = await bamPB("rule_id IS NULL");
  const { r } = await chay();
  assert.deepEqual([r.them, r.rut], [0, 2]);
  assert.deepEqual(await q(`SELECT subject_key, retract_reason FROM field_assertions WHERE rule_id = 'ttc-s08' AND retracted_at IS NOT NULL ORDER BY 1`),
    ["ZA2-100", "ZA2-101"].map((m) => ({ subject_key: a.unit[m], retract_reason: "s16-da-co-so" })));
  assert.equal(await bamPB("rule_id IS NULL"), goc, "DA77-AC-6 đổi phát biểu của S16");
});
ca("DA77-AC-6 chiều đỏ: ghi ở lớp fact thì ca «S16 thắng khi thu trước» đỏ", async () => {
  await assert.rejects(s16Thang({ lop: "fact", phuongPhap: "source_field" }), /S16 thắng khi thu trước/);
});
ca("DA77-AC-6 nhóm tụt ngưỡng thì rút; giá trị nguồn đổi thì rút dòng cũ, ghi dòng mới", async () => {
  const a = await dung("thua", duAnA());
  await chay();
  await c.query(`UPDATE stg_s08_inventory SET land_area = 91 WHERE product_code = 'ZA2-100'`);
  const doi = await chay();
  assert.deepEqual([doi.r.them, doi.r.rut, await dat(a.unit["ZA2-100"])], [1, 1, 91]);
  await c.query(`UPDATE stg_s08_inventory SET land_area = 140 WHERE product_code = 'ZA1-100'`);
  const tut = await chay();
  assert.deepEqual([tut.r.them, tut.r.rut, (await moi()).length], [0, 5, 0]);
  assert.deepEqual((await q(`SELECT retract_reason AS l, count(*)::int AS n FROM field_assertions WHERE rule_id = 'ttc-s08' GROUP BY 1 ORDER BY 1`)), [{ l: "gia-tri-nguon-doi", n: 1 }, { l: "nhom-khong-dat", n: 5 }]);
});
ca("DA77-AC-6 ô hướng đổi từ một sang hai mã: view trả đủ hai mã, không trộn dòng cũ", async () => {
  const a = await dung("thua", [...day(30, (i) => ({ ma: `ZA1-${100 + i}`, s16: { huong: "SE" }, s08: { huong: "Đông Nam" } })), { ma: "ZA2-100", s08: { huong: "Đông" } }]);
  await chay();
  await c.query(`UPDATE stg_s08_inventory SET base_direction_name = 'Đông - Nam', fetched_at = '2026-12-20' WHERE product_code = 'ZA2-100'`);
  await chay();
  const v = (await q(`SELECT direction_faces AS h, nguon FROM v_unit_thuoc_tinh WHERE unit_key = $1`, [a.unit["ZA2-100"]]))[0];
  assert.deepEqual([v.h, v.nguon], [["east", "south"], ["S08"]]);
});
ca("DA77-AC-6 --rut S10 giữ S08; rút cả hai thì view bằng trước khi ghi; dòng S16 không đổi", async () => {
  const a = await dung("thua", duAnA());
  await dung("thuc", duAnC());
  await nap16("zz-16-truoc", "2026-11-25T00:00:00Z", a.du, "ZA1-100", { dat: 100, san: 200 });
  const view = await bamView();
  const goc = await bamPB("rule_id IS NULL");
  await chay();
  assert.notEqual(await bamView(), view);
  assert.equal(await rutNguon(c, "S10"), 1);
  assert.deepEqual([...new Set((await moi()).map((x) => x.rule_id))], ["ttc-s08"]);
  assert.equal(await rutNguon(c, "S08"), 5);
  assert.deepEqual([await bamView(), await bamPB("rule_id IS NULL")], [view, goc]);
  await assert.rejects(rutNguon(c, "S16"), /S08 hoặc S10/);
});
// AC-7, vế cloud: bốn bảng chiếu và registry_buildings là đường duy nhất đưa phát biểu của căn lên cloud (danh sách ở bang-chieu-cloud.md).
const MIG = (ten) => readFileSync(join(import.meta.dirname, "../../db/migrations", ten), "utf8");
/** Thân view của 173, trước khi có lớp lọc — chiều đỏ. */
const than173 = (view, ten = view) => { const m = MIG("173_danh_ba_len_cloud.sql"); const i = m.indexOf(`CREATE OR REPLACE VIEW ${view} AS`); return m.slice(i, m.indexOf("\n;\n", i)).replace(`VIEW ${view} AS`, `VIEW ${ten} AS`); };
const CHIEU = ["registry_buildings", "registry_building_names", "registry_units", "registry_code_hashes", "registry_building_listing_counts"];
/** Nội dung bản chiếu như sync-cloud sẽ đọc: làm tươi bằng hàm thật rồi lấy mọi dòng. */
async function banChieu() {
  await c.query("SELECT set_config('onehub.danh_ba_khoa', 'khoa-thu-da77', true)");
  await c.query("SELECT lam_tuoi_ban_chieu()");
  const ra = {};
  for (const b of CHIEU) ra[b] = (await q(`SELECT t::text AS d FROM ${b} t ORDER BY 1`)).map((r) => r.d);
  return ra;
}
/** Dự án cho bản chiếu, cao tầng vì nhà thấp tầng không có phòng ngủ S16 (DA84): S08 bù diện tích và phòng ngủ ở căn trống; toà có thật trong registry_buildings. */
const duAnChieu = () => [
  ...day(30, (i) => ({ ma: `ZA1-${100 + i}`, s16: { cao: true, san: 200, pn: 3 }, s08: { cao: true, tt: 200, pn: 3 } })),
  ...day(5, (i) => ({ ma: `ZA2-${100 + i}`, s08: { cao: true, tt: 180, pn: 2 } })),
];
/** Ghi số bù bằng đường thật, thêm một phát biểu loại nhà của luật S10 (hôm nay S10 chưa nối dự án nào nên phải cấy) → bản chiếu trước, sau. */
async function chieuQuaGhi() {
  const a = await dung("thua", duAnChieu());
  await nap16("zz-16-chieu", "2026-11-25T00:00:00Z", a.du, "ZA1-100", { cao: true, san: 200, pn: 3 });
  const truoc = await banChieu();
  const { r, kh } = await chay();
  assert.deepEqual([r.them, [...new Set(kh.them.map((x) => x.field))].sort()], [10, ["bedrooms", "living_area"]], "tiền đề: có số bù ở hai trường của bản chiếu");
  await ghi(c, { them: [{ subject_key: a.unit["ZA2-100"], field: "property_type", value: "house", rule_id: "ttc-s10", observed_at: T10, evidence: { nguon: "S10" } }], rut: [] }, "thu");
  assert.equal(await dat2(a.unit["ZA2-100"]), 180, "tiền đề: máy thu thấy số bù");
  return { truoc, sau: await banChieu(), can: a.unit["ZA2-100"] };
}
const dat2 = async (u) => (await q(`SELECT living_area::float8 AS d FROM v_unit_thuoc_tinh WHERE unit_key = $1`, [u]))[0]?.d ?? null;
ca("DA77-AC-7 bản chiếu lên cloud trước và sau --ghi trùng từng dòng; số S16 vẫn lên", async () => {
  const { truoc, sau } = await chieuQuaGhi();
  assert.ok(truoc.registry_units.length >= 35 && truoc.registry_buildings.length >= 1, "tiền đề: bản chiếu có căn, có toà");
  assert.ok(truoc.registry_units.some((d) => /,200,3,/.test(d)), `tiền đề: số S16 có trong bản chiếu`);
  for (const b of CHIEU) assert.deepEqual(sau[b], truoc[b], `DA77-AC-7 bản chiếu ${b} đổi sau --ghi`);
});
ca("DA77-AC-7 chiều đỏ: view căn không lọc thì số bù vào registry_units", async () => {
  await c.query(than173("registry_units", "v_chieu_units"));
  const { truoc, sau } = await chieuQuaGhi();
  assert.equal(sau.registry_units.filter((d) => !truoc.registry_units.includes(d)).length, 5, "phải lệch đúng năm căn được bù");
});
ca("DA77-AC-7 chiều đỏ: view toà không lọc thì một ô loại nhà làm cả toà rời bản chiếu", async () => {
  await c.query(than173("v_toa_l4"));
  const { truoc, sau } = await chieuQuaGhi();
  assert.equal(truoc.registry_buildings.length - sau.registry_buildings.length, 1);
  assert.ok(sau.registry_units.length < truoc.registry_units.length);
});
ca("DA77-AC-7 khi chưa có số bù, bản chiếu trước và sau migration 181 trùng từng dòng", async () => {
  await c.query(than173("v_toa_l4")); await c.query(than173("registry_units", "v_chieu_units"));
  const a = await dung("thua", duAnChieu());
  await nap16("zz-16-chieu", "2026-11-25T00:00:00Z", a.du, "ZA1-100", { cao: true, san: 200, pn: 3 });
  const truoc = await banChieu();
  await c.query(MIG("181_ban_chieu_bo_so_bu.sql"));
  assert.deepEqual(await banChieu(), truoc);
});
test("DA77-AC-7 lệnh --ghi từ chối khi một trong hai view chưa có lớp lọc; đối chiếu vẫn chạy", async () => {
  const goi = (...x) => spawnSync(process.execPath, [LENH, ...x], { encoding: "utf8", env: process.env });
  try {
    for (const [view, ten] of [["registry_units", "v_chieu_units"], ["v_toa_l4", "v_toa_l4"]]) {
      await c.query(than173(view, ten));
      const r = goi("--ghi");
      assert.deepEqual([r.status, /áp migration 181 trước/.test(r.stderr), r.stderr.includes(ten)], [2, true, true], r.stderr);
      assert.equal(goi().status, 0, "đối chiếu không ghi thì không chặn");
      await c.query(MIG("181_ban_chieu_bo_so_bu.sql"));
      assert.equal(goi("--ghi").status, 0);
    }
  } finally { await c.query(MIG("181_ban_chieu_bo_so_bu.sql")); }
});
// Ca cuối tệp: chạy lệnh thật nên COMMIT; field_assertions cấm xoá nên không dọn, cụm dùng một lần tự huỷ.
test("DA77-AC-5 hai lệnh --ghi chạy chồng: tổng thêm đúng 5 dòng, rồi --rut trả sạch", async () => {
  await c.query("BEGIN");
  await dung("thua", duAnA());
  await c.query("COMMIT");
  const goi = async (...a) => JSON.parse((await promisify(execFile)(process.execPath, [LENH, ...a, "--json"], { env: process.env })).stdout.trim().split("\n").pop());
  const hai = await Promise.all([goi("--ghi"), goi("--ghi")]);
  assert.deepEqual(hai.map((x) => x.da_ghi.them).sort(), [0, 5]);
  assert.equal((await moi()).length, 5);
  assert.equal((await goi("--rut", "S08")).rut, 5);
  assert.equal((await moi()).length, 0);
});
