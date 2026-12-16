/**
 * DN4 (danh-ba-len-cloud) AC-11, AC-12 — `/v1/projects` (danh bạ dự án) trên DB «giống cloud»: chỉ có bảng chiếu cùng
 * asset_nodes, areas, project_public_profiles dạng BẢNG trong lược đồ dn4_<pid>; bảng gốc không thấy được.
 *
 * Chạy: bash db/db-thu.sh oneinvest_suite_dn4p --chay sh -c 'cd data-api && node --import tsx --test test/projects.test.ts'
 * Bốn dự án cấy thẳng vào bản chép (như bảng trên cloud): A có hồ sơ + toà gắn thẳng nút dự án, B chỉ có toà dưới phân khu,
 * C chỉ có hồ sơ, D không hồ sơ không toà. Thông điệp ghim «DN4-AC-n …».
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const url0 = process.env.DATABASE_URL ?? "";
const tenDb = url0.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`DN4 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

const { datKhoaThu, dungDbBanChieu } = await import("./ban-chieu-db.js");
datKhoaThu();
// Danh sách bảng từ tệp hợp đồng KHÔNG import client: pool phải mở trên URL của lược đồ bản chiếu.
const { BANG_PROJECTS, BANG_PROPERTIES } = await import("../src/contract/ban-chieu.js");
const db = await dungDbBanChieu([...new Set<string>([...BANG_PROPERTIES, ...BANG_PROJECTS])]);
process.env.DATABASE_URL = db.url;

const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { hmacMa, xoaBoNhoProperty } = await import("../src/routes/properties.js");
const { PROJECT_KEY_NAMES } = await import("../src/contract/project.js");

// ── Cấy vào bản chép (search_path chỉ là lược đồ thử) ───────────────────────────────────────────────────────────────
const HAT = String(process.pid).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const goc = 8_000_000_000_000 + Number(HAT) * 100;
const A = goc + 1, B = goc + 2, C = goc + 3, D = goc + 4, PK_A = goc + 11, PK_B = goc + 12;
const PHUONG = `vn-dn4p-phuong-${HAT}`;
const TEN = { A: `DN4P Đảo Sen ${HAT}`, B: `DN4P Bến Nghé ${HAT}`, C: `DN4P Cây Si ${HAT}`, D: `DN4P Dừa ${HAT}` };
const BI_DANH_A = `DN4P Lotus Isle ${HAT}`;
const MA_NGUON = `DN4P-MA-DU-AN-${HAT}`;
const toaKey = (n: number) => `bld_01DN4P${HAT}${String(n).padStart(15, "0")}`;
let toaThem = 0;

async function themToa(n: number, nut: number) {
  await pool.query(
    `INSERT INTO registry_buildings (building_key, universal_property_id, region_node_id, building_name, iso_region, catalog_tier)
     VALUES ($1, $2, $3, $4, 'VN-HN', 'xac_minh')`,
    [toaKey(n), `urn:vnre:upi:1:VN:VN-HN:${toaKey(n)}`, nut, `Toà ${n}`],
  );
}

await pool.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'submarket', $2, 'vn')`, [PHUONG, `DN4P Phường ${HAT}`]);
for (const [id, ten, slug, cha, loai, biDanh] of [
  [A, TEN.A, `dn4p-a-${HAT}`, null, "project", [BI_DANH_A]],
  [B, TEN.B, `dn4p-b-${HAT}`, null, "project", []],
  [C, TEN.C, `dn4p-c-${HAT}`, null, "project", []],
  [D, TEN.D, `dn4p-d-${HAT}`, null, "project", []],
  [PK_A, `DN4P Phân khu A ${HAT}`, `dn4p-pka-${HAT}`, A, "subzone", []],
  [PK_B, `DN4P Phân khu B ${HAT}`, `dn4p-pkb-${HAT}`, B, "subzone", []],
] as const) {
  await pool.query(
    `INSERT INTO asset_nodes (id, node_type, name, slug, parent_id, aliases, area_ids, meta, catalog_tier)
     VALUES ($1, $2, $3, $4, $5, $6, ARRAY[$7], '{"nguon":"DN4P-META"}'::jsonb, 'xac_minh')`,
    [id, loai, ten, slug, cha, biDanh, PHUONG],
  );
}
await themToa(1, A); // A: toà gắn thẳng nút dự án
await themToa(2, PK_A); // A: thêm một toà dưới phân khu
await themToa(3, PK_B); // B: chỉ toà dưới phân khu
await pool.query(
  `INSERT INTO project_public_profiles (project_node_id, slug, name, ward_area_id, subzone_count, investor, legal_status, project_scale,
     development_status, sales_status, building_count, cdt_price_min_vnd, cdt_price_max_vnd, cdt_price_as_of, inventory_total,
     inventory_available, inventory_as_of, eligibility_basis)
   VALUES ($1, $2, $3, $4, 1, 'CĐT DN4P', 'Sở hữu lâu dài', '12 ha', 'Complete', 'OnSale', 2, 3000000000, 9000000000, '2026-12-01',
     500, 42, '2026-12-02', ARRAY['DN4P-BASIS']),
          ($5, $6, $7, NULL, NULL, NULL, NULL, NULL, NULL, 'OnSale', 0, NULL, NULL, NULL, NULL, NULL, NULL, ARRAY['DN4P-BASIS'])`,
  [A, `dn4p-a-${HAT}`, TEN.A, PHUONG, C, `dn4p-c-${HAT}`, TEN.C],
);
await pool.query(
  // Đúng khuôn dòng view 174 sinh cho mã nút dự án: object_key `node:<id>`, building_key NULL (view thật đo ở E1 ô «mã dự án»).
  `INSERT INTO registry_code_hashes (code_hmac, unit_code_hmac, object_key, building_key) VALUES ($1, NULL, $2, NULL)`,
  [hmacMa(MA_NGUON), `node:${A}`],
);

async function goi(duong: string) {
  const res = await app.request(duong);
  return { status: res.status, than: (await res.json()) as Record<string, any> };
}
const motDuAn = async (id: number) => goi(`/v1/projects/${id}`);
const bangTap = (a: Iterable<string>) => [...new Set(a)].sort();

before(() => xoaBoNhoProperty());
after(async () => {
  await pool.end();
  await db.don();
});

test("DN4-AC-11/goc-vang: DB thử không thấy bảng gốc", async () => {
  const { rows } = await pool.query(
    `SELECT t FROM unnest($1::text[]) t WHERE to_regclass(t) IS NOT NULL`,
    [["buildings", "units", "registry_aliases", "field_assertions"]],
  );
  assert.deepEqual(rows, [], `DN4-AC-11 bảng gốc thấy được: ${rows.map((r) => r.t).join(", ")}`);
});

test("DN4-AC-11/tim: q gập dấu, hoa thường, bí danh; phân trang đúng meta.total", async () => {
  for (const q of [TEN.A, `dn4p dao sen ${HAT}`, `  DN4P ĐẢO SEN ${HAT} `, `lotus isle ${HAT}`]) {
    const r = await goi(`/v1/projects?q=${encodeURIComponent(q)}`);
    assert.equal(r.status, 200, `DN4-AC-11 tìm «${q}» ${r.status}`);
    assert.deepEqual(r.than.data.map((d: any) => d.projectId), [A], `DN4-AC-11 tìm «${q}» không ra đúng dự án A`);
  }
  const tron = await goi(`/v1/projects?q=dn4p&limit=100`);
  const ids = tron.than.data.map((d: any) => d.projectId);
  assert.deepEqual(bangTap(ids.map(String)), bangTap([A, B, C].map(String)), "DN4-AC-11 tập dự án phải là A, B, C (D không hồ sơ không toà)");
  assert.equal(tron.than.meta.total, 3);
  const trang = await goi(`/v1/projects?q=dn4p&limit=1&offset=1`);
  assert.deepEqual(trang.than.meta, { total: 3, limit: 1, offset: 1 }, "DN4-AC-11 meta phân trang");
  assert.deepEqual(trang.than.data.map((d: any) => d.projectId), [ids[1]], "DN4-AC-11 trang 2 cỡ 1 lệch thứ tự danh sách");
  const khong = await goi(`/v1/projects?q=${encodeURIComponent(`khong-co-du-an-nay-${HAT}`)}`);
  assert.deepEqual([khong.status, khong.than.meta.total], [200, 0]);
});

test("DN4-AC-11/mot: trường hồ sơ khi có hồ sơ, null khi chỉ có toà; ngoài tập → 404", async () => {
  const a = await motDuAn(A);
  assert.equal(a.status, 200, `DN4-AC-11 dự án A ${a.status} ${JSON.stringify(a.than)}`);
  assert.deepEqual(a.than.data, {
    projectId: A, subdivisionName: TEN.A, slug: `dn4p-a-${HAT}`, city: `DN4P Phường ${HAT}`, buildingCount: 2, subzoneCount: 1,
    builderName: "CĐT DN4P", legalStatus: "Sở hữu lâu dài", projectScale: "12 ha", developmentStatus: "Complete", salesStatus: "OnSale",
    builderPriceMinVnd: 3000000000, builderPriceMaxVnd: 9000000000, builderPriceAsOf: "2026-12-01",
    inventoryTotal: 500, inventoryAvailable: 42, inventoryAsOf: "2026-12-02",
  }, "DN4-AC-11 phần tử dự án A lệch");
  const b = await motDuAn(B);
  assert.equal(b.status, 200);
  assert.equal(b.than.data.buildingCount, 1, "DN4-AC-11 dự án chỉ có toà dưới phân khu phải đếm toà");
  assert.equal(b.than.data.city, `DN4P Phường ${HAT}`, "DN4-AC-11 phường từ area_ids khi không hồ sơ");
  for (const k of PROJECT_KEY_NAMES.filter((k) => !["projectId", "subdivisionName", "slug", "city", "buildingCount"].includes(k))) {
    assert.equal(b.than.data[k], null, `DN4-AC-11 dự án không hồ sơ: ${k} phải null`);
  }
  const c = await motDuAn(C);
  assert.deepEqual([c.status, c.than.data.buildingCount, c.than.data.salesStatus], [200, 0, "OnSale"], "DN4-AC-11 dự án chỉ có hồ sơ");
  for (const [duong, ma] of [[`/v1/projects/${D}`, "NOT_FOUND"], [`/v1/projects/${PK_A}`, "NOT_FOUND"], ["/v1/projects/abc", "NOT_FOUND"]]) {
    const r = await goi(duong);
    assert.deepEqual([r.status, r.than.error?.code], [404, ma], `DN4-AC-11 ${duong} phải 404`);
  }
});

test("DN4-AC-11/khong-lo: khoá đúng PROJECT_KEYS, không bí danh, meta nút, nguồn, căn cứ", async () => {
  const lech: string[] = [];
  const tra = [await goi(`/v1/projects?q=dn4p`), await motDuAn(A), await motDuAn(B), await motDuAn(C)];
  for (const r of tra) {
    const ds = Array.isArray(r.than.data) ? r.than.data : [r.than.data];
    for (const d of ds) if (JSON.stringify(bangTap(Object.keys(d))) !== JSON.stringify(bangTap(PROJECT_KEY_NAMES))) lech.push(`khoá lệch ${Object.keys(d)}`);
    const chu = JSON.stringify(r.than);
    for (const cam of ['"aliases"', '"nguon"', '"eligibility_basis"', '"eligibilityBasis"', "DN4P-META", "DN4P-BASIS", BI_DANH_A]) {
      if (chu.includes(cam)) lech.push(`thân trả lời chứa ${cam}`);
    }
    if (!Array.isArray(r.than.data) && "meta" in r.than) lech.push("chi tiết dự án có khoá meta");
    for (const d of ds) if ("meta" in d) lech.push("phần tử có khoá meta");
  }
  assert.deepEqual(lech, [], `DN4-AC-11 lộ:\n${lech.join("\n")}`);
});

test("DN4-AC-11/ma-nguon: mã nguồn làm q hay mã dự án → 400", async () => {
  for (const duong of [
    `/v1/projects?q=${encodeURIComponent(MA_NGUON)}`,
    `/v1/projects?q=${encodeURIComponent(`  ${MA_NGUON.toLowerCase()} `)}`,
    `/v1/projects/${encodeURIComponent(MA_NGUON)}`,
  ]) {
    const r = await goi(duong);
    assert.deepEqual([r.status, r.than.error?.code], [400, "SOURCE_CODE_NOT_ACCEPTED"], `DN4-AC-11 ${duong} phải 400`);
  }
});

test("DN4-AC-11/id-thang-ma: mã nguồn trùng chữ với projectId của danh bạ → dự án vẫn trả 200; số không phải dự án → 400", async () => {
  // Mã dự án của nguồn là dãy số trùng id nút A (view 174 đưa mã nút vào registry_code_hashes), và một dãy số không là dự án nào.
  const SO_LA = String(goc + 99);
  await pool.query(
    `INSERT INTO registry_code_hashes (code_hmac, unit_code_hmac, object_key, building_key) VALUES ($1, NULL, $2, NULL), ($3, NULL, $2, NULL)`,
    [hmacMa(String(A)), `node:${B}`, hmacMa(SO_LA)],
  );
  xoaBoNhoProperty();
  const r = await motDuAn(A);
  assert.equal(r.status, 200, `DN4-AC-11 projectId ${A} trùng mã nguồn mà bị ${r.status} ${r.than.error?.code}`);
  assert.equal(r.than.data.projectId, A);
  const la = await goi(`/v1/projects/${SO_LA}`);
  assert.deepEqual([la.status, la.than.error?.code], [400, "SOURCE_CODE_NOT_ACCEPTED"], "DN4-AC-11 mã số không phải dự án phải 400");
  const ds = await goi(`/v1/properties?project=${A}`);
  assert.equal(ds.status, 200, `DN4-AC-11 ?project=${A} trùng mã nguồn mà bị ${ds.status}`);
});

test("DN4-AC-11/so-tran: mã dự án số trần 1–4 chữ số không chặn q, projectId; cùng số là mã toà thì vẫn chặn", async () => {
  // Chọn một số 4 chữ số chưa có dòng băm nào trong bản chiếu (bản chép có mã thật), gắn nó làm mã nút dự án B (khuôn dòng view 174).
  let so = "";
  for (let i = 0; i < 50 && !so; i++) {
    const thu = String(1000 + ((Number(HAT) + i * 7919) % 9000));
    const { rows } = await pool.query(`SELECT 1 FROM registry_code_hashes WHERE code_hmac = $1`, [hmacMa(thu)]);
    if (rows.length === 0) so = thu;
  }
  assert.ok(so, "DN4-AC-11 tiền đề: không tìm được số 4 chữ số chưa là mã nào");
  await pool.query(`INSERT INTO registry_code_hashes (code_hmac, unit_code_hmac, object_key, building_key) VALUES ($1, NULL, $2, NULL)`,
    [hmacMa(so), `node:${B}`]);
  xoaBoNhoProperty();
  const q = await goi(`/v1/projects?q=${so}`);
  assert.equal(q.status, 200, `DN4-AC-11 q=${so} (mã dự án số trần) bị ${q.status} ${q.than.error?.code}`);
  const id = await goi(`/v1/projects/${so}`);
  assert.deepEqual([id.status, id.than.error?.code], [404, "NOT_FOUND"], `DN4-AC-11 /v1/projects/${so} phải 404 (không phải mã bị chặn)`);
  // Đối chứng: cùng số là mã nguồn của một toà → q vẫn 400 (số trần chỉ thoát khỏi mã của nút, không thoát mã toà, căn).
  await pool.query(`INSERT INTO registry_code_hashes (code_hmac, unit_code_hmac, object_key, building_key) VALUES ($1, NULL, $2, $2)`,
    [hmacMa(so), toaKey(1)]);
  const toa = await goi(`/v1/projects?q=${so}`);
  assert.deepEqual([toa.status, toa.than.error?.code], [400, "SOURCE_CODE_NOT_ACCEPTED"], "DN4-AC-11 đối chứng: số trần là mã toà phải 400");
});

test("DN4-AC-11/thieu-bang: vắng project_public_profiles → 503", async () => {
  await pool.query(`ALTER TABLE project_public_profiles RENAME TO dn4p_tam`);
  xoaBoNhoProperty();
  try {
    const r = await goi(`/v1/projects?q=dn4p`);
    assert.deepEqual([r.status, r.than.error?.code], [503, "DIRECTORY_UNAVAILABLE"], "DN4-AC-11 thiếu bảng hồ sơ phải 503");
  } finally {
    await pool.query(`ALTER TABLE dn4p_tam RENAME TO project_public_profiles`);
    xoaBoNhoProperty();
  }
});

/** Mọi dự án của /v1/projects (trang qua hết). */
async function moiDuAn(): Promise<any[]> {
  const ra: any[] = [];
  for (let offset = 0; ; offset += 100) {
    const r = await goi(`/v1/projects?limit=100&offset=${offset}`);
    assert.equal(r.status, 200);
    ra.push(...r.than.data);
    if (offset + 100 >= r.than.meta.total) return ra;
  }
}

