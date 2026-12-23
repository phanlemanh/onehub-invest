// so-du-an.itest.mjs — PB41 data-api-du-an-cho-inventory AC-1 (E4): migration 180, view registry_projects, bước làm tươi sổ.
// Chạy (M5): bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh so-du-an-db — cụm PostGIS dùng một lần, DB dựng từ migration.
// Hồ sơ công khai và sổ nguồn là BẢNG TẠM cùng tên (pg_temp đứng trước public) để cấy thẳng giá trị; nút, toà, căn cấy vào bảng thật.
// Số mong đợi tính bằng SQL viết riêng trong tệp này, không gọi tinhSoDuAn.
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";

import pg from "pg";

import { docTepMa, lamTuoiSoDuAn } from "../lam-tuoi-so-du-an.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("so-du-an.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const SQL180 = readFileSync(new URL("../../db/migrations/180_so_du_an_cong_khai.sql", import.meta.url), "utf8");
const CLI = fileURLToPath(new URL("../lam-tuoi-so-du-an.mjs", import.meta.url));
const COT = ["project_node_id", "name", "slug", "alternate_names", "iso_region", "city", "building_count", "subzone_count", "unit_count", "investor",
  "legal_status", "project_scale", "development_status", "sales_status", "catalog_tier", "status", "merged_into", "modified_at"];
const TAM = mkdtempSync(path.join(realpathSync(tmpdir()), "so-du-an-db-"));
const im = () => {};
const HAT = String(process.pid % 100000).padStart(5, "0");
const ulid = (loai, n) => `${loai}_01PB41${HAT}${String(n).padStart(15, "0")}`;

let c;
const N = {}; // tên ca → id nút
const dong = async (sql, p = []) => (await c.query(sql, p)).rows;
const so = async () => dong("SELECT * FROM registry_projects ORDER BY project_node_id");
const lamTuoi = (them = {}) => lamTuoiSoDuAn({ client: c, neuCuGiay: 0, log: im, ...them });

