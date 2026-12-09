/**
 * API1 (data-api-truong-vi-tri) — /v1/listings trả sáu trường vị trí theo RESO DD 2.1 và chịu được lược đồ vai cloud
 * (sale_offers không có latitude/longitude).
 *
 * Chạy trên DB thử có lược đồ thật:
 *   bash db/db-thu.sh oneinvest_suite_dapi_tvt --chay sh -c 'cd data-api && node --import tsx --test test/truong-vi-tri.test.ts'
 * Dòng cấy ở một thị trường riêng (khoá mang hạt để chạy lặp). Thông điệp ghim: «API1 hợp đồng thiếu khoá: <khoá>»,
 * «API1 sai ddField: <khoá> (mappings <dd>)», «API1 sai giá trị <khoá> ở tin <nhãn>», «API1 lược đồ cloud gãy: <đường>».
 */
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

const url = process.env.DATABASE_URL ?? "";
const tenDb = url.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) {
  throw new Error(`API1 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
}
delete process.env.DATA_API_KEYS;
delete process.env.LISTING_KEY_SECRET;
process.env.NODE_ENV = "test";

const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { LISTING_KEYS, LISTING_KEY_NAMES } = await import("../src/contract/listing.js");
const { lopCuaRoute } = await import("../src/contract/route-layers.js");
const { KHOA_THU } = await import("../src/lib/listing-key.js");

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const HAT = String(process.pid).padStart(5, "0").slice(-5);
const TT = `vn-api1${HAT}`;
const PH = `${TT}-phuong-1`;
const oid = (s: string) => `api1-${HAT}-${s}`;
const A = oid("a"), B = oid("b"), C = oid("c"), D = oid("d");
const NGAN = `abnb_8${HAT}66101`;
const E = createHmac("sha256", KHOA_THU).update(`S01|${NGAN}`).digest("hex").slice(0, 16);
const TEN_DU_AN = "Dự án Thử API1";
const SC = `api1_cloud_${HAT}`;
// Lược đồ vai cloud đứng trước; public sau chỉ để giải hàm pgcrypto (hmac) — mọi bảng route đọc đều có bản ở SC.
const DUONG_CLOUD = `"${SC}", public`;
let NUT = "", NUT_RONG = "";

// Sáu khoá mới → [cột nguồn trong pipeline/mappings.yaml, kiểu theo bảng design].
const SAU: [string, string, string][] = [
  ["buildingName", "block_raw", "string"], ["unitFloorLocation", "floor_raw", "string"], ["streetName", "street_raw", "string"],
  ["stories", "stories", "integer"], ["frontageLength", "frontage_length", "number"], ["subdivisionName", "project_node_id", "string"],
];
const KHOA_MOI = SAU.map(([k]) => k);
const GIA_TRI_A: Record<string, unknown> = {
  buildingName: "A2", unitFloorLocation: "15", streetName: "Nguyễn Trãi", stories: 5, frontageLength: 4.5, subdivisionName: TEN_DU_AN,
};
const RONG: Record<string, unknown> = Object.fromEntries(KHOA_MOI.map((k) => [k, null]));

const sql = (q: string, p: unknown[] = []) => pool.query(q, p) as Promise<{ rows: Record<string, any>[] }>;
async function goi(duong: string) {
  const res = await app.request(duong);
  return { status: res.status, than: (await res.json()) as Record<string, any> };
}
const theoKhoa = (data: any[], k: string) => data.find((d) => d.listingKey === k);

/** dd mà pipeline/mappings.yaml khai cho một cột nguồn — đọc lúc chạy. */
function ddCuaMappings(cot: string): string | undefined {
  const txt = readFileSync(path.join(ROOT, "pipeline/mappings.yaml"), "utf8");
  return txt.match(new RegExp(`^\\s+${cot}:\\n\\s+dd: ([A-Za-z]+)`, "m"))?.[1];
}

/** Soát hợp đồng sáu khoá trên một mảng khoá (dùng cả cho bản chép làm chiều đỏ). */
function soatHopDong(keys: readonly { key: string; resource: string; ddField?: string; type: string }[]): string[] {
  const loi: string[] = [];
  for (const [k, cot, kieu] of SAU) {
    const x = keys.find((y) => y.key === k);
    if (!x) { loi.push(`API1 hợp đồng thiếu khoá: ${k}`); continue; }
    const dd = ddCuaMappings(cot);
    if (!dd || x.ddField !== dd) loi.push(`API1 sai ddField: ${k} (mappings ${dd})`);
    if (x.resource !== "Property") loi.push(`API1 sai resource: ${k}`);
    if (x.type !== kieu) loi.push(`API1 sai kiểu: ${k}`);
  }
  return loi;
}

/** So bảng nhãn tin × sáu khoá; trả danh sách lỗi và số ô đã so. */
function soatBang(theoNhan: Record<string, Record<string, unknown> | undefined>, mong: Record<string, Record<string, unknown>>) {
  const loi: string[] = [];
  let o = 0;
  for (const [nhan, m] of Object.entries(mong)) {
    const d = theoNhan[nhan];
    for (const k of KHOA_MOI) {
      o++;
      if (!d || !Object.is(d[k], m[k])) loi.push(`API1 sai giá trị ${k} ở tin ${nhan}`);
    }
  }
  return { loi, o };
}

async function cayTin(id: string, cot: Record<string, unknown>) {
  await sql(
    `INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, bedrooms, bathrooms, confidence,
       first_seen, last_seen, n_reposts, source, property_type, latitude, longitude, offer_status,
       block_raw, floor_raw, street_raw, stories, frontage_length)
     VALUES ($1, 'sale', $2, 5000000000, 70, 71428571, 2, 2, 'high', '2026-11-01T00:00:00Z', now() - interval '1 day', 1, 'S06',
       'apartment', 21.03, 105.85, 'active', $3, $4, $5, $6, $7)`,
    [id, PH, cot.block_raw ?? null, cot.floor_raw ?? null, cot.street_raw ?? null, cot.stories ?? null, cot.frontage_length ?? null],
  );
}
async function cayHang(id: string, cap: string, nut: string) {
  await sql(
    `INSERT INTO offer_price_rank (offer_id, kind, property_type, thuoc, cap, nut, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, ly_do, run_id)
     VALUES ($1, 'sale', 'apartment', 'gia-m2', $2, $3, 12, 80000000, 72000000, 10.0, 10.7, 'gia-tot', false, NULL, 'api1-test')`,
    [id, cap, nut],
  );
}

/** Đặt search_path cho MỌI kết nối của pool (max 5) và cho kết nối mới mở sau đó. */
let duongTim = "public";
pool.on("connect", (c) => { void c.query(`SET search_path TO ${duongTim}`).catch(() => {}); });
async function datLuocDo(sc: string) {
  duongTim = sc;
  const cs = await Promise.all(Array.from({ length: 5 }, () => pool.connect()));
  try { for (const c of cs) await c.query(`SET search_path TO ${sc}`); } finally { for (const c of cs) c.release(); }
}

/** Cột CLOUD_ALLOW.sale_offers đọc từ pipeline/sync-cloud.mjs (không import: pipeline có node_modules riêng). */
function cloudAllowSaleOffers(): string[] {
  const txt = readFileSync(path.join(ROOT, "pipeline/sync-cloud.mjs"), "utf8");
  const khoi = txt.match(/export const CLOUD_ALLOW = \{\s*sale_offers: \[([\s\S]*?)\]/)?.[1];
  assert.ok(khoi, "API1 không đọc được CLOUD_ALLOW.sale_offers trong pipeline/sync-cloud.mjs");
  return [...khoi.matchAll(/"([a-z_0-9]+)"/g)].map((m) => m[1]);
}

/** Lược đồ vai cloud: bản chép các bảng route đọc, sale_offers chỉ giữ cột CLOUD_ALLOW (bỏ thêm `boThem`). */
async function dungCloud(o: { boThem?: string[]; khongHang?: boolean } = {}) {
  await datLuocDo("public");
  await sql(`DROP SCHEMA IF EXISTS "${SC}" CASCADE`);
  await sql(`CREATE SCHEMA "${SC}"`);
  for (const t of ["areas", "sale_offers", "listings", "offer_price_rank", "asset_nodes"]) {
    if (t === "offer_price_rank" && o.khongHang) continue;
    await sql(`CREATE TABLE "${SC}"."${t}" (LIKE public."${t}" INCLUDING DEFAULTS)`);
  }
  await sql(`INSERT INTO "${SC}".areas SELECT * FROM public.areas WHERE id = ANY($1)`, [[TT, PH]]);
  await sql(`INSERT INTO "${SC}".sale_offers SELECT * FROM public.sale_offers WHERE offer_id = ANY($1)`, [[A, B, C, D]]);
  if (!o.khongHang) await sql(`INSERT INTO "${SC}".offer_price_rank SELECT * FROM public.offer_price_rank WHERE offer_id = ANY($1)`, [[A, C, D]]);
  await sql(`INSERT INTO "${SC}".asset_nodes SELECT * FROM public.asset_nodes WHERE id::text = ANY($1)`, [[NUT, NUT_RONG]]);
  const giu = cloudAllowSaleOffers().filter((c) => !(o.boThem ?? []).includes(c));
  const { rows } = await sql(`SELECT column_name AS c FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'sale_offers'`, [SC]);
  const bo: string[] = [];
  for (const { c } of rows) if (!giu.includes(c)) { bo.push(c); await sql(`ALTER TABLE "${SC}".sale_offers DROP COLUMN "${c}"`); }
  return bo;
}

before(async () => {
  await sql(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', $3, 'vn'), ($2, $1, 'submarket', $4, 'vn')`,
    [TT, PH, `API1 Thị trường ${HAT}`, `API1 Phường ${HAT}`]);
  NUT = String((await sql(`INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', $1, $2) RETURNING id`, [TEN_DU_AN, `api1-${HAT}-du-an`])).rows[0].id);
  NUT_RONG = String((await sql(`INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', '  ', $1) RETURNING id`, [`api1-${HAT}-rong`])).rows[0].id);
  await cayTin(A, { block_raw: "A2", floor_raw: "15", street_raw: "Nguyễn Trãi", stories: 5, frontage_length: 4.5 });
  await cayTin(B, {});
  await cayTin(C, {});
  await cayTin(D, {});
  await cayHang(A, "du_an", NUT);
  await cayHang(C, "phuong", PH);
  await cayHang(D, "du_an", NUT_RONG);
  await sql(
    `INSERT INTO listings (id, area_id, name, room_type, property_type, bedrooms, bathrooms, accommodates, price_listed, minimum_nights,
       latitude, longitude, last_seen, review_count)
     VALUES ($1, $2, 'API1 Căn ngắn hạn', 'Entire home/apt', 'Apartment', 1, 1, 2, 700000, 1, 21.03, 105.85, now(), 0)`,
    [NGAN, PH],
  );
});

