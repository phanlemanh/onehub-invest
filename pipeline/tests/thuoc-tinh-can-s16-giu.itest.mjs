// thuoc-tinh-can-s16-giu.itest.mjs — hồ sơ ghi-thuoc-tinh-s16-con-thieu (DA81): ca «DA81-AC-2 … 7» trên cụm PostGIS dùng một lần.
// Chạy: bash _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/db.sh DA81-AC-<2..7>. DB phải tên oneinvest_suite_* (db/db-thu.sh --chay-trong).
// Phát biểu do chính lệnh thuoc-tinh-can-s16.mjs chạy thật; chiều đỏ chạy bản sao lệnh có một chỗ phá, trên cùng dữ liệu cấy.
// Mong đợi viết tay từ bang-phu-ca.md §1, không gọi hàm của lệnh. Mã căn, tên nguồn, tên lần thu trong tệp là chữ bịa.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const GOC = join(import.meta.dirname, "../..");
const LENH = join(GOC, "pipeline/scripts/thuoc-tinh-can-s16.mjs");
const LIB = join(GOC, "pipeline/lib/thuoc-tinh-can-s16.mjs");
const URL_DB = process.env.DATABASE_URL ?? "";
const TEN_NGUON = "NguonCaySau";
const DA = `${TEN_NGUON.toLowerCase()}-khu-mau`, DB2 = `${TEN_NGUON.toLowerCase()}-khu-hai`;
const T = ["2026-11-18T01:00:00Z", "2026-11-27T01:00:00Z"];
const GHI_NOT = "ghi nốt sau DA12";
let c;
const q = async (s, p) => (await c.query(s, p)).rows;

/** Chạy lệnh ở môi trường tối thiểu: không khoá cloud nào tới được nó. */
function chay(args = [], tep = LENH) {
  const r = spawnSync(process.execPath, [tep, ...args], { encoding: "utf8", env: { PATH: process.env.PATH, HOME: "/khong-co", DATABASE_URL: URL_DB }, maxBuffer: 1 << 26 });
  return { ma: r.status, ra: r.stdout, loi: r.stderr, json: args.includes("--json") && r.status === 0 ? JSON.parse(r.stdout.trim().split("\n").pop()) : null };
}
const ok = (args, tep) => { const r = chay(args, tep); assert.equal(r.ma, 0, `DA81 lệnh lỗi: ${r.ra}${r.loi}`); return r; };

/** Chạy `ham` với bản sao lệnh (hay lõi) có một chỗ phá; chỗ phá không còn trong mã thì đỏ. */
async function voiBanPha({ tep = LENH, doi }, ham) {
  const dau = `.da81-pha-${process.pid}`;
  const tamLenh = join(GOC, "pipeline/scripts", `${dau}.mjs`), tamLib = join(GOC, "pipeline/lib", `${dau}.mjs`);
  let src = readFileSync(tep, "utf8");
  for (const [tu, sang] of doi) { assert.ok(src.includes(tu), `DA81 chỗ phá không còn trong mã: ${tu}`); src = src.replace(tu, sang); }
  try {
    if (tep === LIB) { writeFileSync(tamLib, src); src = readFileSync(LENH, "utf8").replace("../lib/thuoc-tinh-can-s16.mjs", `../lib/${dau}.mjs`); }
    writeFileSync(tamLenh, src);
    return await ham(tamLenh);
  } finally { rmSync(tamLenh, { force: true }); rmSync(tamLib, { force: true }); }
}
const BO_KHU = ["const mat = new Set(await roi());", "const mat = new Set();"];
const BO_CHOT = ["if (con.length) throw", "if (false) throw"];