before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await c.query(SQL180);
  await c.query(`CREATE TEMP TABLE project_public_profiles (project_node_id bigint, ward_area_id text, subzone_count int, investor text,
    legal_status text, project_scale text, development_status text, sales_status text)`);
  await c.query(`CREATE TEMP TABLE source_registry (code text, real_name text, source_ids text[], match_whole boolean)`);
  await c.query(`INSERT INTO source_registry VALUES ('S99', 'nguonbiadat', '{}', false)`);
  await c.query(`INSERT INTO areas (id, name, region_type, parent_id, admin_code, country_code) VALUES
    ('pb41-hn', 'Thành phố Hà Nội', 'market', NULL, '01', 'VN'), ('pb41-sg', 'Thành phố Hồ Chí Minh', 'market', NULL, '79', 'VN'),
    ('pb41-p1', 'Phường Thử Một', 'submarket', 'pb41-hn', NULL, 'VN'), ('pb41-p2', 'Phường Thử Hai', 'submarket', 'pb41-sg', NULL, 'VN')`);
  const cay = async (ten, loai, cha, khu, tier = "mot_loi_khai", aliases = []) => {
    const [{ id }] = await dong(`INSERT INTO asset_nodes (node_type, name, slug, parent_id, area_ids, catalog_tier, aliases)
      VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`, [loai, `PB41 ${ten}`, `pb41-${ten.toLowerCase()}-${HAT}`, cha, khu, tier, aliases]);
    N[ten] = Number(id);
  };
  await cay("HoSo", "project", null, ["pb41-p1"], "xac_minh", ["ten goi khac", "pb41 hoso", "phuong thu mot"]);
  await cay("Toa", "project", null, ["pb41-p1"]);
  await cay("PhanKhu", "project", null, ["pb41-p2"]);
  await cay("Khong", "project", null, ["pb41-p1"]);
  await cay("Khu", "subzone", N.PhanKhu, ["pb41-p2"]);
  await c.query(`INSERT INTO project_public_profiles VALUES ($1, 'pb41-p1', 2, 'Chủ A', 'Lâu dài', '1 ha', 'Complete', 'OnSale')`, [N.HoSo]);
  const toa = (n, nut, iso) => c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
    VALUES ($1, $2, $3, $4, 'mot_loi_khai')`, [ulid("bld", n), nut, `urn:vnre:upi:1:VN:${iso}:${ulid("bld", n)}`, iso]);
  await toa(1, N.Toa, "VN-HN");
  await toa(2, N.Khu, "VN-SG");
  const can = (n, toaSo, status = "active") => c.query(`INSERT INTO units (unit_key, status, building_key, sub_id, catalog_tier)
    VALUES ($1, $2, $3, $1, 'mot_loi_khai')`, [ulid("unt", n), status, ulid("bld", toaSo)]);
  await can(1, 1); await can(2, 1); await can(3, 1, "retired"); await can(4, 2);
});
after(async () => { await c?.end(); rmSync(TAM, { recursive: true, force: true }); });

test("PB41-so-du-an-db/lan-dau: đúng ba dự án có hồ sơ hoặc có toà, giá trị bằng SQL viết riêng", async () => {
  const kq = await lamTuoi();
  assert.deepEqual([kq.ket, kq.soDong, kq.soDoi], ["da-lam-tuoi", 3, 3]);
  const s = await so();
  assert.deepEqual(s.map((d) => [Number(d.project_node_id), d.status, d.merged_into]), [N.HoSo, N.Toa, N.PhanKhu].map((id) => [id, "active", null]));
  const cho = await dong(`
    SELECT p.id, p.name, p.slug, p.catalog_tier,
           (SELECT count(*)::int FROM units u JOIN buildings b USING (building_key) JOIN asset_nodes n ON n.id = b.region_node_id
             WHERE u.status = 'active' AND (n.id = p.id OR (n.node_type = 'subzone' AND n.parent_id = p.id))) AS can,
           (SELECT i.iso_region FROM areas a JOIN areas m ON m.id = a.parent_id JOIN iso_regions i ON i.admin_code = m.admin_code WHERE a.id = p.area_ids[1]) AS iso,
           (SELECT a.name FROM areas a WHERE a.id = p.area_ids[1]) AS phuong
      FROM asset_nodes p WHERE p.id = ANY ($1) ORDER BY p.id`, [[N.HoSo, N.Toa, N.PhanKhu]]);
  assert.deepEqual(s.map((d) => [d.name, d.slug, d.catalog_tier, d.unit_count, d.iso_region, d.city]),
    cho.map((d) => [d.name, d.slug, d.catalog_tier, d.can, d.iso, d.phuong]));
  assert.deepEqual(s.map((d) => [d.unit_count, d.building_count]), [[0, 0], [2, 1], [1, 1]], "đối chứng số cấy tay");
  assert.deepEqual(s[0].alternate_names, ["ten goi khac"]);
  assert.deepEqual([s[0].investor, s[0].subzone_count, s[0].sales_status], ["Chủ A", 2, "OnSale"]);
  assert.equal(new Set(s.map((d) => d.modified_at.getTime())).size, 1, "một lượt một giờ");
});

test("PB41-so-du-an-db/luot-hai: không đổi gì thì không dòng nào đổi, kể cả giờ", async () => {
  const truoc = await dong("SELECT * FROM danh_ba_so_du_an ORDER BY 1");
  assert.equal(truoc.length, 3);
  const kq = await lamTuoi();
  assert.deepEqual([kq.ket, kq.soDoi], ["da-lam-tuoi", 0]);
  assert.deepEqual(await dong("SELECT * FROM danh_ba_so_du_an ORDER BY 1"), truoc);
});

test("PB41-so-du-an-db/tat-mot-can: đúng một dòng đổi, chỉ unit_count và giờ", async () => {
  const truoc = await so();
  await c.query("UPDATE units SET status = 'retired' WHERE unit_key = $1", [ulid("unt", 2)]);
  const kq = await lamTuoi();
  assert.equal(kq.soDoi, 1);
  const sau = await so();
  const khac = sau.flatMap((d, i) => COT.filter((k) => JSON.stringify(d[k]) !== JSON.stringify(truoc[i][k])).map((k) => `${Number(d.project_node_id)}.${k}`));
  assert.deepEqual(khac, [`${N.Toa}.unit_count`, `${N.Toa}.modified_at`]);
  const d = sau.find((x) => Number(x.project_node_id) === N.Toa);
  assert.equal(d.unit_count, 1);
  assert.ok(d.modified_at > truoc[0].modified_at, "giờ mới phải lớn hơn giờ cũ");
});

test("PB41-so-du-an-db/them-ma: CLI nhận tệp mã, thêm đúng một dòng active; tệp sai thì thoát 2", async () => {
  // CLI mở phiên riêng nên không thấy bảng tạm: gọi hàm với mã đọc từ chính bộ đọc tệp của CLI, còn CLI thử đường đối số sai.
  const tep = path.join(TAM, "ma.json");
  writeFileSync(tep, JSON.stringify([N.Khong, N.Toa]));
  const kq = await lamTuoi({ themMa: docTepMa([tep]) });
  assert.deepEqual([kq.soDong, kq.soDoi], [4, 1]);
  assert.equal((await so()).find((d) => Number(d.project_node_id) === N.Khong)?.status, "active");
  writeFileSync(tep, '["a"]');
  assert.throws(() => docTepMa([tep]), /mảng JSON các số nguyên/);
  const r = spawnSync(process.execPath, [CLI, "--neu-cu", "0", "--them-ma", tep], { encoding: "utf8", env: { ...process.env, DATABASE_URL: DB_URL } });
  assert.equal(r.status, 2, r.stderr);
});

test("PB41-so-du-an-db/hai-tinh: toà ở hai tỉnh thì iso_region null", async () => {
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-SG', 'mot_loi_khai')`,
    [ulid("bld", 3), N.Toa, `urn:vnre:upi:1:VN:VN-SG:${ulid("bld", 3)}`]);
  await lamTuoi();
  assert.equal((await so()).find((d) => Number(d.project_node_id) === N.Toa).iso_region, null);
});