after(async () => {
  await datLuocDo("public");
  await sql(`DROP SCHEMA IF EXISTS "${SC}" CASCADE`);
  await sql(`DELETE FROM offer_price_rank WHERE offer_id = ANY($1)`, [[A, C, D]]);
  await sql(`DELETE FROM sale_offer_records WHERE offer_id = ANY($1)`, [[A, B, C, D]]);
  await sql(`DELETE FROM listings WHERE id = $1`, [NGAN]);
  await sql(`DELETE FROM asset_nodes WHERE id::text = ANY($1)`, [[NUT, NUT_RONG]]);
  await sql(`DELETE FROM areas WHERE id = ANY($1)`, [[PH, TT]]);
  await pool.end();
});

test("API1-AC-1 sáu khoá vị trí theo DD 2.1", async () => {
  assert.deepEqual(soatHopDong(LISTING_KEYS), []);
  for (const [k, cot] of SAU) {
    const x = LISTING_KEYS.find((y) => y.key === k);
    assert.equal(x?.ddField, ddCuaMappings(cot), `API1 sai ddField: ${k} (mappings ${ddCuaMappings(cot)})`);
  }
  const doc = (await (await app.request("/openapi.json")).json()) as any;
  // Quan hệ «khoá thuộc schema Listing» — không phải «chuỗi có ở đâu đó trong tài liệu».
  const props = doc.components?.schemas?.Listing?.properties ?? {};
  const req: string[] = doc.components?.schemas?.Listing?.required ?? [];
  for (const k of KHOA_MOI) {
    assert.ok(k in props, `API1 hợp đồng thiếu khoá: ${k} (openapi components.schemas.Listing.properties)`);
    assert.ok(req.includes(k), `API1 hợp đồng thiếu khoá: ${k} (openapi components.schemas.Listing.required)`);
  }
  // Chiều đỏ trên bản chép.
  assert.deepEqual(soatHopDong(LISTING_KEYS.filter((x) => x.key !== "buildingName")), ["API1 hợp đồng thiếu khoá: buildingName"]);
  const doiDd = LISTING_KEYS.map((x) => (x.key === "stories" ? { ...x, ddField: "StoriesTotal" } : x));
  assert.deepEqual(soatHopDong(doiDd), ["API1 sai ddField: stories (mappings Stories)"]);
});

