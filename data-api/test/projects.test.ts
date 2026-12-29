/**
 * DN4 (danh-ba-len-cloud) AC-11, AC-12 — `/v1/projects` (danh bạ dự án) trên DB «giống cloud»: chỉ có bảng chiếu cùng
 * asset_nodes, areas, project_public_profiles dạng BẢNG trong lược đồ dn4_<pid>; bảng gốc không thấy được.
 *
 * Chạy: bash db/db-thu.sh oneinvest_suite_dn4p --chay sh -c 'cd data-api && node --import tsx --test test/projects.test.ts'
 * Bốn dự án cấy thẳng vào bản chép (như bảng trên cloud): A có hồ sơ + toà gắn thẳng nút dự án, B chỉ có toà dưới phân khu,
 * C chỉ có hồ sơ, D không hồ sơ không toà. Thông điệp ghim «DN4-AC-n …».
 *
 * PB41 (data-api-du-an-cho-inventory, AC-6, AC-8): route đọc sổ `registry_projects`; mỗi lần cấy xong gọi `congBo()` = bước làm tươi thật
 * của máy thu rồi tráo bảng. Phép so của DN4 giữ nguyên trừ chỗ Mạnh đổi ở Cổng Phạm vi PB41: `alternateNames` (bí danh đã lọc) được
 * trả, `meta` thêm `asOf`, phần tử thêm khoá mới, và `buildingCount` khớp `/v1/properties` sau một lần công bố.
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const url0 = process.env.DATABASE_URL ?? "";
const tenDb = url0.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`DN4 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
delete process.env.DATA_API_KEYS;
process.env.NODE_ENV = "test";

const { congBoSoDuAn, datKhoaThu, dungDbBanChieu } = await import("./ban-chieu-db.js");
datKhoaThu();
// Danh sách bảng từ tệp hợp đồng KHÔNG import client: pool phải mở trên URL của lược đồ bản chiếu.
const { BANG_PROJECTS, BANG_PROPERTIES } = await import("../src/contract/ban-chieu.js");
const db = await dungDbBanChieu([...new Set<string>([...BANG_PROPERTIES, ...BANG_PROJECTS])]);
const urlGoc = process.env.DATABASE_URL!;
process.env.DATABASE_URL = db.url;

const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { hmacMa, xoaBoNhoProperty } = await import("../src/routes/properties.js");
const { PROJECT_KEY_NAMES } = await import("../src/contract/project.js");

// ── Cấy vào bản chép (search_path chỉ là lược đồ thử) ───────────────────────────────────────────────────────────────
const HAT = String(process.pid).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const goc = 2_000_000_000 + Number(HAT) * 100; // trong khoảng integer: bước làm tươi đọc id nút là int
const A = goc + 1, B = goc + 2, C = goc + 3, D = goc + 4, PK_A = goc + 11, PK_B = goc + 12;
const PHUONG = `vn-dn4p-phuong-${HAT}`;
const TEN = { A: `DN4P Đảo Sen ${HAT}`, B: `DN4P Bến Nghé ${HAT}`, C: `DN4P Cây Si ${HAT}`, D: `DN4P Dừa ${HAT}` };
const BI_DANH_A = `DN4P Lotus Isle ${HAT}`;
const MA_NGUON = `DN4P-MA-DU-AN-${HAT}`;
const toaKey = (n: number) => `bld_01DN4P${HAT}${String(n).padStart(15, "0")}`;
let toaThem = 0;

async function themToa(n: number, nut: number, iso = "VN-HN") {
  await pool.query(
    `INSERT INTO registry_buildings (building_key, universal_property_id, region_node_id, building_name, iso_region, catalog_tier)
     VALUES ($1, $2, $3, $4, $5, 'xac_minh')`,
    [toaKey(n), `urn:vnre:upi:1:VN:${iso}:${toaKey(n)}`, nut, `Toà ${n}`, iso],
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
/** Khuôn giờ trả ra: UTC, ISO 8601, có mili giây. */
const GIO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const motDuAn = async (id: number) => goi(`/v1/projects/${id}`);
const bangTap = (a: Iterable<string>) => [...new Set(a)].sort();

