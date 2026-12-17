// bac-b1-khu-cap-phuong.itest.mjs — hồ sơ _acceptance/bac-b1-chi-khu-cap-phuong (DA14b): migration 146, bậc B1 chỉ nhận khu cấp phường.
// Chỉ chạy trên cụm dùng một lần (bash db/db-thu.sh oneinvest_suite_<tên> --chay-trong …): DB dựng từ migration của cây đang chấm,
// nên đã có 146. Đối chứng luật cũ: nạp ap-may-thu/146-lui.sql trong giao dịch rồi ROLLBACK. Lược đồ tạm `b1_<pid>` đứng TRƯỚC public:
// tin rao, khu vực, offer_project (bảng), ảnh chụp bậc; hàm bậc của public gọi lúc chạy nên đọc đúng bảng của lược đồ tạm.
import { strict as assert } from "node:assert";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";

import pg from "pg";

import { donViHienTai } from "../do-hang-ngay.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("bac-b1.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");

const GOC = join(import.meta.dirname, "..", "..");
const HS = join(GOC, "_acceptance/bac-b1-chi-khu-cap-phuong");
const MIG = readFileSync(join(GOC, "db/migrations/146_bac_b1_chi_khu_cap_phuong.sql"), "utf8");
const LUI = readFileSync(join(HS, "ap-may-thu/146-lui.sql"), "utf8");
const SQL610 = readFileSync(join(GOC, "pipeline/sql/610_data_level.sql"), "utf8");
const S = `b1_${process.pid}`;
const PHUONG = "vn-b1-p", TINH = "vn-b1", QUOC = "vn-b1-qg";

