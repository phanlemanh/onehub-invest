/**
 * DN4 (danh-ba-len-cloud) AC-5, AC-7, AC-9 — `/v1/properties` trên DB «giống cloud»: chỉ có năm bảng chiếu + asset_nodes, areas.
 *
 * Chạy: bash db/db-thu.sh oneinvest_suite_dn4a --chay sh -c 'cd data-api && node --import tsx --test test/properties-ban-chieu.test.ts'
 * Test cấy một dự án riêng vào bảng gốc của DB lượt (view 173 băm bằng khoá thử), chép năm view thành BẢNG trong lược đồ dn4_<pid>
 * rồi chạy route với search_path CHỈ là lược đồ ấy — bảng gốc không thấy được, đúng như cloud. Thông điệp ghim «DN4-AC-n …».
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { after, before, test } from "node:test";
import pg from "pg";

const url0 = process.env.DATABASE_URL ?? "";
const tenDb = url0.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`DN4 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

const { datKhoaThu, dungDbBanChieu } = await import("./ban-chieu-db.js");
datKhoaThu();
const urlGoc = process.env.DATABASE_URL!;

// ── Cấy vào bảng gốc (trước khi chép bản chiếu) ─────────────────────────────────────────────────────────────────────
const HAT = String(process.pid).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const khoa = (loai: string, n: number) => `${loai}_01DN4${HAT}${String(n).padStart(16, "0")}`;
const T1 = khoa("bld", 1);
const C1 = khoa("unt", 1), C2 = khoa("unt", 2), C3 = khoa("unt", 3);
const upi = (k: string) => `urn:vnre:upi:1:VN:VN-HN:${k}`;
const PHUONG = `vn-dn4-phuong-cay-${HAT}`;
const DU_AN = `DN4 Dự Án Cấy ${HAT}`;
const MA = {
  toaS16: `DN4-MA-TOA-${HAT}`,
  toaS09: `DN4S09TOA${HAT}`,
  canS16: `DN4DA${HAT}/DN4C-${HAT}-0912`,
  canS08: `99${HAT}/DN4C-${HAT}-1501`,
  duAnS09: `DN4DUAN${HAT}`,
};
const PHAN_CAN = `DN4C-${HAT}-0912`;
const MOI_MA = Object.values(MA);

let duAnId = 0;
const g = new pg.Client({ connectionString: urlGoc });
await g.connect();
const sqlG = (q: string, p: unknown[] = []) => g.query(q, p);
await sqlG(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'submarket', $2, 'vn')`, [PHUONG, `DN4 Phường ${HAT}`]);
duAnId = Number((await sqlG(
  `INSERT INTO asset_nodes (node_type, name, slug, catalog_tier, area_ids) VALUES ('project', $1, $2, 'xac_minh', ARRAY[$3]) RETURNING id`,
  [DU_AN, `dn4-du-an-${HAT}`, PHUONG])).rows[0].id);
// Mã nguồn của nút dự án (khoá `node:<id>`) — view 174 đưa vào registry_code_hashes, chặn SOURCE_CODE_NOT_ACCEPTED ở ?project=.
await sqlG(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ma_nguon', $2, 'S09', now())`, [`node:${duAnId}`, MA.duAnS09]);
const vung = Number((await sqlG(
  `INSERT INTO asset_nodes (node_type, name, slug, parent_id, catalog_tier, area_ids) VALUES ('subzone', $1, $2, $3, 'xac_minh', ARRAY[$4]) RETURNING id`,
  [`DN4 Phân Khu ${HAT}`, `dn4-pk-${HAT}`, duAnId, PHUONG])).rows[0].id);
await sqlG(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`, [T1, vung, upi(T1)]);
for (const [s, v] of [["S09", "Tháp A"], ["S03", "Tower A"]]) {
  await sqlG(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ten', $2, $3, now())`, [T1, v, s]);
}
await sqlG(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ma_nguon', $2, 'S16', now())`, [T1, MA.toaS16]);
await sqlG(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ma_nguon', $2, 'S09', now())`, [T1, MA.toaS09]);
await sqlG(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) VALUES ($1, $2, '9', $1, 'xac_minh')`, [C1, T1]);
await sqlG(`INSERT INTO units (unit_key, building_key, sub_id, catalog_tier) VALUES ($1, $2, $1, 'xac_minh')`, [C3, T1]);
await sqlG(`INSERT INTO units (unit_key, building_key, sub_id, catalog_tier, status, merged_into) VALUES ($1, $2, $1, 'xac_minh', 'merged', $3)`, [C2, T1, C1]);
await sqlG(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ma_nguon', $2, 'S16', now())`, [C1, MA.canS16]);
await sqlG(`INSERT INTO registry_aliases (object_key, kind, value, source, first_seen) VALUES ($1, 'ma_nguon', $2, 'S08', now())`, [C3, MA.canS08]);
for (const [f, v] of [["living_area", "68.5"], ["bedrooms", "2"], ["bathrooms", "2"], ["property_type", "apartment"]]) {
  await sqlG(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, observed_at)
     VALUES ('Unit', $1, $2, $3, 'fact', 'source_field', now())`, [C1, f, v]);
}
// Một tin đang rao và một tin đã nghỉ cùng gắn T1 ở mức toà — chỉ tin đang rao được đếm.
for (const [id, tt, bai] of [[`dn4-offer-song-${HAT}`, "active", `dn4-post-1-${HAT}`], [`dn4-offer-nghi-${HAT}`, "withdrawn", `dn4-post-2-${HAT}`]]) {
  await sqlG(`INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, confidence, first_seen, last_seen,
       n_reposts, post_ids, source, property_type, offer_status)
     VALUES ($1, 'sale', $2, 5000000000, 70, 71428571, 'high', now(), now(), 1, ARRAY[$3], 'S03', 'apartment', $4)`, [id, PHUONG, bai, tt]);
  await sqlG(`INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, rule_id, observed_at)
     VALUES ('Property', $1, 'universal_property_id', $2, 'observed', 'parser', 'ghep-toa-cot', now())`, [`S03:${bai}`, upi(T1)]);
}
await g.end();

// ── Chép bản chiếu, rồi mới import client với search_path chỉ là lược đồ thử ─────────────────────────────────────────
// Danh sách bảng lấy từ tệp hợp đồng KHÔNG import client — import routes/properties.js ở đây sẽ mở pool trên URL gốc.
const { BANG_PROPERTIES } = await import("../src/contract/ban-chieu.js");
const db = await dungDbBanChieu(BANG_PROPERTIES, urlGoc);
process.env.DATABASE_URL = db.url;
const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { xoaBoNhoProperty } = await import("../src/routes/properties.js");
const { BUILDING_KEY_NAMES, UNIT_KEY_NAMES, LOOKUP_KEY_NAMES } = await import("../src/contract/property.js");

async function goi(duong: string) {
  const res = await app.request(duong);
  const than = (await res.json()) as Record<string, any>;
  return { status: res.status, than };
}
const bangTap = (a: Iterable<string>) => [...new Set(a)].sort();
const toa = `/v1/properties/${encodeURIComponent(upi(T1))}`;
const traQ = (p: string, b: string, u: string) =>
  `/v1/properties/lookup?project=${encodeURIComponent(p)}&building=${encodeURIComponent(b)}&unitNumber=${encodeURIComponent(u)}`;
const BAN_CHIEU = BANG_PROPERTIES.filter((t) => t.startsWith("registry_"));

before(() => xoaBoNhoProperty());
after(async () => {
  await pool.end();
  await db.don();
});

test("DN4-AC-5/goc-vang: DB thử không thấy bảng gốc", async () => {
  const { rows } = await pool.query(
    `SELECT t FROM unnest($1::text[]) t WHERE to_regclass(t) IS NOT NULL`,
    [["buildings", "units", "registry_aliases", "field_assertions", "offer_building"]],
  );
  assert.deepEqual(rows, [], `DN4-AC-5 bảng gốc thấy được: ${rows.map((r) => r.t).join(", ")}`);
});

test("DN4-AC-5/bon-duong: bốn đường 200, khoá đúng hợp đồng", async () => {
  const t = await goi(toa);
  assert.equal(t.status, 200, `DN4-AC-5 toà ${t.status} ${JSON.stringify(t.than)}`);
  assert.deepEqual(bangTap(Object.keys(t.than.data)), bangTap(BUILDING_KEY_NAMES));
  assert.equal(t.than.data.buildingName, "Tháp A");
  // Phường trong DB thật là `submarket` (không có dòng `ward` nào) — city của toà lấy tên phường của nút.
  assert.equal(t.than.data.city, `DN4 Phường ${HAT}`, "DN4-AC-5 city phải là tên phường submarket của nút toà");
  assert.equal(t.than.data.unitCount, 2, "DN4-AC-5 unitCount chỉ đếm căn active");
  const ds = await goi(`/v1/properties?project=${duAnId}`);
  assert.equal(ds.status, 200);
  assert.deepEqual(ds.than.data.map((d: any) => d.buildingKey), [T1]);
  assert.equal(ds.than.meta.total, 1);
  const c = await goi(`${toa}/units/${C1}`);
  assert.equal(c.status, 200);
  assert.deepEqual(bangTap(Object.keys(c.than.data)), bangTap(UNIT_KEY_NAMES));
  assert.equal(c.than.data.livingArea, 68.5);
  assert.equal(c.than.data.propertySubType, "Condominium");
  const gop = await goi(`${toa}/units/${C2}`);
  assert.equal(gop.than.error?.code, "MERGED", "DN4-AC-5 căn gộp phải MERGED");
  const l = await goi(traQ(DU_AN, "Tháp A", PHAN_CAN));
  assert.equal(l.status, 200);
  assert.deepEqual(bangTap(Object.keys(l.than.data[0])), bangTap(LOOKUP_KEY_NAMES));
});

test("DN4-AC-9/so-tin: activeListingCount chỉ đếm tin đang rao", async () => {
  assert.equal((await goi(toa)).than.data.activeListingCount, 1);
});

test("DN4-AC-7/ma-nguon: mã của từng nguồn làm đầu vào → 400, tên thường không 400", async () => {
  const lech: string[] = [];
  for (const [ten, m] of Object.entries(MA)) {
    for (const v of [m, `  ${m.toLowerCase()}  `]) {
      const r = await goi(`/v1/properties?project=${encodeURIComponent(v)}`);
      if (r.than.error?.code !== "SOURCE_CODE_NOT_ACCEPTED") lech.push(`project=${ten}${v === m ? "" : " (thường, cách)"} → ${r.status}`);
    }
  }
  const b = await goi(traQ(DU_AN, MA.toaS16, PHAN_CAN));
  if (b.than.error?.code !== "SOURCE_CODE_NOT_ACCEPTED") lech.push(`building=mã toà → ${b.status}`);
  const u = await goi(traQ(DU_AN, "Tháp A", MA.canS08));
  if (u.than.error?.code !== "SOURCE_CODE_NOT_ACCEPTED") lech.push(`unitNumber=mã căn S08 → ${u.status}`);
  assert.deepEqual(lech, [], `DN4-AC-7 ${lech.join("; ")}`);
  for (const d of [`/v1/properties?project=${encodeURIComponent(DU_AN)}`, traQ(DU_AN, "Tháp A", PHAN_CAN)]) {
    const r = await goi(d);
    assert.notEqual(r.status, 400, `DN4-AC-7 đối chứng dương ${d} bị 400`);
  }
});

test("DN4-AC-7/lookup: tra theo phần số căn (hoa thường, cách hai đầu) và theo tên phụ của toà", async () => {
  for (const [b, u] of [["Tháp A", PHAN_CAN], ["thap a", ` ${PHAN_CAN.toLowerCase()} `], ["Tower A", PHAN_CAN]]) {
    const r = await goi(traQ(DU_AN, b, u));
    assert.equal(r.status, 200, `DN4-AC-7 lookup ${b} / ${u} → ${r.status}`);
    assert.equal(r.than.data[0]?.unitKey, C1, `DN4-AC-7 lookup ${b} / ${u} sai căn`);
  }
});

test("DN4-AC-7/khong-chu-ro: không dòng nào của bản chiếu chứa mã đã cấy", async () => {
  const lo: string[] = [];
  for (const t of BAN_CHIEU) {
    const { rows } = await pool.query(`SELECT * FROM ${t}`);
    const vb = JSON.stringify(rows).toUpperCase();
    for (const [ten, m] of Object.entries(MA)) if (vb.includes(m.toUpperCase())) lo.push(`${t} chứa ${ten}`);
    if (vb.includes(PHAN_CAN.toUpperCase())) lo.push(`${t} chứa phần số căn`);
  }
  assert.deepEqual(lo, [], `DN4-AC-7 mã chữ rõ: ${lo.join(", ")}`);
  const sha = createHash("sha256").update(MA.toaS16.toUpperCase()).digest("hex");
  const { rows } = await pool.query(`SELECT 1 FROM registry_code_hashes WHERE code_hmac = $1`, [sha]);
  assert.equal(rows.length, 0, "DN4-AC-7 cột băm tính lại được bằng sha256 trơn");
  assert.ok(MOI_MA.length === 4);
});

test("DN4-AC-5/khoa-vang: thiếu khoá → 503", async () => {
  const k = process.env.DANH_BA_HMAC_KEY;
  delete process.env.DANH_BA_HMAC_KEY;
  xoaBoNhoProperty();
  try {
    const r = await goi(toa);
    assert.equal(r.status, 503);
    assert.equal(r.than.error?.code, "DIRECTORY_UNAVAILABLE");
  } finally {
    process.env.DANH_BA_HMAC_KEY = k;
    xoaBoNhoProperty();
  }
});

for (const t of BANG_PROPERTIES.filter((x) => x.startsWith("registry_"))) {
  test(`DN4-AC-5/thieu-bang/${t}: vắng bảng → 503`, async () => {
    await pool.query(`ALTER TABLE ${db.schema}.${t} RENAME TO ${t}_dn4_tam`);
    xoaBoNhoProperty();
    try {
      const r = await goi(toa);
      assert.equal(r.status, 503, `DN4-AC-5 vắng ${t} mà ${r.status}`);
      assert.equal(r.than.error?.code, "DIRECTORY_UNAVAILABLE");
    } finally {
      await pool.query(`ALTER TABLE ${db.schema}.${t}_dn4_tam RENAME TO ${t}`);
      xoaBoNhoProperty();
    }
  });
}