/** Một lần công bố: làm tươi sổ từ dữ liệu vừa cấy, tráo bảng, bỏ đệm của route. */
async function congBo() {
  await congBoSoDuAn(db.schema, urlGoc);
  xoaBoNhoProperty();
}

before(congBo);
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
  const { asOf, ...metaTrang } = trang.than.meta;
  assert.deepEqual(metaTrang, { total: 3, limit: 1, offset: 1 }, "DN4-AC-11 meta phân trang");
  assert.match(asOf, GIO, "PB41 meta.asOf phải là giờ UTC có mili giây");
  assert.deepEqual(trang.than.data.map((d: any) => d.projectId), [ids[1]], "DN4-AC-11 trang 2 cỡ 1 lệch thứ tự danh sách");
  const khong = await goi(`/v1/projects?q=${encodeURIComponent(`khong-co-du-an-nay-${HAT}`)}`);
  assert.deepEqual([khong.status, khong.than.meta.total], [200, 0]);
});

test("DN4-AC-11/mot: trường hồ sơ khi có hồ sơ, null khi chỉ có toà; ngoài tập → 404", async () => {
  const a = await motDuAn(A);
  assert.equal(a.status, 200, `DN4-AC-11 dự án A ${a.status} ${JSON.stringify(a.than)}`);
  const { modificationTimestamp, ...conLai } = a.than.data;
  assert.match(modificationTimestamp, GIO);
  assert.deepEqual(conLai, {
    alternateNames: [BI_DANH_A], stateOrProvince: "VN-HN", unitCount: 0, catalogTier: "xac_minh", status: "active", mergedInto: null,
    projectId: A, subdivisionName: TEN.A, slug: `dn4p-a-${HAT}`, city: `DN4P Phường ${HAT}`, buildingCount: 2, subzoneCount: 1,
    builderName: "CĐT DN4P", legalStatus: "Sở hữu lâu dài", projectScale: "12 ha", developmentStatus: "Complete", salesStatus: "OnSale",
    builderPriceMinVnd: 3000000000, builderPriceMaxVnd: 9000000000, builderPriceAsOf: "2026-12-01",
    inventoryTotal: 500, inventoryAvailable: 42, inventoryAsOf: "2026-12-02",
  }, "DN4-AC-11 phần tử dự án A lệch");
  const b = await motDuAn(B);
  assert.equal(b.status, 200);
  assert.equal(b.than.data.buildingCount, 1, "DN4-AC-11 dự án chỉ có toà dưới phân khu phải đếm toà");
  assert.equal(b.than.data.city, `DN4P Phường ${HAT}`, "DN4-AC-11 phường từ area_ids khi không hồ sơ");
  assert.equal(b.than.data.subzoneCount, 1, "DA83 dự án không hồ sơ vẫn đếm phân khu có tên riêng từ danh bạ");
  for (const k of PROJECT_KEY_NAMES.filter((k) => ![
    "projectId", "subdivisionName", "slug", "city", "buildingCount", "subzoneCount",
    "alternateNames", "stateOrProvince", "unitCount", "catalogTier", "status", "modificationTimestamp",
  ].includes(k))) {
    assert.equal(b.than.data[k], null, `DN4-AC-11 dự án không hồ sơ: ${k} phải null`);
  }
  const c = await motDuAn(C);
  assert.deepEqual([c.status, c.than.data.buildingCount, c.than.data.salesStatus], [200, 0, "OnSale"], "DN4-AC-11 dự án chỉ có hồ sơ");
  for (const [duong, ma] of [[`/v1/projects/${D}`, "NOT_FOUND"], [`/v1/projects/${PK_A}`, "NOT_FOUND"], ["/v1/projects/abc", "NOT_FOUND"]]) {
    const r = await goi(duong);
    assert.deepEqual([r.status, r.than.error?.code], [404, ma], `DN4-AC-11 ${duong} phải 404`);
  }
});