let c;
before(async () => {
  const u = new URL(DB_URL);
  u.searchParams.set("options", `-c search_path=${S},public`);
  const admin = new pg.Client({ connectionString: DB_URL });
  await admin.connect();
  const { rows: [v] } = await admin.query(`SELECT pg_get_viewdef('public.sale_offers'::regclass, true) AS def`);
  await admin.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`);
  await admin.query(`CREATE SCHEMA ${S}`);
  for (const t of ["sale_offer_records", "areas"]) await admin.query(`CREATE TABLE ${S}.${t} (LIKE public.${t} INCLUDING DEFAULTS)`);
  await admin.query(`CREATE TABLE ${S}.data_level_snapshot (LIKE public.data_level_snapshot INCLUDING ALL)`);
  await admin.query(`CREATE TABLE ${S}.offer_project (offer_id text PRIMARY KEY, source text, project_node_id bigint, status text,
    evidence text, catalog_tier text, n_posts int, n_posts_with_project int)`);
  await admin.query(`SET search_path = ${S}, public`);
  await admin.query(`CREATE VIEW ${S}.sale_offers AS ${v.def}`);
  await admin.end();
  c = new pg.Client({ connectionString: u.toString() });
  await c.connect();
  for (const [id, parent, type] of [[QUOC, null, "country"], [TINH, QUOC, "market"], [PHUONG, TINH, "submarket"]])
    await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, $2, $3, $1, 'VN')`, [id, parent, type]);
  // Ma trận AC-2: [mã, khu, giá, có dự án].
  for (const [id, kv, gia, duAn] of [["b1-phuong", PHUONG, 3e9, false], ["b1-phuong-da", PHUONG, 3e9, true], ["b1-tinh", TINH, 3e9, false],
    ["b1-tinh-da", TINH, 3e9, true], ["b1-phuong-thieu-gia", PHUONG, null, false]]) {
    await c.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, confidence, first_seen, last_seen,
        n_reposts, post_ids, source, field_provenance, offer_status) VALUES ($1, 'sale', 'apartment', $2, 70, $3, 'medium', now(), now(), 1, '{}',
        'S03', '{}', 'active')`, [id, gia, kv]);
    if (duAn) await c.query(`INSERT INTO offer_project (offer_id, source, project_node_id, status) VALUES ($1, 'S03', 1, 'mot_du_an')`, [id]);
  }
});
after(async () => {
  await c?.query(`DROP SCHEMA IF EXISTS ${S} CASCADE`).catch(() => {});
  await c?.end();
});

/** Chạy `fn` với luật cũ: nạp tệp lùi trong giao dịch rồi ROLLBACK (đối chứng, chiều đỏ). */
async function voiLuatCu(fn) {
  await c.query("BEGIN");
  try { await napPublic(LUI); return await fn(); } finally { await c.query("ROLLBACK"); }
}
/** Nạp tệp SQL vào public (migration và tệp lùi viết tên hàm không lược đồ — chạy với lược đồ tạm đứng đầu thì tạo hàm trong nó). */
async function napPublic(sql) {
  await c.query("SET LOCAL search_path = public");
  await c.query(sql);
  await c.query(`SET LOCAL search_path = ${S}, public`);
}
const du = async (kv, { kind = "sale", type = "apartment", gia = 1, dt = 1 } = {}) =>
  (await c.query("SELECT offer_core_complete($1, $2, $3, $4, $5) AS v", [kind, type, gia, dt, kv])).rows[0].v;
const MA_TRAN_PHUONG = [["phường", PHUONG, true], ["thị trường", TINH, false], ["quốc gia", QUOC, false], ["mã lạ", "vn-khong-co", false],
  ["rỗng", "", false], ["NULL", null, false]];
const vol = async () => Object.fromEntries((await c.query(
  "SELECT proname, provolatile FROM pg_proc WHERE proname IN ('offer_core_complete', 'offer_data_level')")).rows.map((r) => [r.proname, r.provolatile]));

// ---------- AC-1 ----------
test("DA14B-AC-1 vế phường: chỉ khu cấp phường đúng; bốn vế cũ vẫn chặn; năm tham số, STABLE", async () => {
  for (const [ten, kv, mong] of MA_TRAN_PHUONG) assert.equal(await du(kv), mong, `ô ${ten}: offer_core_complete phải ${mong}`);
  for (const [ten, o] of [["loại tin", { kind: "" }], ["loại hình", { type: "unknown" }], ["giá", { gia: 0 }], ["diện tích", { dt: null }]])
    assert.equal(await du(PHUONG, o), false, `thiếu ${ten} vẫn phải sai`);
  const { rows: [p] } = await c.query("SELECT pronargs, provolatile FROM pg_proc WHERE proname = 'offer_core_complete'");
  assert.deepEqual([p.pronargs, p.provolatile], [5, "s"], "chữ ký năm tham số, STABLE");
});
test("DA14B-AC-1 đối chứng luật cũ (tệp lùi): thị trường và quốc gia trả đúng — thước bắt được luật cũ", async () => {
  await voiLuatCu(async () => {
    for (const [ten, kv] of [["thị trường", TINH], ["quốc gia", QUOC]]) assert.equal(await du(kv), true, `luật cũ, ô ${ten} phải đúng`);
  });
});

// ---------- AC-2 ----------
async function kiemBac() {
  const lv = async (id) => (await c.query(`SELECT l.data_level, l.ke_thieu FROM sale_offers o
      LEFT JOIN offer_project p ON p.offer_id = o.offer_id AND p.status = 'mot_du_an'
      CROSS JOIN LATERAL offer_data_level(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id, p.offer_id IS NOT NULL) l
     WHERE o.offer_id = $1`, [id])).rows[0];
  const mong = { "b1-phuong": ["B1", "gan-can"], "b1-phuong-da": ["B2", null], "b1-tinh": ["B0", "truong-loi"], "b1-tinh-da": ["B0", "truong-loi"],
    "b1-phuong-thieu-gia": ["B0", "truong-loi"] };
  for (const [id, [b]] of Object.entries(mong)) assert.equal((await lv(id)).data_level, b, `offer_data_level: ${id} phải ${b}`);
  for (const id of ["b1-tinh", "b1-tinh-da"]) assert.equal((await lv(id)).ke_thieu, "truong-loi", `offer_data_level: ${id} kẹt ở trường lõi`);
  const dv = Object.fromEntries((await c.query(`SELECT unit_key, data_level FROM data_level_units() WHERE unit_key LIKE 'tin:b1-%'`)).rows
    .map((r) => [r.unit_key.slice(4), r.data_level]));
  for (const [id, [b]] of Object.entries(mong)) assert.equal(dv[id], b, `data_level_units: ${id} phải ${b}`);
}
test("DA14B-AC-2 tin chỉ tới tỉnh ở B0 kể cả có dự án; tin phường B1/B2; property_data_level đã gỡ (087)", async () => {
  await kiemBac();
  const { rows: [r] } = await c.query("SELECT to_regprocedure('property_data_level(bigint[])') IS NULL AS vang");
  assert.ok(r.vang, "property_data_level đã gỡ ở 087 — không còn bên gọi thứ ba");
});
test("DA14B-AC-2 không tệp nào của 056, 087, 105, 129 đổi so với merge-base", () => {
  const base = (() => { for (const b of ["origin/main", "main"]) try { return execFileSync("git", ["-C", GOC, "merge-base", "HEAD", b], { encoding: "utf8" }).trim(); } catch { /* */ } return null; })();
  assert.ok(base, "không tìm được merge-base");
  const doi = execFileSync("git", ["-C", GOC, "diff", "--name-only", base, "HEAD", "--", "db/migrations"], { encoding: "utf8" }).split("\n").filter(Boolean);
  assert.ok(!doi.some((f) => /\/(056|087|105|129)_/.test(f)), `migration cũ bị sửa: ${doi.join(", ")}`);
});
test("DA14B-AC-2 đột biến nạp lại thân 056 làm ca tỉnh đỏ, thông điệp nêu offer_data_level", async () => {
  await voiLuatCu(async () => { await assert.rejects(kiemBac, /offer_data_level: b1-tinh/); });
});

// ---------- AC-3 ----------
async function kiem610() {
  await c.query("DELETE FROM data_level_snapshot");
  await c.query(SQL610);
  const { rows } = await c.query(`SELECT data_level, sum(n)::int n FROM data_level_snapshot WHERE snap_date = current_date AND unit = 'tin_le'
    AND market_id = $1 GROUP BY 1`, [TINH]);
  const theo = Object.fromEntries(rows.map((r) => [r.data_level, r.n]));
  const { rows: [t] } = await c.query(`SELECT count(*)::int n FROM data_level_units() WHERE unit_key LIKE 'tin:b1-%'`);
  assert.equal(Object.values(theo).reduce((s, x) => s + x, 0), t.n, "610: tổng đơn vị bằng số đơn vị (chỉ chuyển bậc)");
  assert.deepEqual(theo, { B0: 3, B1: 1, B2: 1 }, `610: ba tin B0 (hai tin tỉnh + một thiếu giá), thấy ${JSON.stringify(theo)}`);
}
test("DA14B-AC-3 610: không đơn vị tỉnh nào ở B1/B2, tổng không đổi", () => kiem610());
test("DA14B-AC-3 đối chứng luật cũ: 610 có đơn vị tỉnh ở B1/B2", async () => {
  await voiLuatCu(async () => { await assert.rejects(kiem610, /610: ba tin B0/); });
});

// ---------- AC-4 ----------
async function kiemCore(opts) {
  const dv = await donViHienTai(c, opts);
  const { rows } = await c.query(`SELECT o.offer_id, EXISTS (SELECT 1 FROM areas a WHERE a.id = o.area_id AND a.region_type = 'submarket') AS phuong
    FROM sale_offers o WHERE o.offer_id LIKE 'b1-%'`);
  for (const r of rows) {
    const u = dv.get(`tin:${r.offer_id}`);
    assert.ok(u, `thiếu đơn vị tin:${r.offer_id}`);
    assert.equal(u.core.area_id, r.phuong, `core.area_id của ${r.offer_id} phải ${r.phuong}`);
  }
}
test("DA14B-AC-4 CORE_SQL của DO1: cờ area_id chỉ đúng với khu cấp phường", () => kiemCore());
test("DA14B-AC-4 tin không khu vực (area_id NULL và rỗng): cờ area_id sai", async () => {
  await c.query("BEGIN");
  try {
    for (const [id, kv] of [["b1-khong-khu", null], ["b1-khu-rong", ""]])
      await c.query(`INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, confidence, first_seen, last_seen,
          n_reposts, post_ids, source, field_provenance, offer_status) VALUES ($1, 'sale', 'apartment', 3e9, 70, $2, 'medium', now(), now(), 1,
          '{}', 'S03', '{}', 'active')`, [id, kv]);
    const dv = await donViHienTai(c);
    for (const id of ["b1-khong-khu", "b1-khu-rong"]) {
      assert.ok(dv.get(`tin:${id}`), `thiếu đơn vị tin:${id}`);
      assert.equal(dv.get(`tin:${id}`).core.area_id, false, `core.area_id của ${id} phải false`);
    }
    await kiemCore();
  } finally { await c.query("ROLLBACK"); }
});
test("DA14B-AC-4 đột biến core-luat-cu đỏ, thông điệp nêu core.area_id", async () => {
  await assert.rejects(() => kiemCore({ dotBien: "core-luat-cu" }), /core\.area_id của b1-tinh/);
});

// ---------- AC-5 ----------
const dinhNghia = async () => (await c.query(`SELECT pg_get_functiondef('offer_core_complete(text,text,numeric,numeric,text)'::regprocedure) AS a,
  pg_get_functiondef('offer_data_level(text,text,numeric,numeric,text,boolean)'::regprocedure) AS b`)).rows[0];
const demPhuThuoc = async () => {
  const { rows: [d] } = await c.query(`SELECT
      (SELECT count(*) FROM pg_indexes WHERE indexdef ~ '(offer_core_complete|offer_data_level)')::int AS chi_muc,
      (SELECT count(*) FROM pg_views WHERE definition ~ '(offer_core_complete|offer_data_level)')::int AS view_,
      (SELECT count(*) FROM pg_matviews WHERE definition ~ '(offer_core_complete|offer_data_level)')::int AS view_vat,
      (SELECT count(*) FROM pg_attrdef ad JOIN pg_attribute at ON at.attrelid = ad.adrelid AND at.attnum = ad.adnum
        WHERE at.attgenerated <> '' AND pg_get_expr(ad.adbin, ad.adrelid) ~ '(offer_core_complete|offer_data_level)')::int AS cot_sinh`);
  return d;
};
test("DA14B-AC-5 áp 146 hai lần không đổi; STABLE cả hai; 0 đối tượng phụ thuộc", async () => {
  const truoc = await dinhNghia();
  await c.query("BEGIN");
  await napPublic(MIG);
  await napPublic(MIG);
  await c.query("COMMIT");
  assert.deepEqual(await dinhNghia(), truoc, "áp lại 146 không đổi định nghĩa");
  const { rows: [l] } = await c.query(`SELECT count(*)::int n FROM pg_proc p JOIN pg_namespace ns ON ns.oid = p.pronamespace
    WHERE p.proname IN ('offer_core_complete', 'offer_data_level') AND ns.nspname <> 'public'`);
  assert.equal(l.n, 0, "146 chỉ thay hàm của public, không sinh bản ở lược đồ khác");
  assert.deepEqual(await vol(), { offer_core_complete: "s", offer_data_level: "s" });
  const d = await demPhuThuoc();
  assert.deepEqual(d, { chi_muc: 0, view_: 0, view_vat: 0, cot_sinh: 0 }, "không chỉ mục, view, view vật hoá, cột sinh nào dùng hàm bậc");
});
test("DA14B-AC-5 đối chứng dương: phép đếm phụ thuộc thấy được chỉ mục, view, view vật hoá, cột sinh", async () => {
  await voiLuatCu(async () => {   // luật cũ IMMUTABLE nên dựng được chỉ mục biểu thức và cột sinh
    const g = "offer_core_complete('sale', 'apartment', 1, 1, k)";
    await c.query(`CREATE TABLE ${S}.pt (k text)`);
    await c.query(`CREATE INDEX ON ${S}.pt ((${g}))`);
    await c.query(`CREATE VIEW ${S}.pt_v AS SELECT ${g} AS x FROM ${S}.pt`);
    await c.query(`CREATE MATERIALIZED VIEW ${S}.pt_m AS SELECT ${g} AS x FROM ${S}.pt`);
    await c.query(`ALTER TABLE ${S}.pt ADD COLUMN gs boolean GENERATED ALWAYS AS (${g}) STORED`);
    assert.deepEqual(await demPhuThuoc(), { chi_muc: 1, view_: 1, view_vat: 1, cot_sinh: 1 });
  });
});
test("DA14B-AC-5 tệp lùi: cả hai về IMMUTABLE, thân 056, luật cũ; nhánh chỉ thêm 146_* dưới db/migrations", async () => {
  await voiLuatCu(async () => {
    assert.deepEqual(await vol(), { offer_core_complete: "i", offer_data_level: "i" });
    assert.match((await dinhNghia()).a, /p_area_id <> ''/);
    assert.equal(await du(TINH), true, "luật cũ: thị trường đủ lõi");
  });
  const base = execFileSync("git", ["-C", GOC, "merge-base", "HEAD", "origin/main"], { encoding: "utf8" }).trim();
  const doi = execFileSync("git", ["-C", GOC, "diff", "--name-only", base, "HEAD", "--", "db/migrations"], { encoding: "utf8" }).split("\n").filter(Boolean);
  assert.deepEqual(doi, ["db/migrations/146_bac_b1_chi_khu_cap_phuong.sql"]);
});

// ---------- AC-8 ----------
test("DA14B-AC-8 CORE_SQL của DO1 theo luật đang có trong DB: tệp lùi (thân 056) thì cờ area_id theo luật cũ; đột biến luật mới cố định đỏ", async () => {
  // Soát vòng 3 (P1): từ lúc main có mã DA14b tới lúc áp 146, và sau khi lùi, DO1 chạy mỗi giờ trên DB còn thân 056. Cờ area_id
  // phải theo đúng hàm của DB, không thì ngày áp các dòng B1→B0 mang lý do «khac» thay vì «thieu-phuong».
  const co = (dv, id) => { assert.ok(dv.get(`tin:${id}`), `thiếu đơn vị tin:${id}`); return dv.get(`tin:${id}`).core.area_id; };
  await voiLuatCu(async () => {
    const dv = await donViHienTai(c);
    assert.equal(co(dv, "b1-tinh"), true, "DB thân 056: core.area_id của b1-tinh phải true (luật cũ)");
    assert.equal(co(dv, "b1-phuong"), true, "DB thân 056: core.area_id của b1-phuong phải true");
    const dot = await donViHienTai(c, { dotBien: "core-luat-moi-co-dinh" });
    assert.equal(co(dot, "b1-tinh"), false, "đối chứng: luật mới cố định cho b1-tinh false trên DB thân 056 — thước bắt được");
  });
  const dv = await donViHienTai(c);
  assert.equal(co(dv, "b1-tinh"), false, "DB đã áp 146: core.area_id của b1-tinh phải false");
  assert.equal(co(dv, "b1-phuong"), true, "DB đã áp 146: core.area_id của b1-phuong phải true");
});
test("DA14B-AC-8 năm tệp hồ sơ áp; sao-luu.sh ra dump không rỗng; kiem-sau.sql chạy, in 's'; đối chứng luật cũ in 'i'", async () => {
  for (const t of ["README.md", "sao-luu.sh", "so-chay-thu.md", "146-lui.sql", "kiem-sau.sql"])
    assert.ok(existsSync(join(HS, "ap-may-thu", t)), `thiếu ap-may-thu/${t}`);
  assert.match(readFileSync(join(HS, "ap-may-thu/README.md"), "utf8"), /db\/migrations\/146_bac_b1_chi_khu_cap_phuong\.sql/);
  assert.ok(readFileSync(join(HS, "ap-may-thu/README.md"), "utf8").includes(
    "psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -1 < db/migrations/146_bac_b1_chi_khu_cap_phuong.sql"), "README thiếu đúng lệnh áp");
  const ct = process.env.DB_THU_CONTAINER;
  assert.ok(ct, "cần DB_THU_CONTAINER (chạy qua db-thu.sh --chay-trong)");
  const dich = mkdtempSync(join(tmpdir(), "b1-sao-luu-"));
  try {
    execFileSync("bash", [join(HS, "ap-may-thu/sao-luu.sh")], { env: { ...process.env, SAO_LUU_CONTAINER: ct,
      SAO_LUU_DB: new URL(DB_URL).pathname.slice(1), SAO_LUU_DICH: dich }, encoding: "utf8" });
    const tep = readdirSync(dich).filter((f) => f.startsWith("truoc-146-"));
    assert.equal(tep.length, 1);
    assert.ok(statSync(join(dich, tep[0])).size > 0, "dump rỗng");
  } finally { rmSync(dich, { recursive: true, force: true }); }
  const kiem = readFileSync(join(HS, "ap-may-thu/kiem-sau.sql"), "utf8");
  const chay = async () => {
    const r = await c.query(kiem);
    return Object.fromEntries((Array.isArray(r) ? r[0] : r).rows.map((x) => [x.proname, x.provolatile]));
  };
  assert.deepEqual(await chay(), { offer_core_complete: "s", offer_data_level: "s" });
  await voiLuatCu(async () => assert.deepEqual(await chay(), { offer_core_complete: "i", offer_data_level: "i" }));
});
