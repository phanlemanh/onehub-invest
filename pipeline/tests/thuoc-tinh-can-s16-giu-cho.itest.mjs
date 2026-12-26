// thuoc-tinh-can-s16-giu-cho.itest.mjs — hồ sơ bo-phong-ngu-giu-cho (DA84): ca «DA84-AC-3, 4, 6» trên cụm PostGIS dùng một lần.
// Chạy: bash _acceptance/bo-phong-ngu-giu-cho/probes/db.sh DA84-AC-<3|4|6>. DB phải tên oneinvest_suite_* (db/db-thu.sh --chay-trong).
// Mọi phát biểu do lệnh thật ghi. «Lệnh trước vòng» là bản sao có luật phòng ngủ giữ chỗ bị gỡ khỏi lõi: nó dựng hiện trạng và làm chiều đỏ.
// Mong đợi viết tay từ bang-phu-ca.md, không gọi hàm của lệnh. Mã căn, tên nguồn, tên lần thu trong tệp là chữ bịa.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const GOC = join(import.meta.dirname, "../..");
const S16 = join(GOC, "pipeline/scripts/thuoc-tinh-can-s16.mjs"), BU = join(GOC, "pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs");
const LIB = join(GOC, "pipeline/lib/thuoc-tinh-can-s16.mjs");
const URL_DB = process.env.DATABASE_URL ?? "";
const TEN_NGUON = "NguonCaySau", D = TEN_NGUON.toLowerCase();
const T = ["2026-11-18T01:00:00Z", "2026-11-24T01:00:00Z", "2026-11-27T01:00:00Z", "2026-12-20T01:00:00Z"];
let c;
const q = async (s, p) => (await c.query(s, p)).rows;

/** Chạy lệnh ở môi trường tối thiểu: không khoá cloud nào tới được nó. */
function chay(tep, args = []) {
  const r = spawnSync(process.execPath, [tep, ...args, "--json"], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: "/khong-co", DATABASE_URL: URL_DB }, maxBuffer: 1 << 26 });
  const dong = r.stdout.trim().split("\n");
  const json = dong.at(-1)?.startsWith("{") ? JSON.parse(dong.pop()) : null;
  return { ma: r.status, ra: dong.join("\n"), tho: r.stdout, loi: r.stderr, json };
}
const ok = (tep, args) => { const r = chay(tep, args); assert.equal(r.ma, 0, `DA84 lệnh lỗi: ${r.ra}${r.loi}`); return r; };

/** Chạy `ham` với bản sao một lệnh; `lib`, `lenh`: các chỗ thay ở lõi và ở lệnh. Chỗ thay không còn trong mã thì đỏ. */
function voiBanSao(tep, { lib = [], lenh = [] }, ham) {
  const dau = `.da84-sao-${process.pid}`, tamLib = join(GOC, "pipeline/lib", `${dau}.mjs`), tamLenh = join(GOC, "pipeline/scripts", `${dau}.mjs`);
  const thay = (src, ds) => ds.reduce((s, [tu, sang]) => { assert.ok(s.includes(tu), `DA84 chỗ thay không còn trong mã: ${tu}`); return s.replace(tu, sang); }, src);
  try {
    writeFileSync(tamLib, thay(readFileSync(LIB, "utf8"), lib));
    writeFileSync(tamLenh, thay(readFileSync(tep, "utf8"), [["../lib/thuoc-tinh-can-s16.mjs", `../lib/${dau}.mjs`], ...lenh]));
    return ham(tamLenh);
  } finally { rmSync(tamLenh, { force: true }); rmSync(tamLib, { force: true }); }
}
const LUAT_CU = { lib: [['if (field === F.bedrooms && !(cao === "HIGH_RISE" && kieuNeuSoPhong(r)))', "if (false)"]] };
const truocVong = (tep, args) => voiBanSao(tep, LUAT_CU, (t) => ok(t, args));