test("API1-AC-2 giá trị sáu trường theo dạng tin", async () => {
  const r = await goi(`/v1/listings?market=${TT}&limit=200`);
  assert.equal(r.status, 200);
  const nhan = { A: theoKhoa(r.than.data, A), B: theoKhoa(r.than.data, B), C: theoKhoa(r.than.data, C), D: theoKhoa(r.than.data, D), E: theoKhoa(r.than.data, E) };
  for (const [n, d] of Object.entries(nhan)) assert.ok(d, `API1 thiếu tin ${n} trong danh sách`);
  const mong = { A: GIA_TRI_A, B: RONG, C: RONG, D: RONG, E: RONG };
  const { loi, o } = soatBang(nhan, mong);
  assert.equal(o, 30);
  assert.deepEqual(loi, []);
  assert.ok(Number.isInteger(nhan.A.stories), "API1 sai giá trị stories ở tin A (không phải số nguyên)");
  assert.equal(typeof nhan.A.frontageLength, "number", "API1 sai giá trị frontageLength ở tin A (không phải số)");
  for (const d of Object.values(nhan)) assert.deepEqual(Object.keys(d).sort(), [...LISTING_KEY_NAMES].sort());
  // Đối chứng: bỏ NULLIF tên rỗng (tên dự án «  » lọt ra) → D đỏ.
  const { loi: loiDo } = soatBang({ ...nhan, D: { ...nhan.D, subdivisionName: "  " } }, mong);
  assert.deepEqual(loiDo, ["API1 sai giá trị subdivisionName ở tin D"]);
});

