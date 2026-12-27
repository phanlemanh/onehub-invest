// thuoc-tinh-can-tung-ma.itest.mjs — hồ sơ thuoc-tinh-can-theo-tung-ma (DA80): ca «DA80-AC-3 … 7» của lệnh S16 và lệnh bù trên cụm PostGIS dùng một lần.
// Chạy: bash _acceptance/thuoc-tinh-can-theo-tung-ma/probes/db.sh DA80-AC-<n>. DB phải tên oneinvest_suite_* (db/db-thu.sh --chay-trong).
// Mọi ca gọi lệnh thật bằng tiến trình con; chiều đỏ chạy bản sao lệnh có một chỗ phá trên cùng dữ liệu. Mã căn, tên lần thu là chữ bịa.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const GOC = join(import.meta.dirname, "../..");
const LENH = join(GOC, "pipeline/scripts/thuoc-tinh-can-nguon-kho.mjs");
const LENH16 = join(GOC, "pipeline/scripts/thuoc-tinh-can-s16.mjs");
const URL_DB = process.env.DATABASE_URL ?? "";
const L = ["2026-10-24T03:00:00Z", "2026-11-01T03:00:00Z", "2026-11-07T03:00:00Z"];
const SNAP = (nguon, lan) => `zz-${nguon.toLowerCase()}-lan-${lan}`;
let c;
const q = async (s, p) => (await c.query(s, p)).rows;
before(async () => {
  assert.match(URL_DB.split("?")[0].split("/").pop(), /^oneinvest_suite_/, "chỉ chạy trên DB thử của riêng lượt (db/db-thu.sh … --chay-trong)");
  c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
});
/** Phát biểu cấm xoá nên ca trước được rút, còn bảng nạp và liên kết thì xoá: cụm dùng một lần. */
async function don() {
  await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'don-ca-truoc' WHERE retracted_at IS NULL`);
  for (const b of ["stg_s08_inventory", "stg_s10_stock", "stg_s16_can_chi_tiet", "stg_s16_can", "s08_project_links", "s10_project_links", "project_links"]) await c.query(`DELETE FROM ${b}`);
}
after(async () => { try { if (c) await don(); } finally { await c?.end(); } });
beforeEach(async () => {
  await don();
  for (const n of ["S16", "S10", "S08"]) for (const [i, luc] of L.entries()) {
    await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', $2, $3, '{}') ON CONFLICT DO NOTHING`, [SNAP(n, i + 1), n, luc]);
  }
});

/** Chạy lệnh ở môi trường tối thiểu: không khoá cloud nào tới được nó. */
function chay(args = [], tep = LENH) {
  const r = spawnSync(process.execPath, [tep, ...args, "--json"], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: "/khong-co", DATABASE_URL: URL_DB }, maxBuffer: 1 << 26 });
  const dong = r.stdout.trim().split("\n");
  return { ma: r.status, ra: r.stdout, loi: r.stderr, json: [0, 3].includes(r.status) && dong.at(-1).startsWith("{") ? JSON.parse(dong.at(-1)) : null };
}
const ok = (args, tep) => { const r = chay(args, tep); assert.equal(r.ma, 0, `DA80 lệnh lỗi: ${r.ra}${r.loi}`); return r; };
/** Chạy `ham` với bản sao lệnh, lõi có chỗ phá; chỗ phá không còn trong mã thì đỏ. `doi`: { goc: tệp lệnh, lenh: [[từ, sang]], chuan: …, muc: … }. */
async function voiBanPha(doi, ham) {
  const dau = `.da80-pha-${process.pid}`;
  const LOI = { chuan: "thuoc-tinh-can-chuan.mjs", muc: "muc-ghi-thuoc-tinh.mjs" };
  const tam = [];
  const pha = (src, ds) => { for (const [tu, sang] of ds) { assert.equal(src.split(tu).length, 2, `DA80 chỗ phá không còn đúng một chỗ trong mã: ${tu}`); src = src.replace(tu, () => sang); } return src; };
  const viet = (tep, chu) => { tam.push(tep); writeFileSync(tep, chu); };
  try {
    let lenh = pha(readFileSync(doi.goc ?? LENH, "utf8"), doi.lenh ?? []);
    for (const [k, ten] of Object.entries(LOI)) {
      if (!doi[k]) continue;
      viet(join(GOC, "pipeline/lib", `${dau}-${k}.mjs`), pha(readFileSync(join(GOC, "pipeline/lib", ten), "utf8"), doi[k]));
      lenh = pha(lenh, [[`../lib/${ten}"`, `../lib/${dau}-${k}.mjs"`]]);
    }
    viet(join(GOC, "pipeline/scripts", `${dau}.mjs`), lenh);
    return await ham(join(GOC, "pipeline/scripts", `${dau}.mjs`));
  } finally { for (const t of tam) rmSync(t, { force: true }); }
}