// ---- Dữ liệu cấy: mỗi dự án một nút, một khối cao tầng và một khu thấp tầng ----
let so = 0;
const khoa = (tien) => `${tien}_${String(8400000 + ++so).padStart(26, "0")}`;
const unit = new Map();
async function duAn(ten) {
  const du = `${D}-${ten}`;
  const nut = (await q(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, dd_field, meta) VALUES ('project', $1, $1, '{}', '{}', 'SubdivisionName', '{}') ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`, [`da84-${ten}`]))[0].id;
  await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status) VALUES ('S16', $1, $2, 'noi')`, [du, nut]);
  await c.query(`INSERT INTO s08_project_links (project_id, asset_node_id, status) VALUES ($1, $2, 'noi')`, [`e-${ten}`, nut]);
  const toa = [khoa("bld"), khoa("bld")];
  for (const b of toa) await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [b, nut]);
  return { ten, du, toa };
}
async function themCan(d, cao, mas) {
  const u = mas.map(() => khoa("unt"));
  await c.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) SELECT u, $1, '1', u, 'xac_minh' FROM unnest($2::text[]) u`, [d.toa[cao ? 0 : 1], u]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) SELECT u, 'ma_nguon', $1 || '/' || m, 'S16' FROM unnest($2::text[], $3::text[]) x(u, m)`, [d.du, u, mas]);
  mas.forEach((m, i) => unit.set(m, u[i]));
}
const snap = async (nguon, luc) => {
  const ten = `${D}__${nguon}__lan__${luc.slice(0, 10)}`;
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', $2, $3, '{}') ON CONFLICT DO NOTHING`, [ten, nguon, luc]);
  return ten;
};
/** Một lần thu S16; dòng { ma, cao, kieu, pn }. Mọi ô khác trống nên chỉ phòng ngủ được ghi. */
async function thu(d, luc, ds) {
  const s = await snap("S16", luc);
  for (const x of ds) {
    await c.query(`INSERT INTO stg_s16_can_chi_tiet (snapshot_id, du_an, toa, ma_can, dong, height_type, house_style, property_type, bedroom, bathroom, direction, balcony_direction, area_using, area_building)
      VALUES ($1, $2, 'T', $3, $4, $5, $6, 'UNDEF', $7, 0, '', '', 0, 0)`, [s, d.du, x.ma, ++so, x.cao ? "HIGH_RISE" : "LOW_RISE", x.kieu ?? null, x.pn ?? null]);
  }
  return s;
}
/** Một lần thu S08; dòng { ma, cao, pn }. */
async function thu08(d, luc, ds) {
  const s = await snap("S08", luc);
  for (const x of ds) {
    await c.query(`INSERT INTO stg_s08_inventory (source_id, snapshot_id, project_id, project_type, state, product_code, number_of_room, payload, fetched_at) VALUES ($1, $2, $3, $4, 'notSold', $5, $6, '{}', $7)`,
      [`k${++so}`, s, `e-${d.ten}`, x.cao ? "high_rise" : "low_rise", x.ma, x.pn ?? null, luc]);
  }
}
/** Phòng ngủ còn sống của một căn, theo phương pháp ghi. */
const song = async (ma) => (await q(`SELECT method || ':' || value AS x FROM field_assertions WHERE subject_key = $1 AND field = 'bedrooms' AND retracted_at IS NULL ORDER BY 1`, [unit.get(ma)])).map((r) => r.x);
const lyDo = async (ma) => (await q(`SELECT retract_reason AS x FROM field_assertions WHERE subject_key = $1 AND field = 'bedrooms' AND retracted_at IS NOT NULL ORDER BY id`, [unit.get(ma)])).map((r) => r.x);
const bam = async () => (await q(`SELECT count(*) || '|' || md5(coalesce(string_agg(id || '|' || subject_key || '|' || field || '|' || value || '|' || coalesce(retracted_at::text, '-'), ',' ORDER BY id), '')) AS b FROM field_assertions`))[0].b;
const S = (n) => [`source_field:${n}`];
const day = (n, ham) => Array.from({ length: n }, (_, i) => ham(i));

