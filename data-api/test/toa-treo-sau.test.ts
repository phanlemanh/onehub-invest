/**
 * PB42 (du-an-cho-toa-treo-sau) AC-1, AC-2, AC-3, AC-4, AC-6 — `/v1/properties` gán dự án gần toà nhất (L11) cho toà treo sâu, trên DB
 * «giống cloud» (bản chiếu + asset_nodes, như properties-ban-chieu.test.ts); và khớp với sổ dự án của pipeline (`PB42-hai-duong/`).
 *
 * Chạy (M5, DB của riêng lượt): bash _acceptance/du-an-cho-toa-treo-sau/rang/chay.sh api | hai-duong
 * Cây cấy (mỗi lượt một hạt):
 *   X (project) ── T_thang
 *    ├─ PK (subzone) ── T_pk
 *    │   └─ CUM (subzone) ── T_cum (+ một căn active)
 *    ├─ B (building, L1 — hàng DA8) ── T_bld
 *    └─ Y (project, dự án con) ── T_y
 *   Z (project) ← 9 subzone ← S0 ── T_sau10 (dự án ở đúng bước 10: còn nhận)
 *   W (project) ← 10 subzone ← S0' ── T_sau11 (dự án ở bước 11: quá sâu)
 *   H (subzone, không cha) ── T_het          V1 ⇄ V2 (subzone, vòng) ── T_vong
 * Thông điệp ghim «PB42-AC-n …».
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import pg from "pg";

const url0 = process.env.DATABASE_URL ?? "";
const tenDb = url0.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`PB42 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

const { congBoSoDuAn, datKhoaThu, dungDbBanChieu } = await import("./ban-chieu-db.js");
const { chayLuatCu } = await import("./luat-du-an-cu.js");
datKhoaThu();
const urlGoc = process.env.DATABASE_URL!;

// ── Cấy cây và toà vào bảng gốc ─────────────────────────────────────────────────────────────────────────────────────
const HAT = String(process.pid).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const khoa = (loai: string, n: number) => `${loai}_01PB42${HAT}${String(n).padStart(15, "0")}`;
const upi = (k: string) => `urn:vnre:upi:1:VN:VN-HN:${k}`;
const TOA = {
  thang: khoa("bld", 1), pk: khoa("bld", 2), cum: khoa("bld", 3), bld: khoa("bld", 4), y: khoa("bld", 5),
  sau10: khoa("bld", 6), sau11: khoa("bld", 7), het: khoa("bld", 8), vong: khoa("bld", 9),
} as const;
const CAN_CUM = khoa("unt", 1);
const TEN = { x: `PB42 Dự Án X ${HAT}`, y: `PB42 Dự Án Con Y ${HAT}`, z: `PB42 Dự Án Z ${HAT}`, pk: `PB42 Phân Khu ${HAT}`, cum: `PB42 Cụm ${HAT}` };

const g = new pg.Client({ connectionString: urlGoc });
await g.connect();
let soNut = 0;
async function nut(loai: "project" | "subzone" | "building", ten: string, cha: number | null): Promise<number> {
  soNut += 1;
  const { rows } = await g.query(
    `INSERT INTO asset_nodes (node_type, name, slug, parent_id, catalog_tier) VALUES ($1, $2, $3, $4, 'xac_minh') RETURNING id`,
    [loai, ten, `pb42-${HAT}-${soNut}`, cha],
  );
  return Number(rows[0].id);
}
async function chuoi(dinh: number, soSubzone: number): Promise<number> {
  let cha = dinh;
  for (let i = 0; i < soSubzone; i += 1) cha = await nut("subzone", `PB42 Tầng ${HAT}-${dinh}-${i}`, cha);
  return cha; // nút vùng của toà (bước 0)
}
const X = await nut("project", TEN.x, null);
const PK = await nut("subzone", TEN.pk, X);
const CUM = await nut("subzone", TEN.cum, PK);
const B = await nut("building", `PB42 Nút Building ${HAT}`, X);
const Y = await nut("project", TEN.y, X);
const Z = await nut("project", TEN.z, null);
const W = await nut("project", `PB42 Dự Án W ${HAT}`, null);
const S10 = await chuoi(Z, 10); // 10 subzone: nút vùng ở bước 0, Z ở bước 10
const S11 = await chuoi(W, 11); // 11 subzone: W ở bước 11
const H = await nut("subzone", `PB42 Hết Nút ${HAT}`, null);
const V1 = await nut("subzone", `PB42 Vòng 1 ${HAT}`, null);
const V2 = await nut("subzone", `PB42 Vòng 2 ${HAT}`, V1);
await g.query(`UPDATE asset_nodes SET parent_id = $1 WHERE id = $2`, [V2, V1]);
const NUT_TOA: Record<keyof typeof TOA, number> = { thang: X, pk: PK, cum: CUM, bld: B, y: Y, sau10: S10, sau11: S11, het: H, vong: V1 };
for (const [ten, k] of Object.entries(TOA) as [keyof typeof TOA, string][]) {
  await g.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
    [k, NUT_TOA[ten], upi(k)]);
}
await g.query(`INSERT INTO units (unit_key, building_key, floor, sub_id, catalog_tier) VALUES ($1, $2, '9', $1, 'xac_minh')`, [CAN_CUM, TOA.cum]);
await g.end();

// ── Bản chiếu, rồi mới import client ────────────────────────────────────────────────────────────────────────────────
const { BANG_PROJECTS, BANG_PROPERTIES } = await import("../src/contract/ban-chieu.js");
const db = await dungDbBanChieu([...new Set<string>([...BANG_PROPERTIES, ...BANG_PROJECTS])], urlGoc);
process.env.DATABASE_URL = db.url;
const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { xoaBoNhoProperty } = await import("../src/routes/properties.js");

async function goi(duong: string) {
  const res = await app.request(duong);
  return { status: res.status, than: (await res.json()) as Record<string, any> };
}
async function phanTu(k: string) {
  const r = await goi(`/v1/properties/${encodeURIComponent(upi(k))}`);
  assert.equal(r.status, 200, `PB42 toà ${k} trả ${r.status} ${JSON.stringify(r.than)}`);
  return r.than.data as { projectId: number | null; subdivisionName: string | null; complexName: string | null };
}
async function toaCua(duAn: number): Promise<string[]> {
  const r = await goi(`/v1/properties?project=${duAn}&limit=100`);
  assert.equal(r.status, 200, `PB42 ?project=${duAn} trả ${r.status} ${JSON.stringify(r.than)}`);
  return (r.than.data as { buildingKey: string }[]).map((d) => d.buildingKey).sort();
}
const ba = (p: { projectId: unknown; subdivisionName: unknown; complexName: unknown }) =>
  ({ projectId: p.projectId, subdivisionName: p.subdivisionName, complexName: p.complexName });

before(() => xoaBoNhoProperty());
after(async () => {
  await pool.end();
  await db.don();
});

test("PB42-api/cum-upi: toà ở cụm có dự án tổ tiên, complexName là phân khu chứa cụm", async () => {
  assert.deepEqual(ba(await phanTu(TOA.cum)), { projectId: X, subdivisionName: TEN.x, complexName: TEN.pk },
    "PB42-AC-1 toà ở cụm theo UPI phải mang dự án X và tên phân khu, không phải tên cụm");
});

test("PB42-api/cum-project: toà ở cụm trong ?project=X mang cùng ba trường", async () => {
  const r = await goi(`/v1/properties?project=${X}&limit=100`);
  const d = (r.than.data as any[]).find((e) => e.buildingKey === TOA.cum);
  assert.ok(d, "PB42-AC-1 ?project=X không có toà ở cụm");
  assert.deepEqual(ba(d), { projectId: X, subdivisionName: TEN.x, complexName: TEN.pk }, "PB42-AC-1 ba trường lệch theo ?project=");
});

test("PB42-api/cum-can: căn của toà ở cụm mang cùng ba trường", async () => {
  const r = await goi(`/v1/properties/${encodeURIComponent(upi(TOA.cum))}/units/${CAN_CUM}`);
  assert.equal(r.status, 200, `PB42-AC-1 căn ${r.status} ${JSON.stringify(r.than)}`);
  assert.deepEqual(ba(r.than.data), { projectId: X, subdivisionName: TEN.x, complexName: TEN.pk }, "PB42-AC-1 ba trường lệch theo căn");
});

test("PB42-api/building: toà ở nút loại building có dự án cha, complexName rỗng", async () => {
  assert.deepEqual(ba(await phanTu(TOA.bld)), { projectId: X, subdivisionName: TEN.x, complexName: null },
    "PB42-AC-2 toà ở nút building phải mang dự án X, không có phân khu");
});

test("PB42-api/loc-cha: ?project=X trả bốn nhóm toà, không toà của dự án con", async () => {
  assert.deepEqual(await toaCua(X), [TOA.thang, TOA.pk, TOA.cum, TOA.bld].sort(),
    "PB42-AC-3 ?project=X phải đúng toà thẳng, phân khu, cụm, nút building — không toà của Y");
});

test("PB42-api/loc-con: ?project=Y trả đúng toà của dự án con", async () => {
  assert.deepEqual(await toaCua(Y), [TOA.y], "PB42-AC-3 ?project=Y phải đúng toà của Y");
  assert.deepEqual(ba(await phanTu(TOA.y)), { projectId: Y, subdivisionName: TEN.y, complexName: null },
    "PB42-AC-3 toà của dự án con mang dự án con (gần nhất), không dự án cha");
});

test("PB42-api/tong: tổng toà qua mọi ?project= bằng số toà có projectId", async () => {
  const coDuAn: string[] = [];
  for (const k of Object.values(TOA)) if ((await phanTu(k)).projectId != null) coDuAn.push(k);
  const quaLoc = [...(await toaCua(X)), ...(await toaCua(Y)), ...(await toaCua(Z))].sort();
  assert.deepEqual(quaLoc, coDuAn.sort(), `PB42-AC-3 tổng qua ?project= ${quaLoc.length} ≠ số toà có projectId ${coDuAn.length}`);
});

test("PB42-api/hoi-quy: toà treo thẳng và ở phân khu con trực tiếp y như trước", async () => {
  assert.deepEqual(ba(await phanTu(TOA.thang)), { projectId: X, subdivisionName: TEN.x, complexName: null }, "PB42-AC-4 toà treo thẳng đổi");
  assert.deepEqual(ba(await phanTu(TOA.pk)), { projectId: X, subdivisionName: TEN.x, complexName: TEN.pk }, "PB42-AC-4 toà ở phân khu đổi");
});

test("PB42-api/bien-10-buoc: dự án ở đúng bước 10 còn nhận, bước 11 thì không", async () => {
  const sau10 = await phanTu(TOA.sau10);
  assert.equal(sau10.projectId, Z, "PB42-AC-4 dự án ở bước 10 phải còn nhận (đối chứng dương của ca quá sâu)");
  assert.deepEqual(await toaCua(Z), [TOA.sau10], "PB42-AC-4 ?project=Z phải đúng toà ở bước 10");
  const sau11 = await phanTu(TOA.sau11);
  assert.equal(sau11.projectId, null, "PB42-AC-4 dự án ở bước 11 phải không nhận (quá sâu)");
  assert.equal(sau11.subdivisionName, null);
});

test("PB42-api/cay-hong: hết nút, vòng — projectId rỗng, 200, không treo", async () => {
  for (const [ca, k] of [["het", TOA.het], ["vong", TOA.vong]] as const) {
    assert.deepEqual(ba(await phanTu(k)), { projectId: null, subdivisionName: null, complexName: null },
      `PB42-AC-4 ca ${ca}: không có dự án thì cả ba trường rỗng`);
  }
});

test("PB42-api/chieu-do: luật hai cấp làm mất dự án của toà ở cụm; lấy nút subzone gần nhất thì ra tên cụm", async () => {
  assert.deepEqual(ba(await chayLuatCu(pool, "hai-cap", () => phanTu(TOA.cum))), { projectId: null, subdivisionName: null, complexName: null },
    `PB42-AC-1 luật hai cấp mà toà ở cụm vẫn có dự án, chờ projectId null thay vì ${X}`);
  assert.equal((await chayLuatCu(pool, "subzone-gan", () => phanTu(TOA.cum))).complexName, TEN.cum, "PB42-AC-1 luật subzone gần nhất phải ra tên cụm");
  assert.equal((await phanTu(TOA.cum)).complexName, TEN.pk, "PB42 luật thật phải trở lại sau chiều đỏ");
});

// ── AC-6: hai đường một số ──────────────────────────────────────────────────────────────────────────────────────────────
/** Dự án mà hàm thuần của sổ gán cho từng toà cấy, đọc nút thật từ DB. */
async function duAnTheoSo(): Promise<Map<string, number | null>> {
  const { duAnCuaNut } = await import(new URL("../../pipeline/lam-tuoi-so-du-an.mjs", import.meta.url).href);
  const { rows } = await pool.query("SELECT id::int AS id, node_type, parent_id::int AS parent_id FROM asset_nodes");
  const theoMa = new Map(rows.map((r) => [r.id, r]));
  return new Map((Object.keys(TOA) as (keyof typeof TOA)[]).map((t) => [TOA[t], duAnCuaNut(NUT_TOA[t], theoMa)]));
}
/** Các toà mà hai đường gán khác nhau. */
async function lechTungToa(): Promise<string[]> {
  const lech: string[] = [];
  for (const [k, cho] of await duAnTheoSo()) {
    const co = (await phanTu(k)).projectId;
    if (co !== cho) lech.push(k);
  }
  return lech.sort();
}