// ---- Dữ liệu cấy: K, K2 khu ở bản chiếu · C toà không có nhà riêng · N toà đã ngoài bản chiếu (có căn mang house từ lần thu trước) ----
const khoaToa = (n) => `bld_${String(8100 + n).padStart(26, "0")}`;
const TOA = { K: khoaToa(1), K2: khoaToa(2), C: khoaToa(3), N: khoaToa(4) };
const TEN_TOA = { K: "Khu Một", K2: `Khu ${TEN_NGUON} Hai`, C: "Toà Căn Hộ", N: "Khu Ngoài" };
const DU_AN = { K: DA, K2: DB2, C: DA, N: DA };
const can = new Map(); // mã căn → { unit, toa }
let nut;
async function themCan(toa, ma) {
  const unit = `unt_${String(810000 + can.size).padStart(26, "0")}`;
  await c.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) VALUES ($1, $2, '1', $1, 'xac_minh')`, [unit, TOA[toa]]);
  await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S16')`, [unit, `${DU_AN[toa]}/${ma}`]);
  can.set(ma, { unit, toa });
}
let soLan = 0;
/** Một lần thu: dòng = { ma, loai, cao, tt, dat, pn, wc, cua, bc }. */
async function thu(luc, dongs) {
  const snap = `${TEN_NGUON.toLowerCase()}__lan__${++soLan}`;
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, collected_at, manifest) VALUES ($1, 'vn', 'S16', $2, '{}')`, [snap, luc]);
  for (const [i, d] of dongs.entries()) {
    await c.query(`INSERT INTO stg_s16_can_chi_tiet (snapshot_id, du_an, toa, ma_can, dong, height_type, property_type, bedroom, bathroom, direction, balcony_direction, sale_price, area_using, area_building, house_style)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 0, $12, $13, 'TWO_BEDROOMS')`,
    [snap, d.du_an ?? DU_AN[can.get(d.ma)?.toa ?? "K"], d.toa ?? "T", d.ma, i, d.cao ? "HIGH_RISE" : "LOW_RISE", d.loai, d.pn ?? 3, d.wc ?? 2, d.cua ?? "SE", d.bc ?? "NE_NW", d.tt ?? 200, d.dat ?? 80]);
  }
  return snap;
}
const CAM = "nha-cu"; // căn ở toà N mang house từ trước, không có trong lần thu nào

before(async () => {
  assert.match(URL_DB.split("?")[0].split("/").pop(), /^oneinvest_suite_/, "chỉ chạy trên DB thử của riêng lượt (db/db-thu.sh … --chay-trong)");
  c = new pg.Client({ connectionString: URL_DB });
  await c.connect();
  await c.query(`INSERT INTO source_registry (code, real_name, label_vi, status, since) VALUES ('S99', $1, 'Nguồn thử', 'active', current_date)`, [TEN_NGUON]);
  nut = (await q(`INSERT INTO asset_nodes (node_type, name, slug, aliases, area_ids, dd_field, meta) VALUES ('project', 'Khu Mẫu', 'khu-mau-da81', '{}', '{}', 'SubdivisionName', '{}') RETURNING id`))[0].id;
  for (const [k, b] of Object.entries(TOA)) {
    await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [b, nut]);
    await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ten', $2, 'S16')`, [b, TEN_TOA[k]]);
  }
  await themCan("N", CAM);
});
const donSach = async () => {
  await c.query(`ALTER TABLE field_assertions DISABLE TRIGGER USER`);
  await c.query(`TRUNCATE field_assertions, stg_s16_can_chi_tiet, stg_s16_can`);
  await c.query(`ALTER TABLE field_assertions ENABLE TRIGGER USER`);
  await c.query(`DELETE FROM airbnb_snapshots WHERE source = 'S16'`);
  await cu(CAM, "house");
};
beforeEach(donSach);
after(async () => { await c?.end(); });