before(async () => {
  assert.match(URL_DB.split("?")[0].split("/").pop(), /^oneinvest_suite_/, "chỉ chạy trên DB thử của riêng lượt (db/db-thu.sh … --chay-trong)");
  c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
  await c.query(`INSERT INTO source_registry (code, real_name, label_vi, status, since) VALUES ('S99', $1, 'Nguồn thử', 'active', current_date) ON CONFLICT DO NOTHING`, [TEN_NGUON]);
});
const donSach = async () => {
  await c.query(`ALTER TABLE field_assertions DISABLE TRIGGER USER; TRUNCATE field_assertions, stg_s16_can_chi_tiet, stg_s16_can, stg_s08_inventory; ALTER TABLE field_assertions ENABLE TRIGGER USER`);
  // registry_aliases chỉ thêm (055): mở trigger đúng lúc dọn, như với field_assertions.
  await c.query(`DELETE FROM project_links; DELETE FROM s08_project_links; ALTER TABLE registry_aliases DISABLE TRIGGER USER; DELETE FROM registry_aliases WHERE kind = 'ma_nguon' AND source = 'S16'; ALTER TABLE registry_aliases ENABLE TRIGGER USER; DELETE FROM airbnb_snapshots WHERE source IN ('S16', 'S08')`);
  unit.clear();
};
beforeEach(donSach);
after(async () => { await c?.end(); });