test("PB42-hai-duong/khop-tung-toa: dự án của từng toà ở route bằng dự án sổ gán; route theo luật hai cấp thì gọi tên toà lệch", async () => {
  const so = await duAnTheoSo();
  assert.deepEqual([...so.values()], [X, X, X, X, Y, Z, null, null, null], "PB42-AC-6 tiền đề: sáu toà có dự án, ba toà không");
  assert.deepEqual(await lechTungToa(), [], "PB42-AC-6 hai đường gán khác dự án");
  assert.deepEqual(await chayLuatCu(pool, "hai-cap", lechTungToa), [TOA.cum, TOA.bld, TOA.sau10].sort(), "PB42-AC-6 chiều đỏ phải gọi đúng ba toà treo sâu");
});

test("PB42-hai-duong/tong-so: building_count của sổ vừa làm tươi bằng số toà có projectId ở route", async () => {
  await congBoSoDuAn(db.schema, urlGoc);
  xoaBoNhoProperty();
  const { rows } = await pool.query("SELECT project_node_id::int AS id, building_count, unit_count FROM registry_projects WHERE project_node_id = ANY($1) ORDER BY 1", [[X, Y, Z, W]]);
  const theoSo = new Map(rows.map((r) => [r.id, r.building_count]));
  const theoRoute = async () => {
    const dem = new Map<number, number>();
    for (const k of Object.values(TOA)) {
      const id = (await phanTu(k)).projectId;
      if (id !== null) dem.set(id, (dem.get(id) ?? 0) + 1);
    }
    return dem;
  };
  assert.deepEqual(theoSo, new Map([[X, 4], [Y, 1], [Z, 1]]), "PB42-AC-6 sổ đếm sai (W không có toà nên không vào sổ)");
  assert.deepEqual(await theoRoute(), theoSo, "PB42-AC-6 sổ và route đếm khác nhau");
  for (const [id, n] of theoSo) assert.equal((await toaCua(id)).length, n, `PB42-AC-6 ?project=${id} khác building_count`);
  assert.equal(rows.find((r) => r.id === X).unit_count, 1, "PB42-AC-5 căn của toà ở cụm phải vào dự án X");
});
