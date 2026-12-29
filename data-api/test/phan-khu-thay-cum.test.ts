/**
 * DA83 (phan-khu-thay-cum) AC-4, AC-5 — `complexName` chỉ là phân khu có tên riêng, và `/v1/projects` trả số của sổ, trên DB «giống cloud»
 * (bản chiếu + asset_nodes, như toa-treo-sau.test.ts).
 *
 * Chạy (M5, DB của riêng lượt): bash _acceptance/phan-khu-thay-cum/rang/chay.sh api | that
 * Cây cấy, mỗi nút một toà trừ X; tên như dữ liệu thật vì luật xét theo tên:
 *   X (project) ─┬─ The Sapphire ── S1            ── toà «phan-khu», «cum»
 *                ├─ Sapphire 1 (bí danh của S1)    ── «bi-danh»
 *                ├─ TMDV · Parking zone · Nhà để xe · Technopark ── «tmdv», «parking», «de-xe», «technopark»
 *                ├─ R1 (không nằm dưới phân khu nào) ── «r1»        ├─ Khu Cũ (nghỉ) ── «nghi»
 *                └─ Lumiere (building)             ── «building»
 *   Y (project) ── The Sapphire Y ── S1            ── «cum-y» (hai dự án cùng có cụm S1)
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import pg from "pg";

const url0 = process.env.DATABASE_URL ?? "";
const tenDb = url0.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`DA83 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

const { congBoSoDuAn, datKhoaThu, dungDbBanChieu } = await import("./ban-chieu-db.js");
const { tenPhanKhuPB42 } = await import("./luat-du-an-cu.js");
datKhoaThu();
const urlGoc = process.env.DATABASE_URL!;

const HAT = String(process.pid).padStart(5, "0").slice(-5);
const khoa = (n: number) => `bld_01DA83${HAT}${String(n).padStart(15, "0")}`;
const upi = (k: string) => `urn:vnre:upi:1:VN:VN-HN:${k}`;

const g = new pg.Client({ connectionString: urlGoc });
await g.connect();
let soNut = 0;
async function nut(loai: "project" | "subzone" | "building", ten: string, cha: number | null, biDanh: string[] = [], nghi = false): Promise<number> {
  soNut += 1;
  const { rows } = await g.query(
    `INSERT INTO asset_nodes (node_type, name, slug, parent_id, aliases, meta, catalog_tier) VALUES ($1, $2, $3, $4, $5, $6, 'xac_minh') RETURNING id`,
    [loai, ten, `da83-${HAT}-${soNut}`, cha, biDanh, nghi ? { nghi: true } : {}],
  );
  return Number(rows[0].id);
}
const TEN_X = `DA83 Dự Án X ${HAT}`, TEN_Y = `DA83 Dự Án Y ${HAT}`;
const X = await nut("project", TEN_X, null);
const Y = await nut("project", TEN_Y, null);
const SAPPHIRE = await nut("subzone", "The Sapphire", X);
const SAPPHIRE_Y = await nut("subzone", "The Sapphire Y", Y);
/** ca → [nút vùng của toà, dự án, complexName chờ, complexName của câu PB42]. Viết trước khi chạy. */
const CA: Record<string, [number, number, string | null, string | null]> = {
  "phan-khu": [SAPPHIRE, X, "The Sapphire", "The Sapphire"],
  cum: [await nut("subzone", "S1", SAPPHIRE, ["Sapphire 1"]), X, "The Sapphire", "The Sapphire"],
  "bi-danh": [await nut("subzone", "Sapphire 1", X), X, null, "Sapphire 1"],
  tmdv: [await nut("subzone", "TMDV", X), X, null, "TMDV"],
  parking: [await nut("subzone", "Parking zone", X), X, null, "Parking zone"],
  "de-xe": [await nut("subzone", "Nhà để xe", X), X, null, "Nhà để xe"],
  technopark: [await nut("subzone", "Technopark", X), X, null, "Technopark"],
  r1: [await nut("subzone", "R1", X), X, null, "R1"],
  nghi: [await nut("subzone", "Khu Cũ", X, [], true), X, null, "Khu Cũ"],
  building: [await nut("building", "Lumiere", X), X, null, null],
  "cum-y": [await nut("subzone", "S1", SAPPHIRE_Y), Y, "The Sapphire Y", "The Sapphire Y"],
};
const TOA = new Map(Object.keys(CA).map((ca, i) => [ca, khoa(i + 1)]));
for (const [ca, k] of TOA) {
  await g.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
    [k, CA[ca][0], upi(k)]);
}
await g.end();

const { BANG_PROJECTS, BANG_PROPERTIES } = await import("../src/contract/ban-chieu.js");
const db = await dungDbBanChieu([...new Set<string>([...BANG_PROPERTIES, ...BANG_PROJECTS])], urlGoc);
process.env.DATABASE_URL = db.url;
const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { xoaBoNhoProperty } = await import("../src/routes/properties.js");