test("DN4-AC-11/khong-lo: khoá đúng PROJECT_KEYS, không bí danh thô, meta nút, nguồn, căn cứ", async () => {
  const lech: string[] = [];
  const tra = [await goi(`/v1/projects?q=dn4p`), await motDuAn(A), await motDuAn(B), await motDuAn(C)];
  for (const r of tra) {
    const ds = Array.isArray(r.than.data) ? r.than.data : [r.than.data];
    for (const d of ds) if (JSON.stringify(bangTap(Object.keys(d))) !== JSON.stringify(bangTap(PROJECT_KEY_NAMES))) lech.push(`khoá lệch ${Object.keys(d)}`);
    const chu = JSON.stringify(r.than);
    for (const cam of ['"aliases"', '"nguon"', '"eligibility_basis"', '"eligibilityBasis"', "DN4P-META", "DN4P-BASIS"]) {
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
  await congBo();
  const sau = (await motDuAn(A)).than.data.buildingCount;
  const p = await goi(`/v1/properties?project=${A}`);
  assert.deepEqual([sau, p.than.meta.total], [truoc + 1, truoc + 1], "DN4-AC-12 toà mới không vào cả hai đường");
});

// ── PB41: lọc, giờ đổi, vòng đời ────────────────────────────────────────────────────────────────────────────────────────────
const E = goc + 21, F = goc + 22, G = goc + 23, H = goc + 24, M = goc + 25, R = goc + 26, PK_F = goc + 31;
const PHUONG_E = `vn-pb41-phuong-${HAT}`;
const TEN_PHUONG_E = `PB41 Phường Sông ${HAT}`;
const SAU_TRUONG_GIA = ["builderPriceMinVnd", "builderPriceMaxVnd", "builderPriceAsOf", "inventoryTotal", "inventoryAvailable", "inventoryAsOf"];
const ma = (r: { than: Record<string, any> }) => r.than.data.map((d: any) => d.projectId);
const tim = (them: string) => goi(`/v1/projects?q=pb41&limit=100${them}`);
const boGia = (d: any) => Object.fromEntries(Object.entries(d).filter(([k]) => !SAU_TRUONG_GIA.includes(k)));

test("PB41-api/cay: năm dự án mới ở hai tỉnh vào danh sách sau một lần công bố", async () => {
  await pool.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'submarket', $2, 'vn')`, [PHUONG_E, TEN_PHUONG_E]);
  for (const [id, chu, cha, loai, biDanh] of [
    [E, "An", null, "project", [TEN_PHUONG_E]], [F, "Bình", null, "project", []], [G, "Chi", null, "project", []],
    [H, "Dung", null, "project", []], [M, "Mai", null, "project", []], [R, "Rạng", null, "project", []],
    [PK_F, "Phân khu", F, "subzone", []],
  ] as const) {
    await pool.query(
      `INSERT INTO asset_nodes (id, node_type, name, slug, parent_id, aliases, area_ids, meta, catalog_tier)
       VALUES ($1, $2, $3, $4, $5, $6, ARRAY[$7], '{}'::jsonb, 'mot_loi_khai')`,
      [id, loai, `PB41 ${chu} ${HAT}`, `pb41-${id}`, cha, biDanh, PHUONG_E],
    );
  }
  await themToa(41, E, "VN-SG");
  await themToa(42, PK_F, "VN-SG");
  await themToa(43, G, "VN-SG");
  await themToa(44, M, "VN-HN");
  await themToa(45, R, "VN-HN");
  await pool.query(`INSERT INTO project_public_profiles (project_node_id, slug, name, investor, building_count, eligibility_basis)
    VALUES ($1, $2, $3, 'CĐT PB41', 0, ARRAY['x'])`, [H, `pb41-${H}`, `PB41 Dung ${HAT}`]);
  assert.deepEqual((await tim("")).than.data, [], "PB41 tiền đề: chưa công bố thì route chưa thấy");
  await congBo();
  assert.deepEqual(ma(await tim("")), [E, F, G, H, M, R]);
});

test("PB41-api/tinh: lọc stateOrProvince, ghép q, limit, offset", async () => {
  assert.deepEqual(ma(await tim("&stateOrProvince=VN-SG")), [E, F, G]);
  assert.deepEqual(ma(await tim("&stateOrProvince=VN-HN")), [M, R]);
  assert.deepEqual(ma(await tim("&stateOrProvince=VN-DN")), []);
  const trang = await goi("/v1/projects?q=pb41&stateOrProvince=VN-SG&limit=1&offset=1");
  assert.deepEqual([ma(trang), trang.than.meta.total], [[F], 3]);
  const tron = await goi("/v1/projects?stateOrProvince=VN-SG&limit=100");
  assert.ok(tron.than.data.length >= 3 && tron.than.data.every((d: any) => d.stateOrProvince === "VN-SG"), "PB41 lọc tỉnh không kèm q");
});

test("PB41-api/tinh-sai-khuon: mã tỉnh sai khuôn → 400 BAD_REQUEST", async () => {
  for (const x of ["VN-HN ", "Hanoi", "vn-hn", "HN", ""]) {
    const r = await goi(`/v1/projects?stateOrProvince=${encodeURIComponent(x)}`);
    assert.deepEqual([r.status, r.than.error?.code], [400, "BAD_REQUEST"], `«${x}»`);
  }
});

test("PB41-api/sua-thang: sửa hồ sơ và toà mà chưa làm tươi → chỉ sáu trường giá, quỹ căn đổi", async () => {
  const truoc = (await motDuAn(H)).than.data;
  const gio = (await tim("")).than.meta.asOf;
  await pool.query(`UPDATE project_public_profiles SET investor = 'CĐT khác', cdt_price_min_vnd = 1, cdt_price_max_vnd = 2, cdt_price_as_of = '2026-12-20',
    inventory_total = 3, inventory_available = 4, inventory_as_of = '2026-12-21' WHERE project_node_id = $1`, [H]);
  await themToa(46, H);
  xoaBoNhoProperty();
  const sau = (await motDuAn(H)).than.data;
  assert.deepEqual(SAU_TRUONG_GIA.map((k) => sau[k]), [1, 2, "2026-12-20", 3, 4, "2026-12-21"]);
  assert.deepEqual(boGia(sau), boGia(truoc), "PB41 trường có tính vào giờ đổi phải đọc từ sổ");
  assert.equal((await tim("")).than.meta.asOf, gio);
  await congBo();
  const moi = (await motDuAn(H)).than.data;
  assert.deepEqual([moi.builderName, moi.buildingCount], ["CĐT khác", 1], "đối chứng: làm tươi xong thì đổi theo");
  assert.ok(moi.modificationTimestamp > truoc.modificationTimestamp);
});

test("PB41-api/ten: bí danh bị lọc vẫn tìm ra; đổi tên qua làm tươi rồi tìm tên cũ vẫn ra", async () => {
  const theoBiDanh = await goi(`/v1/projects?q=${encodeURIComponent(TEN_PHUONG_E)}`);
  assert.deepEqual(ma(theoBiDanh), [E]);
  assert.deepEqual(theoBiDanh.than.data[0].alternateNames, [], "tên phường không phải tên khác của dự án");
  const cu = `PB41 Chi ${HAT}`, moiTen = `PB41 Gia Khánh ${HAT}`;
  await pool.query("UPDATE asset_nodes SET name = $2 WHERE id = $1", [G, moiTen]);
  await congBo();
  const r = await goi(`/v1/projects?q=${encodeURIComponent(cu)}`);
  assert.deepEqual(ma(r), [G]);
  assert.deepEqual([r.than.data[0].subdivisionName, r.than.data[0].alternateNames], [moiTen, [cu]]);
});

test("PB41-api/gop-ngung: MERGED chỉ tới dự án sống, RETIRED, hết tin vẫn 200, ngoài sổ NOT_FOUND", async () => {
  const moc = (await tim("")).than.meta.asOf;
  await pool.query(`UPDATE asset_nodes SET meta = jsonb_build_object('nghi', true, 'noi', jsonb_build_object('ve_nut', $2::bigint)) WHERE id = $1`, [M, E]);
  await pool.query(`UPDATE asset_nodes SET meta = '{"nghi": true}'::jsonb WHERE id = $1`, [R]);
  await pool.query("DELETE FROM project_public_profiles WHERE project_node_id = $1", [H]);
  await pool.query("DELETE FROM registry_buildings WHERE region_node_id = $1", [H]);
  await congBo();
  const gop = await motDuAn(M);
  assert.deepEqual([gop.status, gop.than.error.code, gop.than.error.mergedInto], [404, "MERGED", E]);
  assert.equal((await motDuAn(gop.than.error.mergedInto)).than.data.status, "active");
  const ngung = await motDuAn(R);
  assert.deepEqual([ngung.status, ngung.than.error.code, "mergedInto" in ngung.than.error], [404, "RETIRED", false]);
  const hetTin = await motDuAn(H);
  assert.deepEqual([hetTin.status, hetTin.than.data.status, hetTin.than.data.buildingCount, hetTin.than.data.inventoryTotal], [200, "active", 0, null]);
  for (const id of [PK_F, D, goc + 98]) {
    const r = await motDuAn(id);
    assert.deepEqual([r.status, r.than.error.code], [404, "NOT_FOUND"], String(id));
  }
  // Danh sách thường chỉ có dự án active; phần đổi mang cả ba trạng thái, xếp theo giờ rồi mã.
  assert.deepEqual(new Set(ma(await tim(""))), new Set([E, F, G, H]));
  const doi = await tim(`&updatedSince=${moc}`);
  assert.deepEqual(doi.than.data.map((d: any) => [d.projectId, d.status, d.mergedInto]), [[H, "active", null], [M, "merged", E], [R, "retired", null]]);
  assert.equal(doi.than.meta.asOf, doi.than.data[0].modificationTimestamp);
  for (const d of doi.than.data) assert.deepEqual(bangTap(Object.keys(d)), bangTap(PROJECT_KEY_NAMES));
  assert.deepEqual(ma(await tim(`&updatedSince=${moc}&stateOrProvince=VN-HN`)), [M, R]);
});

test("PB41-api/moc: +07:00 thô → 400 dặn mã hoá; bản mã hoá bằng Z; sai khuôn → 400; mốc tương lai → rỗng, asOf là giờ sổ", async () => {
  const tho = await goi("/v1/projects?updatedSince=2026-12-21T10:00:00+07:00");
  assert.deepEqual([tho.status, tho.than.error.code], [400, "BAD_REQUEST"]);
  assert.match(tho.than.error.message, /%2B/);
  const a = await tim("&updatedSince=2026-12-21T10:00:00%2B07:00");
  const b = await tim("&updatedSince=2026-12-21T03:00:00Z");
  assert.equal(a.status, 200);
  assert.deepEqual(a.than, b.than);
  for (const x of ["hôm qua", "2026-12-21", "2026-12-21T10:00:00", "2026-13-41T10:00:00Z", "2026-02-31T00:00:00Z", "2026-04-31T10:00:00+07:00", "2027-02-29T00:00:00Z", ""]) {
    const r = await goi(`/v1/projects?updatedSince=${encodeURIComponent(x)}`);
    assert.deepEqual([r.status, r.than.error?.code], [400, "BAD_REQUEST"], `«${x}»`);
  }
  assert.equal((await goi("/v1/projects?updatedSince=2028-02-29T00:00:00Z")).status, 200, "29/02 của năm nhuận là ngày có thật");
  const sau = await goi("/v1/projects?updatedSince=2099-01-01T00:00:00Z");
  assert.deepEqual([sau.status, sau.than.data, sau.than.meta.total], [200, [], 0]);
  const { rows } = await pool.query("SELECT max(modified_at) AS m FROM registry_projects");
  assert.equal(sau.than.meta.asOf, rows[0].m.toISOString());
});

test("PB41-api/so-rong: bảng sổ có mà chưa có dòng → 503, không trả danh sách rỗng; vắng bảng → 503", async () => {
  const doi503 = async (ca: string) => {
    xoaBoNhoProperty();
    for (const duong of ["/v1/projects", `/v1/projects/${E}`]) {
      const r = await goi(duong);
      assert.deepEqual([r.status, r.than.error?.code], [503, "DIRECTORY_UNAVAILABLE"], `${ca} ${duong}`);
    }
  };
  await pool.query("TRUNCATE registry_projects");
  await doi503("sổ rỗng");
  await congBo();
  assert.equal((await motDuAn(E)).status, 200, "đối chứng: có dòng lại thì 200, không kẹt ở đệm");
  await pool.query("DROP TABLE registry_projects");
  await doi503("vắng bảng");
});