let soDuAn = 0, soDong = 0;
const day = (n, ham) => Array.from({ length: n }, (_, i) => ham(i));
const cot = (ds, k) => ds.map((x) => x[k] ?? null);
/** Một dự án S16 đã nối S08 (hai mã dự án nguồn) và S10; `ma`: mã có căn; `nen`: { mã: { cao, dat, loai } } là căn S16 có số để so. */
async function dung({ ma = [], nen = {} }) {
  const n = ++soDuAn;
  const du = `zz-khu-${n}`;
  const nut = (await q(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, dd_field, meta) VALUES ('project', $1, $1, '{}', '{}', 'SubdivisionName', '{}') RETURNING id`, [du]))[0].id;
  const bld = `bld_${String(800000 + n).padStart(26, "0")}`;
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [bld, nut]);
  await c.query(`INSERT INTO project_links (source, source_project_id, asset_node_id, status) VALUES ('S16', $1, $2, 'noi'), ('S10', $3, $2, 'noi')`, [du, nut, `t${n}`]);
  await c.query(`INSERT INTO s08_project_links (project_id, asset_node_id, status) VALUES ($1, $3, 'noi'), ($2, $3, 'noi')`, [`e${n}`, `f${n}`, nut]);
  const het = [...Object.keys(nen), ...ma];
  const unit = Object.fromEntries(het.map((m, i) => [m, `unt_D80${String(n).padStart(3, "0")}${String(i + 1).padStart(20, "0")}`]));
  const khoa = het.map((m) => unit[m]);
  await c.query(`INSERT INTO stg_s16_can (snapshot_id, du_an, khu_nhan, toa_ten, ma_can, pha) SELECT $1, $2, 'K', 'T', m, 1 FROM unnest($3::text[]) m`, [SNAP("S16", 1), du, het]);
  await c.query(`INSERT INTO units (unit_key, building_key, sub_id, catalog_tier) SELECT u, $1, u, 'xac_minh' FROM unnest($2::text[]) u`, [bld, khoa]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) SELECT u, 'ma_nguon', $1 || '/' || m, 'S16' FROM unnest($2::text[], $3::text[]) x(u, m)`, [du, khoa, het]);
  const s16 = Object.entries(nen).map(([m, x]) => ({ m, h: x.cao ? "HIGH_RISE" : "LOW_RISE", l: x.loai ?? "UNDEF", d: x.dat ?? 0 }));
  await c.query(`INSERT INTO stg_s16_can_chi_tiet (snapshot_id, du_an, toa, ma_can, dong, height_type, property_type, bedroom, bathroom, direction, balcony_direction, area_using, area_building)
    SELECT $1, $2, 'T', m, 0, h, l, 0, 0, '', '', 0, d FROM unnest($3::text[], $4::text[], $5::text[], $6::numeric[]) x(m, h, l, d)`, [SNAP("S16", 1), du, cot(s16, "m"), cot(s16, "h"), cot(s16, "l"), cot(s16, "d")]);
  const u = (m) => { assert.ok(unit[m], m); return unit[m]; };
  return {
    n, du, u,
    /** Lần thu S16 thứ `lan`, hay tên lần thu; dòng { ma, tt, dat, huong, thap, loai, toa }. Không nêu gì thì ô ấy trống. */
    s16: (lan, ds) => c.query(`INSERT INTO stg_s16_can_chi_tiet (snapshot_id, du_an, toa, ma_can, dong, height_type, property_type, bedroom, bathroom, direction, balcony_direction, area_using, area_building)
      SELECT $1, $2, t, m, i, h, l, 0, 0, coalesce(g, ''), coalesce(g, ''), coalesce(a, 0), coalesce(d, 0) FROM unnest($3::int[], $4::text[], $5::text[], $6::text[], $7::text[], $8::text[], $9::numeric[], $10::numeric[]) x(i, t, m, h, l, g, a, d)`,
    [typeof lan === "string" ? lan : SNAP("S16", lan), du, ds.map(() => ++soDong), ds.map((x) => x.toa ?? "T"), cot(ds, "ma"), ds.map((x) => (x.thap ? "LOW_RISE" : "HIGH_RISE")), ds.map((x) => x.loai ?? "UNDEF"),
      cot(ds, "huong"), cot(ds, "tt"), cot(ds, "dat")]),
    /** Lần thu S08 thứ `lan`; dòng { ma, dat, huong, cao, duAn }. */
    s08: async (lan, ds) => {
      const id = ds.map(() => `d80-${++soDong}`);
      await c.query(`INSERT INTO stg_s08_inventory (source_id, snapshot_id, project_id, project_type, state, product_code, land_area, base_direction_name, payload, fetched_at)
        SELECT i, $1, p, t, 'notSold', m, d, h, '{}', $2 FROM unnest($3::text[], $4::text[], $5::text[], $6::text[], $7::numeric[], $8::text[]) x(i, p, t, m, d, h)`,
      [SNAP("S08", lan), L[lan - 1], id, ds.map((x) => x.duAn ?? `e${n}`), ds.map((x) => (x.cao ? "high_rise" : "low_rise")), cot(ds, "ma"), cot(ds, "dat"), cot(ds, "huong")]);
    },
    /** Lần thu S10 thứ `lan`; dòng { ma, khoi, dat, loai }. */
    s10: async (lan, ds) => {
      const id = ds.map(() => `d80-${++soDong}`);
      await c.query(`INSERT INTO stg_s10_stock (stock_id, source_id, project_id, block_type, unit_number, property_sub_type_raw, lot_size_m2, snapshot_id, captured_at, raw_row)
        SELECT i, i, $1, k, m, l, d, $2, $3, '-' FROM unnest($4::text[], $5::int[], $6::text[], $7::text[], $8::numeric[]) x(i, k, m, l, d)`,
      [`t${n}`, SNAP("S10", lan), L[lan - 1], id, ds.map((x) => x.khoi ?? 177), cot(ds, "ma"), cot(ds, "loai"), cot(ds, "dat")]);
    },
  };
}
const NEN = (x = { dat: 100 }) => Object.fromEntries(day(30, (i) => [`ZN-${100 + i}`, x]));
const nenKho = (x = {}) => Object.keys(NEN()).map((ma) => ({ ma, dat: 100, ...x }));
const song = (u, field = "lot_size_area") => q(`SELECT id::text AS id, value, rule_id, observed_at FROM field_assertions WHERE subject_key = $1 AND field = $2 AND retracted_at IS NULL ORDER BY value`, [u, field]);
const gia = async (u, field) => (await song(u, field)).map((x) => x.value).join(",") || null;
const rut = async (u) => (await q(`SELECT DISTINCT retract_reason AS l FROM field_assertions WHERE subject_key = $1 AND retracted_at IS NOT NULL AND retract_reason <> 'don-ca-truoc' ORDER BY 1`, [u])).map((x) => x.l);
/** Băm mọi phát biểu, kể cả dòng đã rút. */
const bam = async () => (await q(`SELECT count(*)::int || '|' || md5(coalesce(string_agg(id || '|' || value || '|' || coalesce(retracted_at::text, '-'), ',' ORDER BY id), '')) AS b FROM field_assertions`))[0].b;
const soSong = async () => (await q(`SELECT count(*)::int AS n FROM field_assertions WHERE retracted_at IS NULL`))[0].n;