// ---- AC-3 ----
const THAP = { cao: false, kieu: "GARDEN", pn: 1 }, SHOP = { cao: true, kieu: "SHOP", pn: 1 }, HO = { cao: true, kieu: "ONE_BEDROOM", pn: 1 };
/** Ba lần thu: hai lần đầu ghi bằng lệnh trước vòng, lần ba chưa ghi. ZT-1 có dòng cùng giờ lần thu mới nhất của nó, ZT-2 có dòng cũ hơn, ZT-3 chỉ có ở lần đầu. */
async function baLanThu() {
  const d = await duAn("ba-lan");
  await themCan(d, false, ["ZT-1", "ZT-2", "ZT-3", "ZT-4"]);
  await themCan(d, true, ["ZS-1", "ZS-2", "ZH-1", "ZH-2"]);
  const lan1 = await thu(d, T[0], [..."1234"].map((n) => ({ ma: `ZT-${n}`, ...THAP })).concat({ ma: "ZS-1", ...SHOP }, { ma: "ZS-2", ...SHOP }, { ma: "ZH-1", ...HO }, { ma: "ZH-2", ...HO }));
  truocVong(S16, ["--ghi"]);
  await thu(d, T[1], [{ ma: "ZT-1", ...THAP }, { ma: "ZT-2", ...THAP }, { ma: "ZH-2", ...HO }]);
  truocVong(S16, ["--ghi"]);
  for (const m of unit.keys()) assert.deepEqual(await song(m), S(1), `tiền đề: ${m} đang có 1 phòng ngủ`);
  await c.query(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, evidence, observed_at) VALUES ('Unit', $1, 'bedrooms', '4', 'fact', 'hitl', '{"nguon":"S99"}', $2)`, [unit.get("ZT-4"), T[1]]);
  await thu(d, T[2], [{ ma: "ZT-2", ...THAP }, { ma: "ZS-1", cao: true, kieu: "TWO_BEDROOMS", pn: 2 }, { ma: "ZH-1", ...HO, pn: 2 }]);
  return { d, lan1 };
}
const sauRut = async () => Object.fromEntries(await Promise.all([...unit.keys()].map(async (m) => [m, await song(m)])));
const MONG = { "ZT-1": [], "ZT-2": [], "ZT-3": [], "ZT-4": ["hitl:4"], "ZS-1": S(2), "ZS-2": [], "ZH-1": S(2), "ZH-2": S(1) };

test("DA84-AC-3 rút dòng giữ chỗ dù cùng giờ hay cũ hơn lần thu mới nhất; lần thu sau ghi 1 nữa vẫn trống; đổi mã kiểu nhà thì có số; số người ghi còn", async () => {
  const { d } = await baLanThu();
  const r = ok(S16, ["--ghi"]).json;
  assert.deepEqual(await sauRut(), MONG);
  assert.deepEqual([r.giu_cho.tong, r.o_ghi], [{ o: 5, khai: 5, rut: 5 }, { moi: 0, doi: 2, mat: 4, xac_nhan_lai: 0 }], "ZT-4 còn số người ghi nên không phải ô mất");
  for (const m of ["ZT-1", "ZT-2", "ZT-3", "ZT-4", "ZS-2"]) assert.equal((await lyDo(m)).at(-1), `so-giu-cho:${r.run_id}`, `lý do rút của ${m}`);
  assert.equal((await lyDo("ZS-1")).at(-1), "thay-boi-lan-thu-sau");
  await thu(d, T[3], [{ ma: "ZT-1", ...THAP }, { ma: "ZT-3", ...THAP }, { ma: "ZS-2", ...SHOP }, { ma: "ZH-2", ...HO }]);
  const lai = ok(S16, ["--ghi"]).json;
  assert.deepEqual([await sauRut(), lai.giu_cho.tong.rut, lai.o_ghi.mat], [MONG, 0, 0], "lần thu sau ghi 1 nữa");
});
test("DA84-AC-3 chiều đỏ: chỉ rút dòng cũ hơn lần thu mới nhất thì căn cùng giờ còn số 1", async () => {
  await baLanThu();
  voiBanSao(S16, { lenh: [["const rutGc = await rutGiuCho(c, kq.giu_cho, runId);", "const rutGc = new Map();"]] }, (tep) => ok(tep, ["--ghi"]));
  const con = await sauRut();
  assert.throws(() => assert.deepEqual(con, MONG));
  assert.deepEqual([con["ZT-1"], con["ZT-3"], con["ZS-2"], con["ZT-2"]], [S(1), S(1), S(1), []]);
});
test("DA84-AC-3 đọc đích danh một lần thu cũ thì không rút dòng của lần thu mới hơn", async () => {
  const { lan1 } = await baLanThu();
  ok(S16, ["--snapshot", lan1, "--ghi"]);
  assert.deepEqual([await song("ZT-1"), await song("ZT-3"), await song("ZS-2")], [S(1), [], []]);
});

// ---- AC-4 ----
/** 24 ô: loại nhà × S16 × S08 × đã có dòng bù chưa. */
const O_BU = ["thap", "shop"].flatMap((nha) => [null, 1].flatMap((s16) => [null, 1, 4].flatMap((s08) => [false, true].map((daCo) => ({ nha, s16, s08, daCo, ma: `ZM-${nha}-${s16 ?? "x"}-${s08 ?? "x"}-${daCo ? "c" : "k"}`.toUpperCase() })))));
async function maTranBu() {
  const d = await duAn("bu");
  const nen = [...day(40, (i) => ({ ma: `ZA-${100 + i}`, cao: true, kieu: "TWO_BEDROOMS", pn: 2 })), ...day(40, (i) => ({ ma: `ZB-${100 + i}`, ...THAP }))];
  const o = O_BU.map((x) => ({ ...x, cao: x.nha === "shop", kieu: x.nha === "shop" ? "SHOP" : "GARDEN" }));
  const HO_TRONG = ["ZC-1", "ZC-2"].map((ma) => ({ ma, cao: true, kieu: "TWO_BEDROOMS", pn: null }));
  await themCan(d, true, [...nen, ...o, ...HO_TRONG].filter((x) => x.cao).map((x) => x.ma));
  await themCan(d, false, [...nen, ...o].filter((x) => !x.cao).map((x) => x.ma));
  await c.query(`INSERT INTO stg_s16_can (snapshot_id, du_an, khu_nhan, toa_ten, ma_can, pha) SELECT $1, $2, 'K', 'T', m, 1 FROM unnest($3::text[]) m`, [await snap("S16", T[0]), d.du, [...unit.keys()]]);
  // Lượt đầu: S16 bỏ trống mọi ô «đã có», S08 có số ở đó, và lệnh trước vòng bù.
  await thu(d, T[0], [...nen, ...o.filter((x) => x.daCo).map((x) => ({ ...x, pn: null })), HO_TRONG[0]]);
  await thu08(d, T[0], [...nen.map((x) => ({ ma: x.ma, cao: x.cao, pn: x.pn })), ...o.filter((x) => x.daCo).map((x) => ({ ma: x.ma, cao: x.cao, pn: x.s08 ?? 4 })), { ...HO_TRONG[0], pn: 2 }]);
  truocVong(BU, ["--ghi"]);
  for (const x of o.filter((y) => y.daCo)) assert.deepEqual(await song(x.ma), [`e1_rule:${x.s08 ?? 4}`], `tiền đề: ô ${x.ma} đã được bù`);
  await thu(d, T[1], o.map((x) => ({ ...x, pn: x.s16 })).concat(HO_TRONG));
  await thu08(d, T[1], [...o.map((x) => ({ ma: x.ma, cao: x.cao, pn: x.s08 })), ...HO_TRONG.map((x) => ({ ...x, pn: 2 }))]);
  return o;
}
test("DA84-AC-4 lệnh bù để trống cả 24 ô, rút dòng bù cũ, đếm ở dòng giữ riêng; căn hộ vẫn được bù và giữ số đã bù", async () => {
  const o = await maTranBu();
  const [{ id }] = await q("SELECT id FROM field_assertions WHERE subject_key = $1 AND field = 'bedrooms' AND retracted_at IS NULL", [unit.get("ZC-1")]);
  const r = ok(BU, ["--ghi"]);
  const con = [];
  for (const x of o) { const s = await song(x.ma); if (s.length) con.push(`${x.ma}: ${s}`); }
  assert.deepEqual(con, []);
  assert.deepEqual([await song("ZC-1"), await song("ZC-2")], [["e1_rule:2"], ["e1_rule:2"]]);
  assert.equal((await q("SELECT id FROM field_assertions WHERE subject_key = $1 AND field = 'bedrooms' AND retracted_at IS NULL", [unit.get("ZC-1")]))[0].id, id, "dòng đã bù của căn hộ bị ghi lại");
  // S08 đang có số ở 16 ô của ma trận và 40 nhà thấp tầng nền
  assert.deepEqual(r.json.giu_cho, { co_can: 56, cho_can: 0 });
  assert.match(r.ra, /ô phòng ngủ S16 ghi số giữ chỗ .*: có căn 56 · chờ căn 0/);
  const ly = await Promise.all(o.filter((x) => x.daCo).map(async (x) => [x.s08, (await lyDo(x.ma)).at(-1)]));
  assert.deepEqual(ly.filter(([s08, l]) => l !== (s08 === null ? "nguon-bo-trong" : "so-giu-cho")), [], "lý do rút dòng bù");
  const b = await bam();
  ok(BU, ["--ghi"]);
  assert.equal(await bam(), b, "chạy lại còn đổi");
});
test("DA84-AC-4 chiều đỏ: lệnh trước vòng, cùng dữ liệu, điền số S08 cho nhà thấp tầng lẫn gian hàng mà S16 bỏ trống", async () => {
  const o = await maTranBu();
  truocVong(BU, ["--ghi"]);
  const dien = { thap: 0, shop: 0 };
  for (const x of o) if ((await song(x.ma)).length) dien[x.nha]++;
  assert.deepEqual(dien, { thap: 4, shop: 4 });
});

// ---- AC-6 ----
/** 130 dòng phải rút ở hai dự án, 12 căn hộ không được đụng. */
async function motTramBaMuoi() {
  const a = await duAn("khu-mot"), b = await duAn("khu-hai");
  const nha = (d, n, dau) => day(n, (i) => ({ ma: `${dau}-${100 + i}`, ...THAP }));
  const ds = [[a, nha(a, 80, "ZKA"), false], [a, day(10, (i) => ({ ma: `ZKS-${100 + i}`, ...SHOP })), true], [b, nha(b, 40, "ZKB"), false], [b, day(12, (i) => ({ ma: `ZKH-${100 + i}`, ...HO })), true]];
  for (const [d, x, cao] of ds) await themCan(d, cao, x.map((y) => y.ma));
  await thu(a, T[0], [...ds[0][1], ...ds[1][1], { ma: "ZKX-1", ...THAP }]);
  await thu(b, T[0], [...ds[2][1], ...ds[3][1]]);
  truocVong(S16, ["--ghi", "--du-kien-moi", "142"]);
}
const CAM = [/ZK[ASBHX]-\d/, /__lan__/, new RegExp(TEN_NGUON, "i"), /bld_/];
const loSoat = (r) => CAM.filter((re) => re.test(r.tho) || re.test(r.loi)).map(String);
const phanSo = (r) => ({ ...r.json, ghi: null, run_id: null, rut_mo_ho: null, chan: null });

test("DA84-AC-6 chạy thử và --ghi cùng bộ số theo dự án; chạy thử không để lại dòng nào; không khai hay khai lệch thì không ghi, thoát 3; không in mã căn, tên lần thu, tên nguồn", async () => {
  await motTramBaMuoi();
  const b = await bam();
  const thuKhong = ok(S16, []);
  assert.equal(await bam(), b, "chạy thử để lại dòng");
  assert.deepEqual(thuKhong.json.giu_cho, { tong: { o: 130, khai: 130, rut: 130 },
    du_an: [{ ten: "khu-mot", o: 90, khai: 90, rut: 90 }, { ten: "khu-hai", o: 40, khai: 40, rut: 40 }],
    kieu: [{ ten: "LOW_RISE · GARDEN", o: 120, khai: 120, rut: 120 }, { ten: "HIGH_RISE · SHOP", o: 10, khai: 10, rut: 10 }] });
  assert.match(thuKhong.ra, /để trống 130 ô · nguồn có khai số 130 · rút 130 phát biểu/);
  assert.match(thuKhong.ra, /dự án khu-mot \| 90 \| 90 \| 90/);
  for (const [args, chu] of [[["--ghi"], /quá mức 100/], [["--ghi", "--du-kien-mat", "124"], /khai 124/], [["--ghi", "--du-kien-mat", "136"], /khai 136/]]) {
    const r = chay(S16, args);
    assert.deepEqual([r.ma, chu.test(r.loi), await bam()], [3, true, b], `${args.join(" ")}: ${r.loi}`);
    assert.deepEqual(loSoat(r), []);
  }
  const that = ok(S16, ["--ghi", "--du-kien-mat", "125"]);
  assert.deepEqual(phanSo(that), phanSo(thuKhong), "hai chế độ khác bộ số");
  const giuCho = (r) => r.ra.slice(r.ra.indexOf("PHÒNG NGỦ GIỮ CHỖ"), r.ra.indexOf("rut_mo_ho"));
  assert.equal(giuCho(that), giuCho(thuKhong));
  assert.deepEqual((await q(`SELECT count(*)::int AS n FROM field_assertions WHERE retract_reason = $1`, [`so-giu-cho:${that.json.run_id}`]))[0].n, 130);
  assert.equal((await q("SELECT count(*)::int AS n FROM field_assertions WHERE field = 'bedrooms' AND retracted_at IS NULL"))[0].n, 12, "căn hộ");
  assert.deepEqual([loSoat(thuKhong), loSoat(that)], [[], []]);
  const lai = ok(S16, ["--ghi"]).json;
  assert.deepEqual([lai.giu_cho.tong, lai.o_ghi.mat, lai.dong_moi.tong], [{ o: 130, khai: 130, rut: 0 }, 0, 0], "lượt hai");
});
test("DA84-AC-6 chiều đỏ: bản sao in mã căn, tên lần thu, tên nguồn hay khoá toà thì phép soát đầu ra nêu đúng thứ ấy", async () => {
  await motTramBaMuoi();
  // Tên lần thu cấy là <nguồn>__S16__lan__<ngày>: cắt phần nguồn để đo riêng mẫu tên lần thu.
  for (const [i, lo] of ["g.ma", 'g.dong.snapshot_id.replace(/^[^_]+/, "")', "g.du_an", "can.building_key"].entries()) {
    voiBanSao(S16, { lenh: [['kieu: g.dong.house_style || "trống"', `kieu: ${lo}`]] }, (tep) => assert.deepEqual(loSoat(ok(tep, [])), [String(CAM[i])], lo));
  }
});
