/**
 * PB44 (`_acceptance/dat-tra-nhom-land`) — tin đất trả nhóm `Land`, loại con để trống; căn loại đất để trống loại con.
 * Ba ca AC-1, AC-2, AC-4 chạy trên DB thử có lược đồ thật; hai ca tài liệu AC-7, AC-8 không chạm DB:
 *   bash db/db-thu.sh oneinvest_suite_pb44_api --chay sh -c 'cd data-api && node --import tsx --test test/dat-nhom-land.test.ts'
 * Thông điệp ghim: «PB44 đất còn loại con ở <đường>: <giá trị>», «PB44 tin cho thuê đất thiếu nhóm ở <đường>».
 */
import assert from "node:assert/strict";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { after, test } from "node:test";

const tenDb = (process.env.DATABASE_URL ?? "").split("?")[0].split("/").pop() ?? "";
if (!process.env.DATABASE_URL) process.env.DATABASE_URL = "postgres://127.0.0.1:1/pb44"; // cổng chết: ca tài liệu không được chạm DB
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

let daCay: Promise<void> | null = null;
/** Cấy dữ liệu một lần, lúc ca chạm DB đầu tiên gọi tới. */
const cay = () => (daCay ??= cayDuLieu());
async function cayDuLieu() {
  if (!tenDb.includes("_suite_")) throw new Error(`PB44 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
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
}
after(async () => {
  if (daCay && tenDb.includes("_suite_")) await donDuLieu();
  await pool.end();
});
async function donDuLieu() {
  await sql(`DELETE FROM offer_price_rank WHERE offer_id = ANY($1)`, [[BAN, THUE]]);
  await sql(`DELETE FROM sale_offer_records WHERE offer_id = ANY($1)`, [[BAN, THUE]]);
  await sql(`DELETE FROM areas WHERE id = ANY($1)`, [[PH, TT]]);
}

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
  await cay();
  const that = await baDuong(quaApp, "sale", BAN);
  assert.deepEqual(soat("sale", that), []);
  for (const [duong, d] of that) assert.deepEqual([d.kind, typeof d.listPrice, d.leaseAmount], ["sale", "number", null], `PB44 giá bán đất lệch ở ${duong}`);
  const cu = await voiBangCu((goi) => baDuong(goi, "sale", BAN));
  assert.deepEqual(soat("sale", cu), DUONG.map((d) => `PB44 đất còn loại con ở ${d}: Unimproved Land`));
});

test("PB44-AC-2 tin cho thuê đất: nhóm Land, giá vẫn ở leaseAmount", async () => {
  await cay();
  const that = await baDuong(quaApp, "rent_lt", THUE);
  assert.deepEqual(soat("rent_lt", that), []);
  for (const [duong, d] of that) assert.deepEqual([d.kind, typeof d.leaseAmount, d.listPrice], ["rent_lt", "number", null], `PB44 giá thuê đất lệch ở ${duong}`);
  const cu = await voiBangCu((goi) => baDuong(goi, "rent_lt", THUE));
  assert.deepEqual(soat("rent_lt", cu), DUONG.map((d) => `PB44 tin cho thuê đất thiếu nhóm ở ${d}`));
  // Ngoài hai khoá loại hình, không khoá nào đổi.
  for (const [i, [duong, d]] of that.entries()) assert.deepEqual({ ...d, propertyType: null }, cu[i][1], `PB44 khoá khác đổi ở ${duong}`);
});

test("PB44-AC-4 căn loại đất: loại con trống ở đường một căn và đường tra theo mã", async () => {
  await cay();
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

// ── AC-7, AC-8: tài liệu và nhật ký, không chạm DB ───────────────────────────────────────────────────────────────────
const { API_VERSION } = await import("../src/contract/openapi.js");
const { NHAT_KY } = await import("../src/docs/tham-chieu.js");
const { TRANG_DOCS } = await import("../src/docs/khung.js");
const CAU_README = "Land listings carry no `propertySubType`; read `propertyType` = `Land`.";
const CAU_MO_TA = "tin đất luôn null, đọc propertyType = Land";
const README = readFileSync(path.join(DAY, "../README.md"), "utf8");
/** Một mục của README, từ tiêu đề tới tiêu đề kế (mục «Property» tính cả bảng khoá, dừng ở tiểu mục đầu). */
const mucReadme = (chu: string, dau: string) => {
  const o = chu.split(/^(?=#{2,4} )/m).find((m) => m.replace(/^#+ /, "").startsWith(dau));
  assert.ok(o, `PB44 README không còn mục «${dau}»`);
  return o;
};
const soatChuCu = (tep: Record<string, string>) => Object.entries(tep).filter(([, chu]) => /Unimproved ?Land/i.test(chu)).map(([ten]) => `PB44 tài liệu còn Unimproved Land: ${ten}`);
const soatReadme = (chu: string) => (mucReadme(chu, "Listing").replace(/\s+/g, " ").includes(CAU_README) ? [] : ["PB44 thiếu câu dẫn đất: README.md"]);

test("PB44-AC-7 tài liệu: không còn Unimproved Land, có câu dẫn cho tin đất", async () => {
  const lay = async (duong: string) => {
    const res = await app.request(duong);
    assert.equal(res.status, 200, `PB44 ${duong} trả ${res.status}`);
    return res.text();
  };
  const trang = TRANG_DOCS.map((t): string => t.duong).filter((h) => h !== "/docs/changelog");
  assert.ok(trang.length >= 8 && trang.includes("/docs"), `PB44 đọc thiếu trang tài liệu: ${trang.join(", ")}`);
  const tep: Record<string, string> = { "README.md": README, "/openapi.json": await lay("/openapi.json") };
  for (const h of trang) tep[h] = await lay(h);
  assert.deepEqual(soatChuCu(tep), []);
  assert.deepEqual(soatReadme(README), []);
  const mau = JSON.parse(tep["/openapi.json"]).components.schemas;
  assert.ok(mau.Listing.properties.propertySubType.description.includes(CAU_MO_TA), "PB44 thiếu câu dẫn đất: /openapi.json");
  // Căn không có propertyType, nên phần căn không được chỉ người đọc tới trường ấy.
  assert.ok(!JSON.stringify(mau.PropertyUnit).includes("propertyType"), "PB44 mô tả căn nêu propertyType: /openapi.json");
  assert.ok(!mucReadme(README, "Property").includes("propertyType"), "PB44 mô tả căn nêu propertyType: README.md");
  // Hai chiều đỏ trên bản chép README.
  const giuCu = README.replace("| `Condominium`, or null |", "| `Condominium`, `Unimproved Land`, or null |");
  assert.notEqual(giuCu, README, "PB44 fixture chiều đỏ README không áp được");
  assert.deepEqual(soatChuCu({ ...tep, "README.md": giuCu }), ["PB44 tài liệu còn Unimproved Land: README.md"]);
  assert.deepEqual(soatReadme(README.replace(CAU_README, "")), ["PB44 thiếu câu dẫn đất: README.md"]);
});

type Muc = { version: string; thay_doi: string[] };
/** Mục đầu nhật ký là phiên bản đang chạy, mới hơn 0.3.1, kể đủ thay đổi về đất và về tên đường. */
function soatNhatKy(nk: readonly Muc[], phienBan: string): string[] {
  const so = (v: string) => v.split(".").map(Number).reduce((n, x) => n * 1000 + x, 0);
  const loi: string[] = [];
  if (!(so(phienBan) > so("0.3.1")) || nk[0]?.version !== phienBan) loi.push(`PB44 phiên bản không mới hơn 0.3.1: ${phienBan}`);
  const co = (...chu: string[]) => nk[0]?.thay_doi.some((t) => chu.every((x) => t.includes(x)));
  if (!co("<code>propertySubType</code>", "<code>Unimproved Land</code>", "<code>propertyType</code>", "<code>Land</code>")) loi.push("PB44 nhật ký thiếu dòng đất");
  if (!co("<code>streetName</code>")) loi.push("PB44 nhật ký thiếu dòng streetName");
  return loi;
}
test("PB44-AC-8 nhật ký: phiên bản mới có dòng về đất và dòng về tên đường", () => {
  assert.deepEqual(soatNhatKy(NHAT_KY, API_VERSION), []);
  const bo = (chu: string) => NHAT_KY.map((m, i) => (i === 0 ? { ...m, thay_doi: m.thay_doi.filter((t) => !t.includes(chu)) } : m));
  assert.deepEqual(soatNhatKy(bo("Unimproved Land"), API_VERSION), ["PB44 nhật ký thiếu dòng đất"]);
  assert.deepEqual(soatNhatKy(bo("streetName"), API_VERSION), ["PB44 nhật ký thiếu dòng streetName"]);
  assert.deepEqual(soatNhatKy(NHAT_KY.slice(1), "0.3.1"), ["PB44 phiên bản không mới hơn 0.3.1: 0.3.1", "PB44 nhật ký thiếu dòng đất", "PB44 nhật ký thiếu dòng streetName"]);
});