// ---- AC-3: lệnh S16 theo từng mã ----
const KHONG_GIO = "zz-s16-khong-gio";
const ok16 = (args = [], tep = LENH16) => ok(args, tep);
/** Lần 1 ghi trước, rồi lần 2, lần 3 và một lần không giờ, mỗi lần thiếu một phần mã. Trả lượt ghi thứ hai và id dòng của căn chỉ ở lần 1. */
async function bonLanThu(tep) {
  const d = await dung({ ma: ["ZA-1", "ZB-1", "ZC-1", "ZD-1", "ZE-1", "ZF-1", "ZG-1", "ZH-1", "ZI-1"] });
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', 'S16', NULL, '{}') ON CONFLICT DO NOTHING`, [KHONG_GIO]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S16')`, [d.u("ZF-1"), `${d.du}/ZF-2`]);
  const hai = (ma) => [{ ma, tt: 50, toa: "T1" }, { ma, tt: 51, toa: "T2" }];
  await d.s16(1, [{ ma: "ZA-1", tt: 60 }, { ma: "ZB-1", tt: 60 }, { ma: "ZC-1", tt: 60 }, { ma: "ZE-1", tt: 60, huong: "E" }, { ma: "ZF-1", tt: 70 }, ...hai("ZG-1"), { ma: "ZH-1", tt: 60 }]);
  const dau = ok16(["--ghi"]).json;
  assert.equal(dau.dong_moi.tong, 7, "tiền đề: lượt đầu ghi bảy dòng");
  const id = (await song(d.u("ZA-1"), "living_area"))[0].id;
  await d.s16(2, [{ ma: "zb-1", tt: 62 }, { ma: "ZF-2", tt: 75 }, { ma: "ZI-1", tt: 63 }]);
  await d.s16(3, [{ ma: "ZB-1", tt: 65 }, { ma: "ZC-1", tt: 61 }, { ma: "ZE-1", tt: 60 }, { ma: "ZG-1", tt: 52 }, ...hai("ZH-1")]);
  await d.s16(KHONG_GIO, [{ ma: "ZD-1", tt: 99 }, { ma: "ZA-1", tt: 98 }]);
  return { d, id, r: ok16(["--ghi"], tep) };
}
async function kiemBonLan({ d, id, r }) {
  assert.deepEqual((await song(d.u("ZA-1"), "living_area")).map((x) => [x.id, x.value]), [[id, "60"]], "DA80-AC-3 rút căn không có lần thu mới hơn");
  const thay = {};
  for (const m of ["ZA-1", "ZB-1", "ZC-1", "ZD-1", "ZE-1", "ZF-1", "ZG-1", "ZH-1", "ZI-1"]) thay[m] = (await song(d.u(m), "living_area")).map((x) => `${x.value}@${L.indexOf(x.observed_at.toISOString().replace(".000", "")) + 1}`).join() || null;
  assert.deepEqual(thay, { "ZA-1": "60@1", "ZB-1": "65@3", "ZC-1": "61@3", "ZD-1": null, "ZE-1": "60@3", "ZF-1": "75@2", "ZG-1": "52@3", "ZH-1": null, "ZI-1": "63@2" }, "DA80-AC-3 giá trị, giờ thu theo lần mới nhất của từng mã");
  assert.equal(await gia(d.u("ZE-1"), "direction_faces"), null, "DA80-AC-3 ô nguồn bỏ trống mà số cũ còn sống");
  assert.deepEqual([await rut(d.u("ZE-1")), await rut(d.u("ZH-1")), await rut(d.u("ZB-1")), await rut(d.u("ZA-1"))], [["nguon-bo-trong", "thay-boi-lan-thu-sau"], ["chuyen-mo-ho-toa"], ["thay-boi-lan-thu-sau"], []]);
  assert.deepEqual([r.json.ma, r.json.o_ghi], [{ moi_nhat: 5, tong: 10, khong_gio: 1, hai_ma: 1 }, { moi: 2, doi: 3, mat: 2, xac_nhan_lai: 1 }], "DA80-AC-3 số đếm của lượt");
}
test("DA80-AC-3 mỗi căn theo lần thu mới nhất có mã của nó; căn không có lần thu mới hơn giữ nguyên dòng; chạy lần hai không đổi gì", async () => {
  const x = await bonLanThu();
  await kiemBonLan(x);
  const b = await bam();
  const lai = ok16(["--ghi"]).json;
  assert.deepEqual([lai.dong_moi.tong, lai.rut, lai.o_ghi, await bam()], [0, 0, { moi: 0, doi: 0, mat: 0, xac_nhan_lai: 0 }, b], "DA80-AC-3 lượt hai còn đổi");
  for (const cam of [/Z[A-I]-\d/, /zz-/, /lan-\d/, /khong-gio/]) assert.doesNotMatch(x.r.ra.replace(/"unit_key":"[^"]+"/g, ""), cam, `đầu ra lộ ${cam}`);
  const khong = chay(["--ghi", "--snapshot", KHONG_GIO], LENH16);
  assert.deepEqual([khong.ma, await bam()], [2, b], `DA80-AC-3 --snapshot không giờ kèm --ghi: ${khong.loi}`);
  assert.match(khong.loi, /không có giờ thu/);
  assert.equal(ok16(["--snapshot", SNAP("S16", 1)]).json.ma.tong, 7, "DA80-AC-3 --snapshot phải chỉ thấy mã của lần thu ấy");
  assert.equal(await bam(), b, "DA80-AC-3 chạy thử để lại dòng");
});
test("DA80-AC-3 chiều đỏ: rút theo một mốc chung thì căn chỉ ở lần 1 bị rút", async () => {
  await voiBanPha({ goc: LENH16, lenh: [["fa.observed_at < g.luc", "fa.observed_at < (SELECT max(m) FROM unnest($2::timestamptz[]) m)"]] },
    async (tep) => { const x = await bonLanThu(tep); await assert.rejects(kiemBonLan(x), /rút căn không có lần thu mới hơn/); });
});

// ---- AC-4 ----
/** Ba dự án: A có shophouse mang mặt bằng từ trước, shophouse chưa có loại nhà, nhà riêng ở toà đang trong bản chiếu; B có đúng một ô giữ; C không có. */
async function baDuAn(tep) {
  const cuMa = ["ZP-1", "ZP-2"], moiMa = ["ZQ-1", "ZQ-2", "ZQ-3"], nha = ["ZN-1", "ZN-2", "ZN-3", "ZN-4"];
  const A = await dung({ ma: [...cuMa, ...moiMa, ...nha, "ZU-1"] }), B = await dung({ ma: ["ZQ-9"] }), C = await dung({ ma: ["ZC-9"] });
  const toa = (await q(`SELECT building_key FROM units WHERE unit_key = $1`, [A.u("ZN-1")]))[0].building_key;
  assert.equal((await q(`SELECT 1 FROM registry_buildings WHERE building_key = $1`, [toa])).length, 1, "tiền đề: toà của nhà riêng đang ở bản chiếu");
  const shop = (ma) => ({ ma, tt: 200, thap: true, loai: "SHOP_HOUSE" });
  await A.s16(1, cuMa.map(shop));
  const id = {};
  for (const m of cuMa) id[m] = (await q(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, evidence, observed_at, changed_by, run_id)
    VALUES ('Unit', $1, 'property_type', 'commercial', 'fact', 'source_field', 'thuoc-tinh-can-s16@1', '{"nguon":"S16"}', $2, 'thuoc-tinh-can-s16', 'ttc-cu') RETURNING id::text AS id`, [A.u(m), L[0]]))[0].id;
  await A.s16(2, [...[...cuMa, ...moiMa].map(shop), ...nha.map((ma) => ({ ma, tt: 150, thap: true, loai: "ROW_HOUSE" })), { ma: "ZU-1", tt: 90, thap: true }]);
  await B.s16(2, [shop("ZQ-9")]);
  await C.s16(2, [{ ma: "ZC-9", tt: 70, loai: "APARTMENT" }]);
  const thu = ok16([], tep), that = ok16(["--ghi"], tep);
  return { A, B, C, id, thu, that };
}
async function kiemGiu({ A, B, C, id, thu, that }) {
  const ten = (d) => d.du.replace("zz-", "");
  const mong = [[ten(A), "khu-thap-tang", 4, 0], [ten(A), "shophouse", 3, 2], [ten(B), "shophouse", 1, 0]];
  for (const [luot, r] of [["chạy thử", thu], ["--ghi", that]]) {
    assert.deepEqual(r.json.de_trong.du_an.map((x) => [x.du_an, x.ly_do, x.trong, x.dang_co]).sort(), mong, `DA80-AC-4 «giữ trống», «giữ giá trị cũ» sai ở ${luot}`);
    const dong = r.ra.split("\n").filter((l) => l.startsWith("de_trong | dự án | "));
    assert.equal(dong.length, 3, `DA80-AC-4 dự án không có ô giữ mà vẫn in ở ${luot}`);
    assert.ok(dong.some((l) => l.includes(`| ${ten(A)} | 5 ô`) && l.endsWith("giữ trống 3 | giữ giá trị cũ 2")) && dong.some((l) => l.includes(`| ${ten(B)} | 1 ô`) && l.endsWith("giữ trống 1 | giữ giá trị cũ 0")), dong.join("; "));
    assert.ok(r.ra.includes("giu_trong 8 · giu_gia_tri_cu 2"), `DA80-AC-4 hai số cả lượt ở ${luot}`);
    assert.ok(!r.ra.includes(`dự án | ${ten(C)} |`));
  }
  for (const [m, x] of Object.entries(id)) assert.deepEqual((await song(A.u(m), "property_type")).map((y) => [y.id, y.value]), [[x, "commercial"]], "DA80-AC-4 mất giá trị loại nhà cũ");
  for (const m of ["ZQ-1", "ZN-1", "ZU-1"]) assert.equal(await gia(A.u(m), "property_type"), null);
}
test("DA80-AC-4 «giữ trống» và «giữ giá trị cũ» là hai số riêng theo dự án, lý do; giá trị cũ còn nguyên dòng; chạy thử và --ghi cùng số", async () => {
  const x = await baDuAn();
  await kiemGiu(x);
  assert.deepEqual(x.that.json.o_ghi, x.thu.json.o_ghi);
});
test("DA80-AC-4 chiều đỏ: gộp hai số thì phép đo đỏ", async () => {
  await voiBanPha({ goc: LENH16, lenh: [["x.dang_co++; else x.trong++;", "x.dang_co++; x.trong++;"]] },
    async (tep) => { const x = await baDuAn(tep); await assert.rejects(kiemGiu(x), /«giữ trống», «giữ giá trị cũ» sai/); });
});