/** Loại hình ghi từ lần thu trước, đúng khuôn dòng của DA40. */
const cu = async (ma, value, luc = T[0]) => (await q(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, method_version, evidence, observed_at, changed_by, run_id)
  VALUES ('Unit', $1, 'property_type', $2, 'fact', 'source_field', 'thuoc-tinh-can-s16@1', '{"nguon":"S16"}', $3, 'thuoc-tinh-can-s16', 'ttc-cu') RETURNING id`, [can.get(ma).unit, value, luc]))[0].id;
const canNeuThieu = async (toa, ds) => { for (const ma of ds) if (!can.has(ma)) await themCan(toa, ma); };
/** Ô còn sống của một căn: { trường: [giá trị] }. */
async function song(ma) {
  const o = {};
  for (const r of await q(`SELECT field, value FROM field_assertions WHERE subject_key = $1 AND retracted_at IS NULL ORDER BY 1, 2`, [can.get(ma).unit])) (o[r.field] ??= []).push(r.value);
  return o;
}
const loai = async (ma) => (await song(ma)).property_type ?? [];
const bamPB = async () => (await q(`SELECT md5(coalesce(string_agg(id || '|' || subject_key || '|' || field || '|' || value || '|' || coalesce(retracted_at::text, '-'), ',' ORDER BY id), '')) AS b FROM field_assertions`))[0].b;
const toaChieu = async () => (await q(`SELECT building_key FROM registry_buildings ORDER BY 1`)).map((r) => r.building_key);
const NHA = ["ROW_HOUSE", "SEMI_DETACHED_VILLA", "DETACHED_VILLA", "QUADRUPLE_VILLA"];
const SHOP = ["SHOP_HOUSE", "ROW_SHOP_HOUSE", "SEMI_DETACHED_SHOP", "DETACHED_SHOP", "SHOP_VILLA"];
const daySo = (n, ham) => Array.from({ length: n }, (_, i) => ham(i));

/** Bộ cấy chung cho AC-2, AC-5: hai khu ở bản chiếu, một toà căn hộ, một toà đã ngoài. */
async function boChung() {
  const ds = [
    ...daySo(3, (i) => ({ toa: "K", ma: `ZK-${i}`, loai: NHA[i] })), { toa: "K", ma: "ZK-S", loai: "SHOP_HOUSE" }, { toa: "K", ma: "ZK-D", loai: "COMMERCIAL_SERVICE" }, { toa: "K", ma: "ZK-U", loai: "UNDEF" },
    ...daySo(2, (i) => ({ toa: "K2", ma: `ZH-${i}`, loai: "ROW_HOUSE" })),
    { toa: "C", ma: "ZC-1", loai: "APARTMENT", cao: true }, { toa: "C", ma: "ZC-2", loai: "SHOP_HOUSE", cao: true }, { toa: "C", ma: "ZC-S", loai: "SHOP_HOUSE" },
    { toa: "N", ma: "ZN-1", loai: "ROW_HOUSE" }, { toa: "N", ma: "ZN-S", loai: "DETACHED_SHOP" },
  ];
  for (const t of Object.keys(TOA)) await canNeuThieu(t, ds.filter((d) => d.toa === t).map((d) => d.ma));
  await thu(T[1], ds.map(({ toa, ...d }) => d));
  return ds;
}

test("DA81-AC-2 ghi xong bản chiếu lên cloud giữ nguyên tập toà, tập căn; căn bị giữ có đủ số khác và trống loại hình", async () => {
  await boChung();
  const lamTuoi = async () => {
    await c.query("BEGIN"); await c.query("SELECT set_config('onehub.danh_ba_khoa', 'khoa-thu', true)"); await c.query("SELECT lam_tuoi_ban_chieu()"); await c.query("COMMIT");
    return { toa: await toaChieu(), can: (await q(`SELECT unit_key FROM registry_units ORDER BY 1`)).map((r) => r.unit_key), ma: (await q(`SELECT code_hmac, object_key FROM registry_code_hashes ORDER BY 1, 2`)) };
  };
  const truoc = await lamTuoi();
  assert.ok(truoc.toa.includes(TOA.K) && truoc.toa.includes(TOA.K2) && truoc.toa.includes(TOA.C) && !truoc.toa.includes(TOA.N), "DA81-AC-2 tiền đề: ba toà ở bản chiếu, một toà đã ngoài");
  ok(["--ghi"]);
  assert.deepEqual(await lamTuoi(), truoc, "DA81-AC-2 bản chiếu đổi tập toà, tập căn hay tập mã");
  for (const ma of ["ZK-0", "ZH-1", "ZK-S"]) {
    const r = (await q(`SELECT living_area::text, bedrooms::text, property_type FROM registry_units WHERE unit_key = $1`, [can.get(ma).unit]))[0];
    assert.deepEqual(r, { living_area: "200", bedrooms: null, property_type: null }, `DA81-AC-2 số của căn bị giữ ở bản chiếu`);
  }
  // Chiều đỏ, cùng dữ liệu: bản sao lệnh bỏ bước giữ và chốt cuối thì hai khu rời.
  await voiBanPha({ doi: [BO_KHU, BO_CHOT] }, async (tep) => {
    ok(["--ghi"], tep);
    const sau = await lamTuoi();
    assert.throws(() => assert.deepEqual(sau.toa, truoc.toa, "bản chiếu mất toà"), /bản chiếu mất toà/, "DA81-AC-2 bỏ bước giữ mà phép đo không đỏ");
    assert.equal(truoc.toa.length - sau.toa.length, 2, "DA81-AC-2 bỏ bước giữ phải mất đúng hai toà");
  });
});

/** Mong đợi viết tay: ô loại hình theo mã nguồn × cao, thấp × chỗ đứng của toà. «giu:<lý do>» · giá trị · null (nguồn không khai hay mã lạ). */
function mongDoi(ma, cao, cho) {
  if (ma === "UNDEF") return null;
  if (SHOP.includes(ma) && !cao) return "giu:shophouse";
  if (ma === "SHOP_VILLA") return null;
  if (NHA.includes(ma)) return cho === "N" ? "house" : "giu:khu-thap-tang";
  return ma === "APARTMENT" || ma === "PENT_HOUSE" ? "apartment" : "commercial";
}

test("DA81-AC-3 ma trận mã loại nhà × cao, thấp tầng × chỗ đứng của toà: giữ đúng ô, đúng một lý do, ô khác ghi đủ", async () => {
  const MA = ["APARTMENT", "PENT_HOUSE", ...NHA, ...SHOP, "COMMERCIAL_SERVICE", "UNDEF"];
  assert.equal(MA.length, 13, "DA81-AC-3 đủ 12 mã và UNDEF");
  const o = [];
  for (const cho of ["K", "C", "N"]) {
    for (const loaiMa of MA) {
      // Toà C là toà ghi vào không rời: có một ô nhà riêng thì nó thành khu K, nên bốn mã nhà không đứng ở đây.
      if (cho === "C" && NHA.includes(loaiMa)) continue;
      for (const cao of [true, false]) o.push({ cho, loai: loaiMa, cao, ma: `ZM-${cho}-${MA.indexOf(loaiMa)}${cao ? "C" : "T"}` });
    }
  }
  assert.equal(o.length, 26 + 18 + 26, "DA81-AC-3 số ô của ma trận");
  for (const t of ["K", "C", "N"]) await canNeuThieu(t, o.filter((x) => x.cho === t).map((x) => x.ma));
  await thu(T[1], o.map((x, i) => ({ ma: x.ma, loai: x.loai, cao: x.cao, tt: 100 + i, dat: 50 + i, pn: 1 + (i % 4), wc: 1 + (i % 2) })));
  const kiem = async (r) => {
    const sai = [];
    const giu = new Map();
    for (const g of r.json.de_trong.can) { if (giu.has(g.unit_key)) sai.push("một ô hai lý do"); giu.set(g.unit_key, g.ly_do); }
    for (const [i, x] of o.entries()) {
      const s = await song(x.ma);
      const thay = giu.has(can.get(x.ma).unit) ? `giu:${giu.get(can.get(x.ma).unit)}` : s.property_type?.join() ?? null;
      const ten = `${x.loai} ${x.cao ? "cao" : "thấp"} tầng, toà ${x.cho}`;
      if (thay !== mongDoi(x.loai, x.cao, x.cho)) sai.push(`${ten}: ${thay}, chờ ${mongDoi(x.loai, x.cao, x.cho)}`);
      if (thay?.startsWith("giu:") && s.property_type) sai.push(`${ten}: giữ mà vẫn ghi loại hình`);
      const { property_type: _, ...khac } = s;
      const cho = { living_area: [`${100 + i}`], [x.cao ? "building_area_total" : "lot_size_area"]: [`${50 + i}`], ...(x.cao ? { bedrooms: [`${1 + (i % 4)}`] } : {}), bathrooms: [`${1 + (i % 2)}`], direction_faces: x.cao ? ["northeast", "northwest"] : ["southeast"] };
      try { assert.deepEqual(khac, cho); } catch { sai.push(`${ten}: ô khác lệch nguồn`); }
    }
    return sai;
  };
  // Mức 100 ô mỗi lượt của DA80: 35 căn cao tầng × 5 ô không phải loại hình, 35 căn thấp tầng × 4 (phòng ngủ để trống, DA84), cộng 38 ô loại hình được ghi.
  const r = ok(["--ghi", "--json", "--du-kien-moi", String(35 * 5 + 35 * 4 + 38)]);
  assert.deepEqual(await kiem(r), []);
  assert.deepEqual(r.json.de_trong.can.reduce((d, g) => ({ ...d, [g.ly_do]: (d[g.ly_do] ?? 0) + 1 }), {}), { shophouse: 15, "khu-thap-tang": 8 }, "DA81-AC-3 số ô giữ theo lý do");
  // Khu K có đủ nhà riêng, shophouse và dịch vụ thương mại: ba kết quả khác nhau trong cùng một toà.
  const { shophouse, "khu-thap-tang": khu } = Object.fromEntries(r.json.de_trong.khu.filter((x) => x.khu === TEN_TOA.K).map((x) => [x.ly_do, x.o]));
  assert.deepEqual([shophouse, khu, await loai(`ZM-K-${MA.indexOf("COMMERCIAL_SERVICE")}T`)], [5, 8, ["commercial"]], "DA81-AC-3 một toà ba kết quả");
  // Chiều đỏ: bản sao lõi giữ cả shophouse cao tầng.
  await c.query(`ALTER TABLE field_assertions DISABLE TRIGGER USER`); await c.query(`TRUNCATE field_assertions`); await c.query(`ALTER TABLE field_assertions ENABLE TRIGGER USER`);
  await cu(CAM, "house");
  await voiBanPha({ tep: LIB, doi: [['if (cao === "LOW_RISE" && SHOPHOUSE_S16', "if (SHOPHOUSE_S16"]] }, async (tep) => {
    const sai = await kiem(ok(["--ghi", "--json", "--du-kien-moi", String(35 * 5 + 35 * 4 + 38 - 12)], tep)); // thiếu bốn mã shophouse cao tầng × ba toà
    assert.ok(sai.some((x) => x.startsWith("SHOP_HOUSE cao tầng")), `DA81-AC-3 giữ cả shophouse cao tầng mà ma trận không nêu mã: ${sai.join("; ")}`);
  });
});

test("DA81-AC-4 loại hình có từ lần thu trước còn nguyên dòng khi lần thu sau có lại căn; ô khác theo lần sau; mơ hồ toà vẫn rút trọn", async () => {
  await canNeuThieu("C", ["ZT-S", "ZT-A", "ZT-M"]);
  const LAN1 = [{ ma: "ZT-S", loai: "UNDEF", tt: 200 }, { ma: "ZT-A", loai: "APARTMENT", cao: true, tt: 60 }, { ma: "ZT-M", loai: "UNDEF", tt: 90 }];
  const LAN2 = [{ ma: "ZT-S", loai: "SHOP_HOUSE", tt: 210 }, { ma: "ZT-A", loai: "COMMERCIAL_SERVICE", cao: true, tt: 60 }, { ma: "ZT-M", loai: "SHOP_HOUSE", toa: "T1" }, { ma: "ZT-M", loai: "SHOP_HOUSE", toa: "T2" }];
  const hai = async (tep) => {
    await thu(T[0], LAN1);
    ok(["--ghi"]);
    const id = await cu("ZT-S", "commercial");
    await cu("ZT-M", "commercial");
    await thu(T[1], LAN2);
    const r = ok(["--ghi", "--json"], tep);
    return { id, r };
  };
  const conNguyen = async (id) => {
    const d = await q(`SELECT id, value FROM field_assertions WHERE subject_key = $1 AND field = 'property_type' AND retracted_at IS NULL`, [can.get("ZT-S").unit]);
    assert.deepEqual(d, [{ id, value: "commercial" }], "mất loại nhà cũ");
  };
  const { id, r } = await hai();
  await conNguyen(id);
  assert.deepEqual((await song("ZT-S")).living_area, ["210"], "DA81-AC-4 diện tích phải theo lần thu sau");
  assert.deepEqual(await loai("ZT-A"), ["commercial"], "DA81-AC-4 căn không thuộc diện giữ phải đổi theo lần thu sau");
  assert.deepEqual(await song("ZT-M"), {}, "DA81-AC-4 căn thành mơ hồ toà phải bị rút trọn, kể cả loại hình");
  assert.match(r.ra, /giữ trống 0 \| giữ giá trị cũ 1/, "DA81-AC-4 đầu ra không nói ô đang giữ giá trị cũ");
  assert.equal(r.json.rut, 11, "DA81-AC-4 số dòng lần trước bị rút: bốn của ZT-S (loại hình ở lại, phòng ngủ nhà thấp tầng không được ghi), bảy của ZT-A");
  await donSach();
  await voiBanPha({ doi: [["AND NOT EXISTS (SELECT 1 FROM unnest($4::text[], $5::text[]) AS g(s, f) WHERE g.s = subject_key AND g.f = field)", "AND $4::text[] IS NOT NULL AND $5::text[] IS NOT NULL"]] }, async (tep) => {
    const p = await hai(tep);
    await assert.rejects(conNguyen(p.id), /mất loại nhà cũ/, "DA81-AC-4 không loại ô giữ khỏi bước rút mà phép đo không đỏ");
  });
});

test("DA81-AC-5 chạy thử và --ghi in cùng bộ số, mỗi khu và mỗi dự án một dòng; ô ghi cộng ô giữ bằng ô nguồn; không lộ mã, tên nguồn", async () => {
  const ds = await boChung();
  // Đếm ô nguồn có số bằng SQL trên bảng nạp, không qua lệnh: căn hai hướng là một ô, UNDEF không phải số.
  const oNguon = (await q(`SELECT sum((area_using > 0)::int + (area_building > 0)::int + (bedroom > 0 AND height_type = 'HIGH_RISE')::int + (bathroom > 0)::int + 1 + (property_type NOT IN ('', 'UNDEF'))::int)::int AS n FROM stg_s16_can_chi_tiet`))[0].n;
  assert.equal(oNguon, ds.length * 6 - 1 - ds.filter((x) => !x.cao).length, "DA81-AC-5 tiền đề: mọi ô có số, trừ loại nhà của căn UNDEF và phòng ngủ giữ chỗ của nhà thấp tầng");
  const cong = (ra) => {
    const dong = ra.split("\n");
    const dau = dong.find((l) => l.startsWith("du_an | ")).split(" | "), tong = dong.find((l) => l.startsWith("TONG | ")).split(" | ");
    const ghi = ["living_area", "building_area_total", "lot_size_area", "bedrooms", "bathrooms", "direction_faces", "property_type"].reduce((t, k) => t + Number(tong[dau.indexOf(k)]), 0);
    const giu = dong.filter((l) => l.startsWith("de_trong | dự án | ")).reduce((t, l) => t + Number(l.split(" | ")[3].split(" ")[0]), 0);
    assert.equal(ghi + giu, oNguon, `thiếu ${oNguon - ghi - giu} ô`);
  };
  const truoc = await bamPB();
  const thuKq = ok(["--json"]);
  assert.equal(await bamPB(), truoc, "DA81-AC-5 chạy thử để lại dòng");
  cong(thuKq.ra);
  const dongGiu = thuKq.ra.split("\n").filter((l) => l.startsWith("de_trong | ")).map((l) => l.split(" | ").slice(1, 4).join(" | ")).sort();
  assert.deepEqual(dongGiu, [
    "khu | Khu Một (khu-mau) | 3 ô loại hình", "khu | Khu Một (khu-mau) | 1 ô loại hình", "khu | Khu S99 Hai (khu-hai) | 2 ô loại hình", "khu | Toà Căn Hộ (khu-mau) | 1 ô loại hình",
    "khu | Khu Ngoài (khu-mau) | 1 ô loại hình", "dự án | khu-hai | 2 ô loại hình", "dự án | khu-mau | 3 ô loại hình", "dự án | khu-mau | 3 ô loại hình",
  ].sort(), "DA81-AC-5 dòng giữ theo khu, theo dự án");
  for (const l of thuKq.ra.split("\n").filter((x) => x.startsWith("de_trong | "))) assert.ok(l.includes(GHI_NOT) && /shophouse thấp tầng|cả khu rời danh bạ trên cloud/.test(l), `DA81-AC-5 dòng giữ thiếu lý do hay cách ghi nốt: ${l}`);
  const mong = [...["ZK-S", "ZC-S", "ZN-S"].map((m) => [can.get(m).unit, "shophouse"]), ...["ZK-0", "ZK-1", "ZK-2", "ZH-0", "ZH-1"].map((m) => [can.get(m).unit, "khu-thap-tang"])].sort();
  assert.deepEqual(thuKq.json.de_trong.can.map((x) => [x.unit_key, x.ly_do]).sort(), mong, "DA81-AC-5 --json lệch tập ô giữ");
  const that = ok(["--ghi", "--json"]);
  const so = (r) => ({ chu: r.ra.slice(0, r.ra.indexOf("rut_lan_thu_truoc") + 30), dong_moi: r.json.dong_moi, o: r.json.o, giu: r.json.de_trong, bang: r.json.bang });
  assert.deepEqual(so(that), so(thuKq), "DA81-AC-5 chạy thử và --ghi in khác số");
  assert.match(that.ra, /run_id ttc-\d+/, "DA81-AC-5 --ghi không in run_id cho câu lùi");
  const dem = (await q(`SELECT count(*)::int AS n FROM field_assertions WHERE run_id = $1`, [that.json.run_id]))[0].n;
  assert.equal(dem, that.json.dong_moi.tong, "DA81-AC-5 số dòng in ra lệch DB");
  const lan2 = ok(["--ghi", "--json"]);
  assert.deepEqual([lan2.json.dong_moi.tong, lan2.json.rut, lan2.json.rut_mo_ho.da_rut], [0, 0, 0], "DA81-AC-5 chạy lại ghi thêm hay rút dòng");
  const snaps = (await q(`SELECT snapshot_id FROM airbnb_snapshots WHERE source = 'S16'`)).map((r) => r.snapshot_id);
  const lo = (chu) => [...can.keys(), ...snaps, TEN_NGUON, ...Object.values(TOA)].filter((x) => chu.toLowerCase().includes(x.toLowerCase()));
  for (const r of [thuKq, that]) assert.deepEqual(lo(r.ra), [], "DA81-AC-5 đầu ra lộ mã căn, tên nguồn hay tên lần thu");
  assert.deepEqual(lo(`${that.ra} ZK-0`), ["ZK-0"], "DA81-AC-5 hàm soát không bắt được mã cấy");
  await donSach();
  await boChung();
  await voiBanPha({ doi: [["console.log(inGiu(theo, soO));", ""]] }, async (tep) => {
    assert.throws(() => cong(ok([], tep).ra), /thiếu 8 ô/, "DA81-AC-5 bỏ phần in ô giữ mà phép cộng không đỏ");
  });
});

/** Thay v_toa_l4 của DB thử trong lúc chạy `ham`, rồi trả về thân cũ. */
async function voiL4(than, ham) {
  const goc = (await q(`SELECT pg_get_viewdef('v_toa_l4'::regclass) AS d`))[0].d;
  try { await c.query(`CREATE OR REPLACE VIEW v_toa_l4 AS ${than}`); return await ham(); } finally { await c.query(`CREATE OR REPLACE VIEW v_toa_l4 AS ${goc}`); }
}
const L4 = (truong, them) => `SELECT DISTINCT u.building_key FROM units u JOIN field_assertions fa ON fa.subject_key = u.unit_key AND fa.resource_name = 'Unit' AND fa.retracted_at IS NULL
   AND ${truong} WHERE u.status = 'active' ${them}`;

test("DA81-AC-6 sau DA12 (mỗi nhà một toà, L4 đã soát lại) chạy lại đúng lệnh thì ghi nốt nhà riêng; shophouse vẫn trống; xong nửa việc thì vẫn giữ", async () => {
  const ds = await boChung();
  ok(["--ghi"]);
  const nha = ["ZK-0", "ZK-1", "ZK-2", "ZH-0", "ZH-1"];
  const chuyen = async (toaCua) => {
    await c.query(`ALTER TABLE units DISABLE TRIGGER USER`);
    for (const d of ds) if (d.toa === "K" || d.toa === "K2") await c.query(`UPDATE units SET building_key = $2 WHERE unit_key = $1`, [can.get(d.ma).unit, toaCua(d)]);
    await c.query(`ALTER TABLE units ENABLE TRIGGER USER`);
  };
  const rieng = new Map(ds.map((d, i) => [d.ma, khoaToa(100 + i)]));
  for (const b of rieng.values()) await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, 'urn:vnre:upi:1:VN:VN-HN:' || $1, 'VN-HN', 'xac_minh')`, [b, nut]);
  await chuyen((d) => rieng.get(d.ma));
  try {
    const nua = ok(["--ghi", "--json"]);
    assert.equal(nua.json.de_trong.can.filter((x) => x.ly_do === "khu-thap-tang").length, 5, "DA81-AC-6 L4 chưa soát lại mà lệnh đã ghi nhà riêng");
    for (const ma of nha) assert.deepEqual(await loai(ma), [], "DA81-AC-6 xong nửa việc mà ghi nhầm loại hình");
    assert.ok(nua.ra.includes(GHI_NOT), "DA81-AC-6 xong nửa việc mà lệnh không còn in ô giữ");
    await voiL4(L4("fa.field = 'property_type' AND fa.value = 'house'", "AND (SELECT count(*) FROM units x WHERE x.building_key = u.building_key AND x.status = 'active') >= 2"), async () => {
      const truoc = await toaChieu();
      const r = ok(["--ghi", "--json"]);
      for (const ma of nha) assert.deepEqual(await loai(ma), ["house"], "DA81-AC-6 nhà riêng chưa được ghi nốt");
      const sau = new Set(await toaChieu());
      assert.deepEqual(truoc.filter((k) => !sau.has(k)), [], "DA81-AC-6 ghi nốt làm toà rời bản chiếu");
      assert.deepEqual(r.json.de_trong.can.map((x) => x.ly_do), ["shophouse", "shophouse", "shophouse"], "DA81-AC-6 chỉ shophouse thấp tầng còn trống");
      assert.deepEqual(await loai("ZK-S"), [], "DA81-AC-6 shophouse thấp tầng bị ghi loại hình");
      assert.match(r.ra, /de_trong \| dự án \| khu-mau \| 3 ô loại hình \| shophouse/, "DA81-AC-6 shophouse còn trống mà không in");
    });
  } finally { await chuyen((d) => TOA[d.toa]); }
});