test("API1-AC-3 sáu trường ở chi tiết, căn giá tốt, theo dự án", async () => {
  for (const duong of [`/v1/listings/${A}`, `/v1/listings?minBelowMedianPct=0&market=${TT}&limit=200`, `/v1/listings?minBelowMedianPct=0&project=${NUT}&limit=200`]) {
    const r = await goi(duong);
    assert.equal(r.status, 200, `API1 ${duong} trả ${r.status}`);
    const d = Array.isArray(r.than.data) ? theoKhoa(r.than.data, A) : r.than.data;
    assert.ok(d && d.listingKey === A, `API1 ${duong} thiếu tin A`);
    const { loi } = soatBang({ A: d }, { A: GIA_TRI_A });
    assert.deepEqual(loi, [], `${duong}: ${loi.join("; ")}`);
  }
});

test("API1-AC-4 lược đồ vai cloud", { timeout: 120_000 }, async () => {
  try {
    const bo = await dungCloud();
    console.log(`API1 lược đồ vai cloud bỏ ${bo.length} cột của sale_offers: ${bo.join(", ")}`);
    assert.ok(bo.includes("latitude") && bo.includes("longitude"), "API1 lược đồ vai cloud phải không có latitude, longitude");
    await datLuocDo(DUONG_CLOUD);
    // Đối chứng: câu đọc thẳng o.latitude gãy trên lược đồ này.
    await assert.rejects(sql(`SELECT o.latitude FROM sale_offers o LIMIT 1`), /column .* does not exist/);
    const DUONG = [`/v1/listings?kind=sale&market=${TT}&limit=200`, `/v1/listings/${A}`,
      `/v1/listings?minBelowMedianPct=0&market=${TT}&limit=200`, `/v1/listings?minBelowMedianPct=0&project=${NUT}&limit=200`];
    let o = 0;
    for (const duong of DUONG) {
      const r = await goi(duong);
      assert.equal(r.status, 200, `API1 lược đồ cloud gãy: ${duong} (${r.status} ${JSON.stringify(r.than).slice(0, 200)})`);
      const d = Array.isArray(r.than.data) ? theoKhoa(r.than.data, A) : r.than.data;
      assert.ok(d && d.listingKey === A, `API1 lược đồ cloud gãy: ${duong} (thiếu tin A)`);
      const mong: Record<string, unknown> = { latitude: null, longitude: null, ...GIA_TRI_A };
      for (const [k, v] of Object.entries(mong)) { o++; assert.equal(d[k], v, `API1 sai giá trị ${k} ở tin A (${duong}, lược đồ cloud)`); }
    }
    assert.equal(o, 32);

    // (iii) đầy đủ → cloud → đầy đủ trong cùng tiến trình: không giữ tập cột cũ.
    const toaDo = async () => theoKhoa((await goi(`/v1/listings?kind=sale&market=${TT}&limit=200`)).than.data, A)?.latitude;
    await datLuocDo("public");
    assert.equal(await toaDo(), 21.03, "API1 lược đồ đầy đủ phải trả latitude 21.03");
    await datLuocDo(DUONG_CLOUD);
    assert.equal(await toaDo(), null, "API1 lược đồ cloud phải trả latitude null");
    await datLuocDo("public");
    assert.equal(await toaDo(), 21.03, "API1 lược đồ đầy đủ (lần hai) phải trả latitude 21.03");

    // (i) thiếu offer_price_rank → subdivisionName null.
    // Chỉ SC trong search_path (không rơi về public.offer_price_rank); thiếu bảng hạng thì route dùng thước CG8 → view ở SC.
    await dungCloud({ khongHang: true });
    await sql(`CREATE VIEW "${SC}".v_ruler_p2 AS SELECT * FROM public.v_ruler_p2`);
    await datLuocDo(`"${SC}"`);
    let r = await goi(`/v1/listings?kind=sale&market=${TT}&limit=200`);
    assert.equal(r.status, 200, `API1 lược đồ cloud gãy: thiếu offer_price_rank (${r.status})`);
    assert.equal(theoKhoa(r.than.data, A)?.subdivisionName, null, "API1 sai giá trị subdivisionName ở tin A (thiếu offer_price_rank)");
    assert.equal(theoKhoa(r.than.data, A)?.buildingName, "A2");

    // (ii) bỏ thêm block_raw → buildingName null.
    await dungCloud({ boThem: ["block_raw"] });
    await datLuocDo(DUONG_CLOUD);
    r = await goi(`/v1/listings?kind=sale&market=${TT}&limit=200`);
    assert.equal(r.status, 200, `API1 lược đồ cloud gãy: thiếu block_raw (${r.status})`);
    assert.equal(theoKhoa(r.than.data, A)?.buildingName, null, "API1 sai giá trị buildingName ở tin A (thiếu block_raw)");
    assert.equal(theoKhoa(r.than.data, A)?.streetName, "Nguyễn Trãi");
  } finally {
    await datLuocDo("public");
  }
});