// ---- AC-5 ----
/** Hai lần thu S08: rời bảng hàng, sửa số, bỏ trống, đổi cách viết mã kèm sửa số, chuyển mã dự án nguồn kèm sửa số. Trả kết quả sau lượt hai. */
async function haiLanThu(tep) {
  const MA = ["ZR-1", "ZS-1", "ZT-1", "ZD.1", "ZC-1"];
  const d = await dung({ nen: NEN(), ma: MA });
  await d.s08(1, [...nenKho(), ...MA.map((ma) => ({ ma, dat: 90 }))]);
  assert.equal(ok(["--ghi"], tep).json.da_ghi.them, 5, "tiền đề: lượt đầu ghi năm ô");
  const id = (await song(d.u("ZR-1")))[0].id;
  await d.s08(2, [...nenKho(), { ma: "ZS-1", dat: 91 }, { ma: "ZT-1", dat: 0 }, { ma: "ZD-1", dat: 92 }, { ma: "ZC-1", dat: 93, duAn: `f${d.n}` }]);
  return { d, id, r: ok(["--ghi"], tep) };
}
async function kiemHaiLan({ d, id, r }) {
  assert.deepEqual((await song(d.u("ZR-1"))).map((x) => [x.id, x.value]), [[id, "90"]], "DA80-AC-5 căn rời bảng hàng mất số");
  assert.deepEqual([await gia(d.u("ZS-1")), await gia(d.u("ZD.1")), await gia(d.u("ZC-1"))], ["91", "92", "93"], "DA80-AC-5 nguồn sửa số mà không ra số mới");
  assert.equal(await gia(d.u("ZT-1")), null, "DA80-AC-5 nguồn bỏ trống mà số cũ còn sống");
  assert.deepEqual([await rut(d.u("ZS-1")), await rut(d.u("ZD.1")), await rut(d.u("ZC-1")), await rut(d.u("ZT-1"))], [["gia-tri-nguon-doi"], ["gia-tri-nguon-doi"], ["gia-tri-nguon-doi"], ["nguon-bo-trong"]]);
  assert.deepEqual(r.json.rut_vi, { "gia-tri-nguon-doi": 3, "nguon-bo-trong": 1 });
}
test("DA80-AC-5 căn rời giữ nguyên dòng; sửa số, bỏ trống, đổi cách viết, đổi mã dự án nguồn đúng lý do; giờ theo lần thu mới; lượt hai không đổi gì", async () => {
  const x = await haiLanThu();
  await kiemHaiLan(x);
  assert.equal((await song(x.d.u("ZS-1")))[0].observed_at.toISOString(), new Date(L[1]).toISOString());
  assert.equal((await song(x.d.u("ZR-1")))[0].observed_at.toISOString(), new Date(L[0]).toISOString());
  assert.deepEqual(x.r.json.giu_da_roi, [{ nguon: "S08", ngay: "2026-10-24", can: 1, o: 1 }]);
  assert.match(x.r.ra, /S08 \| 2026-10-24 \| 1 \| 1/);
  const b = await bam();
  const lai = ok(["--ghi"]).json;
  assert.deepEqual([lai.da_ghi, lai.o_ghi, await bam()], [{ them: 0, rut: 0 }, { moi: 0, doi: 0, mat: 0, xac_nhan_lai: 0 }, b], "DA80-AC-5 lượt hai còn đổi");
  for (const cam of [/Z[NRSTDC]-\d|ZD\./, /unt_|bld_/, /zz-/, /lan-\d/]) assert.doesNotMatch(x.r.ra, cam, `đầu ra lộ ${cam}`);
});
test("DA80-AC-5 S10 hai loại khối thu ở hai lần: khối vắng ở lần sau không bị đếm là rời, số còn; cùng khối mà vắng mới là rời", async () => {
  const d = await dung({ nen: NEN(), ma: ["ZK-1", "ZK-2", "ZH-1"] });
  const loai = "Liền kề"; // S10 không khai cao hay thấp tầng: thiếu nhãn này thì diện tích đất bị bỏ (cao-thap-khong-ro)
  await d.s10(1, [...nenKho({ khoi: 177, loai }), { ma: "ZK-1", dat: 90, loai }, { ma: "ZK-2", dat: 80, loai }]);
  await d.s10(2, [{ ma: "ZH-1", khoi: 178, dat: 70, loai }]);
  const r = ok(["--ghi"]).json;
  assert.deepEqual([r.giu_da_roi, await gia(d.u("ZK-1")), await gia(d.u("ZK-2"))], [[], "90", "80"]);
  await d.s10(3, [...nenKho({ khoi: 177, loai }), { ma: "ZK-1", dat: 90, loai }]);
  const s = ok(["--ghi"]).json;
  assert.deepEqual([s.giu_da_roi, s.da_ghi, await gia(d.u("ZK-2"))], [[{ nguon: "S10", ngay: "2026-10-24", can: 1, o: 1 }], { them: 0, rut: 0 }, "80"]);
});
test("DA80-AC-5 dòng rút ngoài bảng in đúng nguyên nhân: mã trùng khác số, chữ lạ, mã mơ hồ, mất liên kết, đổi cao thấp", async () => {
  const MA = ["ZA-1", "ZB-1", "ZC-1", "ZE-1", "ZF-1"];
  const d = await dung({ nen: NEN(), ma: MA });
  await c.query(`UPDATE stg_s16_can_chi_tiet SET direction = 'E' WHERE du_an = $1`, [d.du]);
  const nenHuong = nenKho({ huong: "Đông" });
  await d.s08(1, [...nenHuong, ...MA.map((ma) => ({ ma, dat: ma === "ZB-1" ? null : 90, huong: ma === "ZB-1" ? "Đông" : null, duAn: ma === "ZE-1" ? `f${d.n}` : undefined }))]);
  assert.equal(ok(["--ghi"]).json.da_ghi.them, 5, "tiền đề: năm ô");
  await d.s08(2, [...nenHuong, { ma: "ZA-1", dat: 90 }, { ma: "ZA.1", dat: 95 }, { ma: "ZB-1", huong: "Đông gì đó" }, { ma: "ZC-1", dat: 90 }, { ma: "ZF-1", cao: true }]);
  for (const toa of ["T1", "T2"]) {
    await c.query(`INSERT INTO stg_s16_can_chi_tiet (snapshot_id, du_an, toa, ma_can, dong, height_type, property_type, bedroom, bathroom, direction, balcony_direction, area_using, area_building)
      VALUES ($1, $2, $3, 'ZC-1', 0, 'LOW_RISE', 'UNDEF', 0, 0, '', '', 0, 0)`, [SNAP("S16", 2), d.du, toa]);
  }
  await c.query(`DELETE FROM s08_project_links WHERE project_id = $1`, [`f${d.n}`]);
  const r = ok(["--ghi"]);
  assert.deepEqual(r.json.rut_vi, Object.fromEntries(["cao-thap-doi", "chu-la", "mat-lien-ket", "mo-ho", "trung-khac-so"].map((l) => [`khong-con-can-cu (${l})`, 1])));
  for (const l of ["trung-khac-so", "chu-la", "mo-ho", "mat-lien-ket", "cao-thap-doi"]) assert.ok(r.ra.includes(`rút vì khong-con-can-cu (${l}): 1`), `đầu ra thiếu nguyên nhân ${l}`);
  assert.equal(await soSong(), 0);
});
test("DA80-AC-5 chiều đỏ: đọc theo dự án thì căn rời mất số", async () => {
  await voiBanPha({ chuan: [["return k && cuaMa.get(k) === lan(r); }", "return k && moiNhat.get(vung(r)) === lan(r); }"], ["n.get(k).roi =", "(n.get(k) ?? {}).roi ="]] },
    async (tep) => { const x = await haiLanThu(tep); await assert.rejects(kiemHaiLan(x), /căn rời bảng hàng mất số/); });
});
test("DA80-AC-5 chiều đỏ: gộp chéo hai lần thu thì số vừa sửa thành mã trùng", async () => {
  await voiBanPha({ chuan: [["return k && cuaMa.get(k) === lan(r); }", "return Boolean(k); }"]] },
    async (tep) => { const x = await haiLanThu(tep); await assert.rejects(kiemHaiLan(x), /nguồn sửa số mà không ra số mới/); });
});
test("DA80-AC-5 chiều đỏ: chọn lần thu theo mã thô thì mã đổi cách viết không ra số mới", async () => {
  await voiBanPha({ chuan: [["const l = chonLanThu(nguon, rows, cotMa, { khoa });", "const l = chonLanThu(nguon, rows, cotMa, { khoa: (x) => String(x ?? \"\") });"], ["n.get(k).roi =", "(n.get(k) ?? {}).roi ="]] },
    async (tep) => { const x = await haiLanThu(tep); await assert.rejects(kiemHaiLan(x), /nguồn sửa số mà không ra số mới/); });
});