test("DN4-AC-12/khop: buildingCount = meta.total của /v1/properties; mọi dự án có toà đều có mặt", async () => {
  const ds = await moiDuAn();
  const lech: string[] = [];
  for (const d of ds) {
    const p = await goi(`/v1/properties?project=${d.projectId}&limit=1`);
    if (p.status !== 200 || p.than.meta?.total !== d.buildingCount) lech.push(`${d.projectId}: buildingCount ${d.buildingCount} ≠ ${p.status} ${p.than.meta?.total}`);
  }
  const { rows } = await pool.query(
    `SELECT DISTINCT CASE WHEN n.node_type = 'project' THEN n.id ELSE n.parent_id END AS du_an
       FROM registry_buildings b JOIN asset_nodes n ON n.id = b.region_node_id
       JOIN asset_nodes p ON p.id = CASE WHEN n.node_type = 'project' THEN n.id ELSE n.parent_id END AND p.node_type = 'project'
      WHERE n.node_type IN ('project', 'subzone')`,
  );
  const co = new Set(ds.map((d) => Number(d.projectId)));
  for (const r of rows) if (!co.has(Number(r.du_an))) lech.push(`dự án có toà mà vắng /v1/projects: ${r.du_an}`);
  assert.ok(rows.some((r) => Number(r.du_an) === B), "DN4-AC-12 đối chứng: B phải nằm trong tập dự án có toà");
  assert.deepEqual(lech, [], `DN4-AC-12 lệch:\n${lech.join("\n")}`);
});

test("DN4-AC-12/cay-toa: thêm toà dưới phân khu của A → buildingCount và meta.total cùng tăng 1", async () => {
  const truoc = (await motDuAn(A)).than.data.buildingCount;
  await themToa(9 + toaThem++, PK_A);
  xoaBoNhoProperty();
  const sau = (await motDuAn(A)).than.data.buildingCount;
  const p = await goi(`/v1/properties?project=${A}`);
  assert.deepEqual([sau, p.than.meta.total], [truoc + 1, truoc + 1], "DN4-AC-12 toà mới không vào cả hai đường");
});