async function lay(duong: string): Promise<any> {
  const res = await app.request(duong);
  const than = await res.json();
  assert.equal(res.status, 200, `DA83 ${duong} trả ${res.status} ${JSON.stringify(than)}`);
  return than;
}
type Ba = { projectId: number | null; subdivisionName: string | null; complexName: string | null };
const ba = (p: Ba): Ba => ({ projectId: p.projectId, subdivisionName: p.subdivisionName, complexName: p.complexName });
const cho = (ca: string): Ba => ({ projectId: CA[ca][1], subdivisionName: CA[ca][1] === X ? TEN_X : TEN_Y, complexName: CA[ca][2] });
/** Các ca có complexName khác cột chờ của bảng. */
const lechTen = (ten: Map<string, string | null>) =>
  [...TOA].flatMap(([ca, k]) => (ten.get(k) === CA[ca][2] ? [] : [`${ca}: có ${ten.get(k)}, chờ ${CA[ca][2]}`]));

before(() => xoaBoNhoProperty());
after(async () => {
  await pool.end();
  await db.don();
});

test("DA83-api/theo-upi: mười một toà, gọi theo mã toà — loại hàng, R1, nút nghỉ, bí danh cụm ra null; phân khu tên riêng giữ", async () => {
  for (const [ca, k] of TOA) assert.deepEqual(ba((await lay(`/v1/properties/${encodeURIComponent(upi(k))}`)).data), cho(ca), `DA83-AC-5 ca ${ca}`);
});

test("DA83-api/theo-du-an: cùng ba trường khi gọi ?project=, hai dự án cùng có cụm S1 không lẫn", async () => {
  let so = 0;
  for (const da of [X, Y]) {
    for (const d of (await lay(`/v1/properties?project=${da}&limit=100`)).data) {
      const ca = [...TOA].find(([, k]) => k === d.buildingKey)?.[0];
      assert.ok(ca, `DA83 toà lạ ${d.buildingKey}`);
      assert.deepEqual(ba(d), cho(ca), `DA83-AC-5 ca ${ca} theo ?project=`);
      so += 1;
    }
  }
  assert.equal(so, TOA.size, "DA83 ?project= thiếu toà");
});

test("DA83-api/mot-cau: trang nhiều toà đọc nút danh bạ bằng một câu", async () => {
  const { SQL_NUT_DUOI_DU_AN } = await import("../src/lib/du-an-gan-nhat.js");
  const goc = pool.query;
  let soLan = 0;
  (pool as any).query = (cau: unknown, tham?: unknown[]) => {
    if (cau === SQL_NUT_DUOI_DU_AN) soLan += 1;
    return (goc as any).call(pool, cau, tham);
  };
  try {
    assert.equal((await lay(`/v1/properties?project=${X}&limit=100`)).data.length, TOA.size - 1);
  } finally {
    (pool as any).query = goc;
  }
  assert.equal(soLan, 1, "DA83 mỗi toà một câu đọc nút");
});

test("DA83-api/chieu-do: câu của PB42 không qua luật đỏ đúng bảy ca, gọi tên tmdv", async () => {
  const keys = [...TOA.values()];
  const cu = await tenPhanKhuPB42(pool, keys);
  for (const [ca, k] of TOA) assert.equal(cu.get(k), CA[ca][3], `DA83 tiền đề: câu PB42 ở ca ${ca}`);
  const lech = lechTen(cu);
  assert.ok(lech.includes("tmdv: có TMDV, chờ null"), `DA83 chiều đỏ thiếu tmdv: ${lech.join(" · ")}`);
  assert.equal(lech.length, 7, lech.join(" · "));
});

test("DA83-projects/so-thang-ho-so: sổ ghi 13, hồ sơ ghi 25 thì subzoneCount là 13; đọc cột của hồ sơ thì đỏ", async () => {
  await congBoSoDuAn(db.schema, urlGoc);
  await pool.query("UPDATE registry_projects SET subzone_count = 13 WHERE project_node_id = $1", [X]);
  await pool.query("DELETE FROM project_public_profiles WHERE project_node_id = $1", [X]);
  await pool.query("INSERT INTO project_public_profiles (project_node_id, slug, name, subzone_count) VALUES ($1, 'da83-x', $2, 25)", [X, TEN_X]);
  xoaBoNhoProperty();
  const soat = (co: unknown) => (co === 13 ? [] : [`dự án X: có ${co}, chờ 13`]);
  assert.deepEqual(soat((await lay(`/v1/projects/${X}`)).data.subzoneCount), []);
  const goc = pool.query;
  let soLan = 0;
  (pool as any).query = (cau: unknown, tham?: unknown[]) => {
    if (typeof cau !== "string" || !cau.includes("r.subzone_count")) return (goc as any).call(pool, cau, tham);
    soLan += 1;
    return (goc as any).call(pool, cau.replace("r.subzone_count", "p.subzone_count"), tham);
  };
  try {
    xoaBoNhoProperty();
    assert.deepEqual(soat((await lay(`/v1/projects/${X}`)).data.subzoneCount), ["dự án X: có 25, chờ 13"]);
  } finally {
    (pool as any).query = goc;
    xoaBoNhoProperty();
  }
  assert.equal(soLan, 1, "DA83 chiều đỏ không đo gì: route không đọc r.subzone_count");
});