// ---- AC-6, phần lệnh bù ----
/** Dự án có `n` căn trống đất, S08 có số; lượt ghi sẽ thêm đúng n ô. */
async function oMoi(n) {
  const MA = day(n, (i) => `ZM-${1000 + i}`);
  const d = await dung({ nen: NEN(), ma: MA });
  await d.s08(1, [...nenKho(), ...MA.map((ma) => ({ ma, dat: 90 }))]);
  return { d, MA };
}
async function chan(args, chu, tep) {
  const b = await bam();
  const r = chay(["--ghi", ...args], tep);
  assert.equal(r.ma, 3, `DA80-AC-6 vượt mức mà không thoát 3 (thoát ${r.ma}): ${args.join(" ")}`);
  assert.equal(await bam(), b, "DA80-AC-6 thoát 3 mà phát biểu đổi");
  for (const x of chu) assert.match(r.loi, x);
  assert.match(r.ra, /Ô CỦA LƯỢT GHI: mới \d+ · đổi \d+ · mất \d+/);
  return r;
}
test("DA80-AC-6 lệnh bù không khai: 101 ô mới thì thoát 3, 100 ô thì ghi", async () => {
  const { d } = await oMoi(101);
  await chan([], [/ô mới: 101/, /100/, /--du-kien-moi/]);
  assert.match(ok([]).ra, /sẽ bị chặn: ô mới: 101/, "lượt đối chiếu báo trước");
  await c.query(`DELETE FROM stg_s08_inventory WHERE product_code = 'ZM-1000'`);
  const r = ok(["--ghi"]).json;
  assert.deepEqual([r.da_ghi.them, r.o_ghi.moi, await soSong()], [100, 100, 100]);
  assert.equal(await gia(d.u("ZM-1000")), null);
});
test("DA80-AC-6 lệnh bù có khai: 100 thì 95, 105 ghi, 94, 106 dừng; 1.000 thì 990, 1.010 ghi, 989, 1.011 dừng", async () => {
  for (const [khai, ds] of [[100, [94, 95, 105, 106]], [1000, [989, 990, 1010, 1011]]]) {
    for (const [i, n] of ds.entries()) {
      await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'don-ca-truoc' WHERE retracted_at IS NULL`);
      await c.query(`DELETE FROM stg_s08_inventory`);
      await oMoi(n);
      if (i === 0 || i === 3) await chan(["--du-kien-moi", String(khai)], [new RegExp(`ô mới: ${n}, khai ${khai}`)]);
      else { assert.equal(ok(["--ghi", "--du-kien-moi", String(khai)]).json.da_ghi.them, n); assert.equal(await soSong(), n, "số dòng trong DB khác số đã in"); }
    }
  }
});
/** Lượt đầu ghi `doi + mat` ô, lần thu hai sửa `doi` ô và bỏ trống `mat` ô, thêm `moi` ô mới. */
async function lanHai({ doi, mat, moi = 0 }) {
  const cu = day(doi + mat, (i) => `ZM-${1000 + i}`), them = day(moi, (i) => `ZX-${1000 + i}`);
  const d = await dung({ nen: NEN(), ma: [...cu, ...them] });
  await d.s08(1, [...nenKho(), ...cu.map((ma) => ({ ma, dat: 90 }))]);
  ok(["--ghi", "--du-kien-moi", String(doi + mat)]);
  await d.s08(2, [...nenKho(), ...cu.map((ma, i) => ({ ma, dat: i < doi ? 91 : null })), ...them.map((ma) => ({ ma, dat: 80 }))]);
  return d;
}
test("DA80-AC-6 lệnh bù: ô đổi cộng ô mất 101 thì dừng, 100 thì ghi", async () => {
  await lanHai({ doi: 60, mat: 41 });
  await chan([], [/ô đổi 60 cộng ô mất 41 là 101/, /--du-kien-doi/, /--du-kien-mat/]);
  await c.query(`DELETE FROM stg_s08_inventory WHERE product_code = 'ZM-1100' AND snapshot_id = $1`, [SNAP("S08", 2)]);
  const r = ok(["--ghi"]).json;
  assert.deepEqual([r.o_ghi.doi, r.o_ghi.mat, await soSong()], [60, 40, 61], "ô không còn ở lần hai là căn rời, giữ số");
});
/** Khai đúng loại đang đo; ô mới của lượt đầu không tính. */
test("DA80-AC-6 lệnh bù khai ô đổi, ô mất: 100 thì 95, 105 ghi, 94, 106 dừng; 1.000 thì 990, 1.010 ghi, 989, 1.011 dừng", async () => {
  for (const [loai, co, ten] of [["doi", "--du-kien-doi", "ô đổi"], ["mat", "--du-kien-mat", "ô mất"]]) {
    for (const [khai, ds] of [[100, [94, 95, 105, 106]], [1000, [989, 990, 1010, 1011]]]) {
      for (const [i, n] of ds.entries()) {
        await don();
        await lanHai({ doi: loai === "doi" ? n : 0, mat: loai === "mat" ? n : 0 });
        if (i === 0 || i === 3) await chan([co, String(khai)], [new RegExp(`${ten}: ${n}, khai ${khai}`)]);
        else { const { o_ghi: g } = ok(["--ghi", co, String(khai)]).json; assert.deepEqual([g.moi, g.doi + g.mat, await soSong()], [0, n, loai === "doi" ? n : 0]); }
      }
    }
  }
});
test("DA80-AC-6 lệnh bù: khai ô mới không che 101 ô mất; khai 0 ô mất mà có 6 thì dừng", async () => {
  await lanHai({ doi: 0, mat: 101, moi: 200 });
  await chan(["--du-kien-moi", "200"], [/ô mất 101/]);
  const r = ok(["--ghi", "--du-kien-moi", "200", "--du-kien-mat", "101"]).json;
  assert.deepEqual([r.o_ghi.moi, r.o_ghi.mat, await soSong()], [200, 101, 200]);
});
test("DA80-AC-6 lệnh bù: khai 0 mà có 6 ô mất thì dừng, 5 ô thì ghi", async () => {
  await lanHai({ doi: 0, mat: 6 });
  await chan(["--du-kien-mat", "0"], [/ô mất: 6, khai 0/]);
  await c.query(`DELETE FROM stg_s08_inventory WHERE product_code = 'ZM-1005' AND snapshot_id = $1`, [SNAP("S08", 2)]);
  assert.equal(ok(["--ghi", "--du-kien-mat", "0"]).json.o_ghi.mat, 5);
});
test("DA80-AC-6 chiều đỏ: bỏ bước xét mức, hay chỉ so chiều thừa, thì phép đo đỏ", async () => {
  await oMoi(101);
  await voiBanPha({ muc: [["loi: xetMuc(so, duKien) };", "loi: [] };"]] }, async (tep) => assert.rejects(chan([], [], tep), /vượt mức mà không thoát 3/));
  await c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'don-ca-truoc' WHERE retracted_at IS NULL`);
  await c.query(`DELETE FROM stg_s08_inventory`);
  await oMoi(94);
  await voiBanPha({ muc: [["if (Math.abs(so[loai] - khai) > bien)", "if (so[loai] - khai > bien)"]] }, async (tep) => assert.rejects(chan(["--du-kien-moi", "100"], [], tep), /vượt mức mà không thoát 3/));
});
// ---- AC-6, phần lệnh S16 ----
const chan16 = (args, chu, tep = LENH16) => chan(args, chu, tep);
const donSong = () => c.query(`UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'don-ca-truoc' WHERE retracted_at IS NULL`);
const dongS16 = (n, tt = 60, tu = 0) => day(n, (i) => ({ ma: `ZM-${1000 + tu + i}`, tt }));
/** Dự án có `n` căn chưa có số nào, lần thu 1 cho mỗi căn đúng một ô. */
async function moi16(n) {
  const d = await dung({ ma: dongS16(n).map((x) => x.ma) });
  await d.s16(1, dongS16(n));
  return d;
}
const boDong = (ma, lan) => c.query(`DELETE FROM stg_s16_can_chi_tiet WHERE ma_can = $1 AND snapshot_id = $2`, [ma, SNAP("S16", lan)]);
test("DA80-AC-6 lệnh S16 không khai: 101 ô mới thì thoát 3, 100 ô thì ghi; 200 căn thu lại y nguyên thì ghi, đếm riêng «xác nhận lại»", async () => {
  await moi16(101);
  await chan16([], [/ô mới: 101/, /100/, /--du-kien-moi/]);
  assert.match(ok16([]).ra, /sẽ bị chặn: ô mới: 101/, "lượt chạy thử báo trước");
  await boDong("ZM-1000", 1);
  const r = ok16(["--ghi"]).json;
  assert.deepEqual([r.dong_moi.tong, r.o_ghi.moi, await soSong()], [100, 100, 100]);
  await don();
  const d = await moi16(200);
  ok16(["--ghi", "--du-kien-moi", "200"]);
  await d.s16(2, dongS16(200));
  const lai = ok16(["--ghi"]);
  assert.deepEqual([lai.json.o_ghi, lai.json.dong_moi.tong, await soSong()], [{ moi: 0, doi: 0, mat: 0, xac_nhan_lai: 200 }, 200, 200], "DA80-AC-6 thu lại y nguyên");
  assert.match(lai.ra, /xác nhận lại cùng số 200/);
});
test("DA80-AC-6 lệnh S16 có khai: 100 thì 95, 105 ghi, 94, 106 dừng; 1.000 thì 990, 1.010 ghi, 989, 1.011 dừng", async () => {
  for (const [khai, ds] of [[100, [94, 95, 105, 106]], [1000, [989, 990, 1010, 1011]]]) {
    for (const [i, n] of ds.entries()) {
      await don();
      await moi16(n);
      if (i === 0 || i === 3) await chan16(["--du-kien-moi", String(khai)], [new RegExp(`ô mới: ${n}, khai ${khai}`)]);
      else { assert.equal(ok16(["--ghi", "--du-kien-moi", String(khai)]).json.dong_moi.tong, n); assert.equal(await soSong(), n, "số dòng trong DB khác số đã in"); }
    }
  }
});
/** Lần 1 ghi đủ; lần 2 sửa `doi` ô, bỏ trống `trong` ô, đưa `moHo` mã sang hai toà, thêm `moi` ô mới. */
async function lanHai16({ doi = 0, trong = 0, moHo = 0, moi = 0 }) {
  const n = doi + trong + moHo;
  const d = await dung({ ma: [...dongS16(n), ...dongS16(moi, 60, 5000)].map((x) => x.ma) });
  await d.s16(1, dongS16(n));
  ok16(["--ghi", "--du-kien-moi", String(n)]);
  await d.s16(2, [...dongS16(doi, 61), ...dongS16(trong, null, doi), ...dongS16(moHo, 60, doi + trong).flatMap((x) => [{ ...x, toa: "T1" }, { ...x, toa: "T2" }]), ...dongS16(moi, 60, 5000)]);
  return d;
}
test("DA80-AC-6 lệnh S16: ô đổi cộng ô mất 101 thì dừng, 100 thì ghi; rút vì mơ hồ toà tính là ô mất", async () => {
  await lanHai16({ doi: 60, trong: 20, moHo: 21 });
  await chan16([], [/ô đổi 60 cộng ô mất 41 là 101/, /--du-kien-doi/, /--du-kien-mat/]);
  await boDong("ZM-1100", 2);
  const r = ok16(["--ghi"]).json;
  assert.deepEqual([r.o_ghi.doi, r.o_ghi.mat, r.rut_mo_ho.da_rut, await soSong()], [60, 40, 20, 61]);
});
/** Khai đúng loại đang đo; ô mới của lượt đầu không tính. */
test("DA80-AC-6 lệnh S16 khai ô đổi, ô mất: 100 thì 95, 105 ghi, 94, 106 dừng; 1.000 thì 990, 1.010 ghi, 989, 1.011 dừng", async () => {
  for (const [loai, co, ten] of [["doi", "--du-kien-doi", "ô đổi"], ["trong", "--du-kien-mat", "ô mất"]]) {
    for (const [khai, ds] of [[100, [94, 95, 105, 106]], [1000, [989, 990, 1010, 1011]]]) {
      for (const [i, n] of ds.entries()) {
        await don();
        await lanHai16({ doi: loai === "doi" ? n : 0, trong: loai === "trong" ? n : 0 });
        if (i === 0 || i === 3) await chan16([co, String(khai)], [new RegExp(`${ten}: ${n}, khai ${khai}`)]);
        else { const { o_ghi: g } = ok16(["--ghi", co, String(khai)]).json; assert.deepEqual([g.moi, g.doi + g.mat, await soSong()], [0, n, loai === "doi" ? n : 0]); }
      }
    }
  }
});
test("DA80-AC-6 lệnh S16: 101 ô thành trống bị chặn, khai ô mới không che; khai 0 mà có 6 ô mất thì dừng, 5 ô thì ghi", async () => {
  await lanHai16({ trong: 101, moi: 200 });
  await chan16(["--du-kien-moi", "200"], [/ô mất 101/]);
  const r = ok16(["--ghi", "--du-kien-moi", "200", "--du-kien-mat", "101"]).json;
  assert.deepEqual([r.o_ghi.moi, r.o_ghi.mat, await soSong()], [200, 101, 200]);
  await don();
  await lanHai16({ trong: 6 });
  await chan16(["--du-kien-mat", "0"], [/ô mất: 6, khai 0/]);
  await boDong("ZM-1005", 2);
  assert.equal(ok16(["--ghi", "--du-kien-mat", "0"]).json.o_ghi.mat, 5);
});
test("DA80-AC-6 lệnh S16 chiều đỏ: bỏ bước xét mức thì vượt mức vẫn ghi; đếm theo dòng thì thu lại y nguyên bị chặn oan", async () => {
  const d = await moi16(101);
  await voiBanPha({ goc: LENH16, muc: [["loi: xetMuc(so, duKien) };", "loi: [] };"]] }, async (tep) => assert.rejects(chan16([], [], tep), /vượt mức mà không thoát 3/));
  await donSong();
  ok16(["--ghi", "--du-kien-moi", "101"]);
  await d.s16(2, dongS16(101));
  await voiBanPha({ goc: LENH16, muc: [["loi: xetMuc(so, duKien) };", "loi: xetMuc({ ...so, moi: new Set(oGhi).size }, duKien) };"]] }, async (tep) => {
    assert.throws(() => ok16(["--ghi"], tep), /ô mới: 101, quá mức 100/, "DA80-AC-6 đếm theo dòng mà phép đo không đỏ");
  });
  assert.equal(ok16(["--ghi"]).json.o_ghi.xac_nhan_lai, 101);
});
test("DA80-AC-6 cờ thiếu số, số âm, chữ thì thoát 2 trước khi nối DB, ở cả hai lệnh", () => {
  for (const tep of [LENH, LENH16]) for (const a of [["--du-kien-moi"], ["--du-kien-doi", "-1"], ["--du-kien-mat", "abc"]]) {
    const r = spawnSync(process.execPath, [tep, "--ghi", ...a], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: "/khong-co", DATABASE_URL: "postgres://127.0.0.1:1/oneinvest_thu" } });
    assert.equal(r.status, 2, r.stderr);
    assert.ok(r.stderr.includes(a[0]) && !/ECONNREFUSED/.test(r.stderr), r.stderr);
  }
});