test("DA81-AC-7 giữ ô loại hình rồi mà vẫn có toà rời bản chiếu thì huỷ trọn, thoát khác 0, không thêm không rút dòng nào", async () => {
  await canNeuThieu("C", ["ZX-M"]);
  await thu(T[0], [{ ma: "ZX-M", loai: "UNDEF", cao: true }]);
  ok(["--ghi"]);
  await boChung();
  await voiL4(L4("fa.field = 'lot_size_area'", ""), async () => {
    const truoc = await bamPB();
    for (const co of [["--ghi"], []]) {
      const r = chay(co);
      assert.equal(r.ma, 1, `DA81-AC-7 phải thoát 1: ${r.ra}${r.loi}`);
      assert.match(r.loi, /huỷ: còn 4 toà rời danh bạ lên cloud/, "DA81-AC-7 thông điệp thiếu số toà");
      assert.equal(await bamPB(), truoc, "DA81-AC-7 huỷ mà vẫn đổi phát biểu");
    }
    await voiBanPha({ doi: [BO_CHOT] }, async (tep) => {
      assert.equal(chay(["--ghi"], tep).ma, 0, "DA81-AC-7 bản bỏ chốt phải thoát 0");
      assert.notEqual(await bamPB(), truoc, "DA81-AC-7 bỏ chốt cuối mà không ghi gì — phép đo không phân biệt");
    });
  });
});
