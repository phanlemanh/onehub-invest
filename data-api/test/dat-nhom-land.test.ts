/**
 * PB44 (`_acceptance/dat-tra-nhom-land`) — tin đất trả nhóm `Land`, loại con để trống; căn loại đất để trống loại con.
 * Chạy trên DB thử có lược đồ thật:
 *   bash db/db-thu.sh oneinvest_suite_pb44_api --chay sh -c 'cd data-api && node --import tsx --test test/dat-nhom-land.test.ts'
 * Thông điệp ghim: «PB44 đất còn loại con ở <đường>: <giá trị>», «PB44 tin cho thuê đất thiếu nhóm ở <đường>».
 */
import assert from "node:assert/strict";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, before, test } from "node:test";

const tenDb = (process.env.DATABASE_URL ?? "").split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`PB44 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
delete process.env.DATA_API_KEYS;
delete process.env.LISTING_KEY_SECRET;
process.env.NODE_ENV = "test";
const { datKhoaThu, lamTuoiTheoToa } = await import("./ban-chieu-db.js");
datKhoaThu(); // khoá băm mã căn của lượt, đặt trước khi import client
const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { taoListingsRoute } = await import("../src/routes/listings.js");
const { SOURCE_HIDDEN } = await import("../src/contract/vocab.generated.js");
const { xoaBoNhoProperty } = await import("../src/routes/properties.js");

const DAY = path.dirname(fileURLToPath(import.meta.url));
const HAT = String(process.pid).padStart(5, "0").slice(-5);
const TT = `vn-pb44${HAT}`, PH = `${TT}-phuong-1`;
const BAN = `pb44-${HAT}-ban`, THUE = `pb44-${HAT}-thue`;
// Danh bạ: một toà, hai căn giống nhau trừ loại hình. Khoá là ULID hợp lệ, tiền tố 01PB44 không trùng dữ liệu thật.
const khoa = (loai: string, n: number) => `${loai}_01PB44${HAT}${String(n).padStart(15, "0")}`;
const TOA = khoa("bld", 1), CAN_DAT = khoa("unt", 1), CAN_HO = khoa("unt", 2);
const UPI = `urn:vnre:upi:1:VN:VN-HN:${TOA}`, MA_DAT = `PB44MA${HAT}-01`, MA_HO = `PB44MA${HAT}-02`;
let nutDuAn = 0;
const sql = (q: string, p: unknown[] = []) => pool.query(q, p) as Promise<{ rows: Record<string, any>[] }>;

before(async () => {
  await sql(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'PB44 Thị trường', 'vn'), ($2, $1, 'submarket', 'PB44 Phường', 'vn')`, [TT, PH]);
  for (const [oid, kind, gia, perm2] of [[BAN, "sale", 5_000_000_000, 71_428_571], [THUE, "rent_lt", 14_000_000, 200_000]] as const) {
    await sql(
      `INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, confidence, first_seen, last_seen, n_reposts, source, property_type, offer_status)
       VALUES ($1, $2, $3, $4, 70, $5, 'high', '2026-12-01T00:00:00Z', now() - interval '1 day', 1, 'S06', 'land', 'active')`, [oid, kind, PH, gia, perm2]);
    await sql(
      `INSERT INTO offer_price_rank (offer_id, kind, property_type, thuoc, cap, nut, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, ly_do, run_id)
       VALUES ($1, $2, 'land', 'gia-m2', 'phuong', $3, 12, $4, $5, 10.0, 10.7, 'gia-tot', false, NULL, 'pb44-test')`, [oid, kind, PH, perm2 * 1.12, perm2]);
  }
  nutDuAn = Number((await sql(
    `INSERT INTO asset_nodes (node_type, name, slug, catalog_tier, area_ids) VALUES ('project', $1, $2, 'xac_minh', ARRAY[$3]) RETURNING id`,
    [`PB44 Dự Án Thử ${HAT}`, `pb44-${HAT}`, PH])).rows[0].id);
  await sql(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`, [TOA, nutDuAn, UPI]);
  await sql(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ten', 'Lô Thử', 'S09', now())`, [TOA]);
  for (const [can, ma, loai] of [[CAN_DAT, MA_DAT, "land"], [CAN_HO, MA_HO, "apartment"]]) {
    await sql(`INSERT INTO units (unit_key, building_key, sub_id, floor, catalog_tier) VALUES ($1, $2, $1, '1', 'xac_minh')`, [can, TOA]);
    await sql(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ma_nguon', $2, 'S16', now())`, [can, `PB44DUAN${HAT}/${ma}`]);
    for (const [f, v] of [["living_area", "80"], ["property_type", loai]]) {
      await sql(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, evidence, observed_at)
                 VALUES ('Unit', $1, $2, $3, 'fact', 'source_field', '{}', now())`, [can, f, v]);
    }
  }
  await lamTuoiTheoToa(sql, [TOA], [`node:${nutDuAn}`]);
  xoaBoNhoProperty();
});
after(async () => {
  await sql(`DELETE FROM offer_price_rank WHERE offer_id = ANY($1)`, [[BAN, THUE]]);
  await sql(`DELETE FROM sale_offer_records WHERE offer_id = ANY($1)`, [[BAN, THUE]]);
  await sql(`DELETE FROM areas WHERE id = ANY($1)`, [[PH, TT]]);
  await pool.end();
});

type PhanTu = Record<string, unknown>;
type Goi = (duong: string) => Promise<Response> | Response;
/** Một tin qua ba đường: danh sách, chi tiết, lọc giá tốt. */
async function baDuong(goi: Goi, kind: string, khoa: string): Promise<[string, PhanTu][]> {
  const than = async (duong: string) => {
    const res = await goi(duong);
    assert.equal(res.status, 200, `PB44 ${duong} trả ${res.status}`);
    return ((await res.json()) as { data: any }).data;
  };
  const tim = (ds: PhanTu[]) => ds.find((d) => d.listingKey === khoa) as PhanTu;
  const ra: [string, PhanTu][] = [
    ["danh sách", tim(await than(`?kind=${kind}&market=${TT}&limit=200`))],
    ["chi tiết", await than(`/${khoa}`)],
    ["giá tốt", tim(await than(`?kind=${kind}&minBelowMedianPct=5&market=${TT}&limit=200`))],
  ];
  for (const [duong, d] of ra) assert.ok(d, `PB44 thiếu tin cấy ở ${duong}`);
  return ra;
}
function soat(kind: string, o: [string, PhanTu][]): string[] {
  return o.flatMap(([duong, d]) => [
    ...(d.propertyType === "Land" ? [] : [kind === "sale" ? `PB44 tin bán đất thiếu nhóm ở ${duong}` : `PB44 tin cho thuê đất thiếu nhóm ở ${duong}`]),
    ...(d.propertySubType === null ? [] : [`PB44 đất còn loại con ở ${duong}: ${d.propertySubType}`]),
  ]);
}
const quaApp: Goi = (d) => app.request(`/v1/listings${d}`);
const DUONG = ["danh sách", "chi tiết", "giá tốt"];

/** Chạy lại ba đường trên bản chép của route và bảng loại hình, ô đất trả về như trước hàng này. */
async function voiBangCu<T>(viec: (goi: Goi) => Promise<T>): Promise<T> {
  const bang = path.join(DAY, "../src/contract/listing.ts"), route = path.join(DAY, "../src/routes/listings.ts");
  const goc = readFileSync(bang, "utf8");
  const cu = goc.replace(/^ {2}land: \[.*$/m, `  land: ["Land", null, "Unimproved Land", null],`);
  assert.notEqual(cu, goc, "PB44 đột biến bảng cũ không áp được");
  const tepBang = path.join(path.dirname(bang), `.pb44-mut-${process.pid}.ts`), tepRoute = path.join(path.dirname(route), `.pb44-mut-${process.pid}.ts`);
  const maRoute = readFileSync(route, "utf8");
  const routeCu = maRoute.replaceAll(`"../contract/listing.js"`, `"../contract/${path.basename(tepBang, ".ts")}.js"`);
  assert.notEqual(routeCu, maRoute, "PB44 route bản chép không trỏ được sang bảng cũ");
  writeFileSync(tepBang, cu);
  writeFileSync(tepRoute, routeCu);
  try {
    const r = (await import(pathToFileURL(tepRoute).href)) as { taoListingsRoute: typeof taoListingsRoute };
    const con = r.taoListingsRoute(SOURCE_HIDDEN);
    return await viec((d) => con.request(d.startsWith("?") ? `/${d}` : d));
  } finally {
    unlinkSync(tepBang);
    unlinkSync(tepRoute);
  }
}

test("PB44-AC-1 tin bán đất: nhóm Land, loại con trống ở ba đường", async () => {
  const that = await baDuong(quaApp, "sale", BAN);
  assert.deepEqual(soat("sale", that), []);
  for (const [duong, d] of that) assert.deepEqual([d.kind, typeof d.listPrice, d.leaseAmount], ["sale", "number", null], `PB44 giá bán đất lệch ở ${duong}`);
  const cu = await voiBangCu((goi) => baDuong(goi, "sale", BAN));
  assert.deepEqual(soat("sale", cu), DUONG.map((d) => `PB44 đất còn loại con ở ${d}: Unimproved Land`));
});

test("PB44-AC-2 tin cho thuê đất: nhóm Land, giá vẫn ở leaseAmount", async () => {
  const that = await baDuong(quaApp, "rent_lt", THUE);
  assert.deepEqual(soat("rent_lt", that), []);
  for (const [duong, d] of that) assert.deepEqual([d.kind, typeof d.leaseAmount, d.listPrice], ["rent_lt", "number", null], `PB44 giá thuê đất lệch ở ${duong}`);
  const cu = await voiBangCu((goi) => baDuong(goi, "rent_lt", THUE));
  assert.deepEqual(soat("rent_lt", cu), DUONG.map((d) => `PB44 tin cho thuê đất thiếu nhóm ở ${d}`));
  // Ngoài hai khoá loại hình, không khoá nào đổi.
  for (const [i, [duong, d]] of that.entries()) assert.deepEqual({ ...d, propertyType: null }, cu[i][1], `PB44 khoá khác đổi ở ${duong}`);
});

test("PB44-AC-4 căn loại đất: loại con trống ở đường một căn và đường tra theo mã", async () => {
  const doc = async (duong: string) => {
    const res = await app.request(duong);
    assert.equal(res.status, 200, `PB44 ${duong} trả ${res.status}`);
    return ((await res.json()) as { data: any }).data;
  };
  const tra = (ma: string) => `/v1/properties/lookup?project=${nutDuAn}&building=${TOA}&unitNumber=${ma}`;
  const mot = (can: string) => `/v1/properties/${encodeURIComponent(UPI)}/units/${can}`;
  for (const [duong, dat, ho] of [
    ["một căn", await doc(mot(CAN_DAT)), await doc(mot(CAN_HO))],
    ["tra theo mã", (await doc(tra(MA_DAT)))[0], (await doc(tra(MA_HO)))[0]],
  ] as [string, PhanTu, PhanTu][]) {
    assert.deepEqual([dat?.unitKey, ho?.unitKey], [CAN_DAT, CAN_HO], `PB44 tra nhầm căn ở ${duong}`);
    assert.equal(dat.propertySubType, null, `PB44 căn loại đất còn loại con ở ${duong}: ${dat.propertySubType}`);
    // Đối chứng dương: căn hộ cùng toà vẫn có loại con; ngoài khoá định danh và loại con, hai căn giống nhau.
    assert.equal(ho.propertySubType, "Condominium", `PB44 căn hộ đối chứng mất loại con ở ${duong}`);
    const boRieng = ({ unitKey, unitNumber, propertySubType, ...con }: PhanTu) => con;
    assert.deepEqual(boRieng(dat), boRieng(ho), `PB44 khoá khác của căn đất đổi ở ${duong}`);
    assert.equal(dat.livingArea, 80);
    assert.ok(!("propertyType" in dat), "PB44 phần tử căn không có propertyType");
  }
});