test("PB41-so-du-an-db/view: đúng 18 cột, đúng thứ tự; áp migration lần hai không lỗi, không mất dòng", async () => {
  const doc = async () => (await dong(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'registry_projects' ORDER BY ordinal_position`)).map((r) => r.column_name);
  assert.deepEqual(await doc(), COT);
  const n = (await so()).length;
  await c.query(SQL180);
  assert.deepEqual([await doc(), (await so()).length], [COT, n]);
});

test("PB41-so-du-an-db/hai-luot-cung-luc: phiên khác giữ khoá thì bỏ qua, sổ không đổi", async () => {
  const b = new pg.Client({ connectionString: DB_URL });
  await b.connect();
  try {
    await b.query("BEGIN");
    await b.query("SELECT pg_advisory_xact_lock(hashtext('lam_tuoi_so_du_an'))");
    const truoc = await dong("SELECT * FROM danh_ba_so_du_an ORDER BY 1");
    await c.query("UPDATE units SET status = 'retired' WHERE unit_key = $1", [ulid("unt", 4)]);
    const nhatKy = [];
    const kq = await lamTuoi({ log: (s) => nhatKy.push(s) });
    assert.equal(kq.ket, "dang-chay");
    assert.equal(nhatKy.length, 1);
    assert.deepEqual(await dong("SELECT * FROM danh_ba_so_du_an ORDER BY 1"), truoc);
    await b.query("ROLLBACK");
    assert.equal((await lamTuoi()).soDoi, 1, "hết khoá thì lượt kế ghi");
  } finally { await b.end(); }
});

test("PB41-so-du-an-db/phanh: quá 20 dự án rời active thì không ghi; số cho phép đúng thì ghi", async () => {
  const ids = (await dong(`INSERT INTO asset_nodes (node_type, name, slug, area_ids, catalog_tier)
    SELECT 'project', 'PB41 loat ' || i, 'pb41-loat-' || i || '-${HAT}', '{pb41-p1}', 'mot_loi_khai' FROM generate_series(1, 21) i RETURNING id`)).map((r) => Number(r.id));
  await lamTuoi({ themMa: ids });
  await c.query(`UPDATE asset_nodes SET meta = meta || '{"nghi": true}' WHERE id = ANY ($1)`, [ids]);
  const truoc = await dong("SELECT * FROM danh_ba_so_du_an ORDER BY 1");
  const nhatKy = [];
  const kq = await lamTuoi({ log: (s) => nhatKy.push(s) });
  assert.equal(kq.ket, "phanh");
  assert.match(nhatKy.join("\n"), /phanh: 21/);
  assert.deepEqual(await dong("SELECT * FROM danh_ba_so_du_an ORDER BY 1"), truoc);
  const cho = await lamTuoi({ choPhepRoi: 21 });
  assert.deepEqual([cho.ket, cho.soDoi], ["da-lam-tuoi", 21]);
});

test("PB41-so-du-an-db/con-non: sổ vừa làm tươi thì bỏ qua theo ngưỡng", async () => {
  const kq = await lamTuoi({ neuCuGiay: 21600 });
  assert.equal(kq.ket, "con-non");
});

test("PB41-so-du-an-db/chua-ap: DB chưa có migration thì bỏ qua một dòng, CLI thoát 0", async () => {
  const b = new pg.Client({ connectionString: DB_URL });
  await b.connect();
  try {
    await b.query(`CREATE SCHEMA pb41_rong`);
    const u = new URL(DB_URL);
    u.searchParams.set("options", "-c search_path=pb41_rong");
    const r = spawnSync(process.execPath, [CLI, "--neu-cu", "21600"], { encoding: "utf8", env: { ...process.env, DATABASE_URL: u.toString() } });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /^lam-tuoi-so-du-an: bỏ qua — máy thu chưa áp db\/migrations\/180\n$/);
  } finally { await b.query("DROP SCHEMA IF EXISTS pb41_rong CASCADE"); await b.end(); }
});