test("API1-AC-5 lớp L2", async () => {
  assert.equal(lopCuaRoute("GET", "/v1/listings"), "L2");
  assert.equal(lopCuaRoute("GET", "/v1/listings/:listingKey"), "L2");
  const doc = (await (await app.request("/openapi.json")).json()) as any;
  assert.equal(doc.paths?.["/v1/listings"]?.["x-data-layer"], "L2");
  assert.equal(doc.paths?.["/v1/listings/{listingKey}"]?.["x-data-layer"], "L2");
  // Soát trên ba nguồn thật — hợp đồng, schema openapi, phần tử API trả — không trên hằng của test.
  const LIEN_HE = /seller|agent|phone|contact|listAgent/i;
  const soatLienHe = (ten: string, khoa: readonly string[]) => khoa.filter((k) => LIEN_HE.test(k)).map((k) => `${ten}:${k}`);
  const d = theoKhoa((await goi(`/v1/listings?kind=sale&market=${TT}&limit=200`)).than.data, A);
  assert.ok(d, "API1 thiếu tin A");
  // PB18 (GS phán lối A, 05/12): schema openapi khai khối `listAgent` chỉ khoá lớp L3 nhận — miễn ĐÚNG khoá đó ở nguồn openapi,
  // mọi khoá liên hệ khác vẫn bị cấm. Lúc chạy, khoá thiếu L3 không nhận khối: ca PB18-AC-2 (lien-he-nguoi-ban.test.ts) giữ.
  const MIEN_L3 = "listAgent";
  const nguon: [string, readonly string[]][] = [
    ["LISTING_KEYS", LISTING_KEYS.map((x) => x.key)],
    ["openapi", Object.keys(doc.components?.schemas?.Listing?.properties ?? {}).filter((k) => k !== MIEN_L3)],
    ["phần tử", Object.keys(d)],
  ];
  assert.match(String(doc.components?.schemas?.Listing?.properties?.[MIEN_L3]?.description ?? ""), /L3/,
    "API1 khối listAgent trong openapi không ghi rõ chỉ lớp L3");
  assert.deepEqual(nguon.flatMap(([t, k]) => soatLienHe(t, k)), [], "API1 Listing (L2) mang khoá liên hệ người bán");
  // Đối chứng dương: một khoá liên hệ cấy vào bản chép của từng nguồn bị gọi tên.
  assert.deepEqual(nguon.flatMap(([t, k]) => soatLienHe(t, [...k, "sellerPhone"])), nguon.map(([t]) => `${t}:sellerPhone`));
});