// ---- AC-7 ----
/** S10 đã nối, nhóm loại nhà đạt: Shophouse, TMDV, Liền kề ở thấp tầng; một Shophouse ở khối cao tầng. */
async function s10CoShophouse(tep) {
  const d = await dung({ nen: { ...NEN({ dat: 100, loai: "ROW_HOUSE" }), ...Object.fromEntries(day(30, (i) => [`ZO-${100 + i}`, { cao: true, loai: "COMMERCIAL_SERVICE" }])) }, ma: ["ZS-1", "ZS-2", "ZL-1", "ZO-9"] });
  await d.s08(1, [{ ma: "ZO-9", cao: true }]);
  await d.s10(1, [...nenKho({ loai: "Liền kề" }), ...day(30, (i) => ({ ma: `ZO-${100 + i}`, khoi: 178, loai: "Shophouse" })),
    { ma: "ZS-1", dat: 90, loai: "Shophouse" }, { ma: "ZS-2", dat: 91, loai: "TMDV" }, { ma: "ZL-1", dat: 92, loai: "Liền kề" }, { ma: "ZO-9", khoi: 178, loai: "Shophouse" }]);
  return { d, r: ok(["--ghi"], tep) };
}
async function kiemDa12({ d, r }) {
  const loai = async (m) => gia(d.u(m), "property_type");
  assert.deepEqual([await loai("ZS-1"), await loai("ZS-2")], [null, null], `DA80-AC-7 ghi ${2} ô loại nhà phải giữ`);
  assert.deepEqual(r.json.giu_cho_da12, { co_can: 2, cho_can: 0 });
  assert.deepEqual([await loai("ZL-1"), await loai("ZO-9")], ["house", "commercial"]);
  assert.deepEqual([await gia(d.u("ZS-1")), await gia(d.u("ZS-2"))], ["90", "91"], "ô khác của căn bị giữ vẫn phải ghi");
}
const nhomLoai = (r) => r.json.nhom.filter((x) => x.field === "property_type").map((x) => [x.cao, x.n, x.k]).sort();
test("DA80-AC-7 S10 thấp tầng nhãn Shophouse, TMDV không ghi loại nhà, đếm chờ DA12; ô khác, nhãn khác, cao tầng vẫn ghi", async () => {
  const x = await s10CoShophouse();
  await kiemDa12(x);
  assert.match(x.r.ra, /giữ, chờ DA12: có căn 2 · chờ căn 0/);
  assert.deepEqual(nhomLoai(x.r), [[false, 30, 30], [true, 30, 30]]);
});
test("DA80-AC-7 chiều đỏ: bỏ bước giữ thì ghi hai ô loại nhà; mẫu và số khớp của nhóm không đổi", async () => {
  await voiBanPha({ chuan: [["cao === false && chon.gt === PT.commercial", "false"]] }, async (tep) => {
    const x = await s10CoShophouse(tep);
    assert.deepEqual(nhomLoai(x.r), [[false, 30, 30], [true, 30, 30]]);
    await assert.rejects(kiemDa12(x), /ghi 2 ô loại nhà phải giữ/);
  });
});
test("DA80-AC-7 căn S16 khai shophouse thấp tầng mà lệnh S16 để trống: S10 không điền thay loại nhà, ô khác vẫn bù; căn S16 không khai thì được bù", async () => {
  const lamCa = async (tep) => {
    const d = await dung({ nen: { ...NEN({ dat: 100, loai: "ROW_HOUSE" }), "ZS-1": { loai: "SHOP_HOUSE" }, "ZS-2": {} } });
    await d.s10(1, [...nenKho({ loai: "Liền kề" }), { ma: "ZS-1", dat: 90, loai: "Liền kề" }, { ma: "ZS-2", dat: 91, loai: "Liền kề" }]);
    ok(["--ghi"], tep);
    return { giu: await gia(d.u("ZS-1"), "property_type"), dat: await gia(d.u("ZS-1")), khac: await gia(d.u("ZS-2"), "property_type") };
  };
  const MONG = { giu: null, dat: "90", khac: "house" };
  assert.deepEqual(await lamCa(), MONG, "DA80-AC-7 ô shophouse DA81 để trống bị nguồn khác điền");
  await don();
  await voiBanPha({ lenh: [['if (b.ly_do === "shophouse") giu[b.field]', "if (false) giu[b.field]"]] }, async (tep) => assert.deepEqual(await lamCa(tep), { ...MONG, giu: "house" }, "DA80-AC-7 bỏ bước giữ mà phép đo không phân biệt"));
});
