// doi-khong-gian-upi.itest.mjs — PB37 đổi không gian tên mã nhà (data-api-doi-khong-gian-ma-nha): migration <M> (E2 AC-2, E3 AC-3).
// Chạy (cụm PostGIS dùng một lần, không cần khoá):
//   bash db/db-thu.sh oneinvest_suite_pb37 --chay-trong node --test --test-concurrency=1 pipeline/tests/doi-khong-gian-upi.itest.mjs
// Mỗi ca dựng DB con riêng `oneinvest_suite_pb37_<pid>_<n>` trên server mà DATABASE_URL trỏ tới (CREATE DATABASE), bằng
// scripts/ci-db-init.mjs với --migrations <thư mục tạm symlink các tệp số < M (hay ≤ M)>; DB con bị DROP trong finally/after.
// Thiếu DATABASE_URL thì ném lỗi, không rơi về localhost:5433. Số <M> đọc từ tên tệp *_doi_khong_gian_upi.sql, không ghim.
// Migration <M> (và bản chép đột biến) áp bằng cách tách câu như psql rồi chạy từng câu trên một client; câu lỗi đầu tiên dừng
// lượt áp và giao dịch BEGIN … COMMIT của tệp lùi trọn (như psql -v ON_ERROR_STOP=1).
// Tiền tố cũ không viết trơn trong tệp (rào PB37 AC-6): ghép lúc chạy.
import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { after, test } from "node:test";

import pg from "pg";

import { ap172NeuCu, apMigration } from "../lib/ap-172-neu-cu.mjs";
import { ghiGan } from "../lib/ghep-tin-danh-muc-ghi.mjs";
import { resolveOffers } from "../lib/assert.mjs";
import { KHONG_GIAN_UPI, upiToa } from "../lib/danh-ba-vat-the.mjs";
import { bamDongDoi, demBonCot, demSoDong, demView, quetMoiCot } from "../lib/quet-tien-to-upi.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIR_MIG = join(ROOT, "db/migrations");
const CI_INIT = join(ROOT, "scripts/ci-db-init.mjs");
// apMigration (áp tệp như psql -v ON_ERROR_STOP=1, tách câu bằng tachCau của ci-db-init) sống ở lib/ap-172-neu-cu.mjs, dùng chung
// với ap172NeuCu của các test chèn toà trên DB lượt.

/** Tiền tố cũ — bản cũ của upiToa ghép `urn:<tên cũ>:upi:` + `1:VN:<iso>:<khoá>`; ghép lúc chạy, không viết trơn. */
const CU = ["urn", "one" + "hub", "upi", ""].join(":");
const MOI = KHONG_GIAN_UPI;
const upiCu = (iso, khoa) => `${CU}1:VN:${iso}:${khoa}`;

const DB_URL = process.env.DATABASE_URL;
if (!DB_URL) throw new Error("doi-khong-gian-upi.itest: thiếu DATABASE_URL — chạy dưới db/db-thu.sh oneinvest_suite_pb37 --chay-trong");
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL.split("?")[0])) {
  throw new Error("doi-khong-gian-upi.itest: DATABASE_URL phải trỏ DB của riêng lượt oneinvest_suite_*");
}

// Số M và tệp M, đọc từ tên tệp.
const TEP_M = readdirSync(DIR_MIG).filter((f) => /^(\d+)_doi_khong_gian_upi\.sql$/.test(f));
if (TEP_M.length !== 1) throw new Error(`doi-khong-gian-upi.itest: cần đúng một tệp *_doi_khong_gian_upi.sql, có ${TEP_M.length}`);
const M = Number(TEP_M[0].match(/^(\d+)_/)[1]);
const DUONG_M = join(DIR_MIG, TEP_M[0]);
const SQL_M = readFileSync(DUONG_M, "utf8");

const TAM = mkdtempSync(join(tmpdir(), "pb37-itest-"));
const dbTao = new Set();
let soDb = 0;

const urlCua = (ten) => { const u = new URL(DB_URL); u.pathname = `/${ten}`; return u.toString(); };

async function quanTri(fn) {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try { return await fn(c); } finally { await c.end(); }
}

async function xoaDb(ten) {
  if (!/^oneinvest_suite_pb37_[0-9]+_[0-9]+$/.test(ten)) throw new Error(`doi-khong-gian-upi.itest: từ chối xoá DB «${ten}»`);
  await quanTri((c) => c.query(`DROP DATABASE IF EXISTS "${ten}" WITH (FORCE)`));
  dbTao.delete(ten);
}

/**
 * DB con dựng từ mọi migration có số < soMig (hay ≤ soMig khi `gom`), như CI (ci-db-init: bootstrap scripts/ci rồi migration).
 * @returns {Promise<{url: string, ten: string, xoa: () => Promise<void>}>}
 */
export async function dungDbDen(soMig, { gom = false } = {}) {
  const ten = `oneinvest_suite_pb37_${process.pid}_${++soDb}`;
  const thuMuc = mkdtempSync(join(TAM, `mig-${soDb}-`));
  for (const f of readdirSync(DIR_MIG)) {
    const so = f.match(/^(\d+)_.*\.sql$/);
    if (so && (gom ? Number(so[1]) <= soMig : Number(so[1]) < soMig)) symlinkSync(join(DIR_MIG, f), join(thuMuc, f));
  }
  await quanTri((c) => c.query(`CREATE DATABASE "${ten}"`));
  dbTao.add(ten);
  const url = urlCua(ten);
  const r = spawnSync(process.execPath, [CI_INIT, "--migrations", thuMuc], { env: { ...process.env, DATABASE_URL: url }, encoding: "utf8" });
  if (r.status !== 0) {
    await xoaDb(ten);
    throw new Error(`doi-khong-gian-upi.itest: ci-db-init lỗi (mã ${r.status}) dựng ${ten}:\n${r.stdout}\n${r.stderr}`);
  }
  return { url, ten, xoa: () => xoaDb(ten) };
}

/** Bản chép đột biến của M: bỏ đúng một đoạn (phải khớp đúng một lần), ghi ra thư mục tạm. */
function dotBien(ten, bo) {
  const khop = SQL_M.match(new RegExp(bo.source, "g")) ?? [];
  assert.equal(khop.length, 1, `đột biến «${ten}»: mẫu bỏ phải khớp đúng một lần trong ${TEP_M[0]}, khớp ${khop.length}`);
  const sql = SQL_M.replace(bo, "");
  assert.notEqual(sql, SQL_M, `đột biến «${ten}» không đổi tệp`);
  const tep = join(TAM, `${M}_dot_bien_${ten}.sql`);
  writeFileSync(tep, sql);
  return tep;
}

/** Bộ soát quét rộng: mọi chỗ còn tiền tố cũ → lỗi gọi tên <bảng>.<cột> đầu tiên. */
function kiemQuet(trung) {
  if (trung.length) throw new Error(`PB37 còn tiền tố cũ: ${trung.map((t) => `${t.bang}.${t.cot}`).join(", ")}`);
}

/** Lỗi của một câu (null nếu qua), câu chạy trong SAVEPOINT để giao dịch ngoài còn dùng được. */
async function loiCua(c, sql, p = []) {
  await c.query("SAVEPOINT sp");
  try {
    await c.query(sql, p);
    await c.query("RELEASE SAVEPOINT sp");
    return null;
  } catch (e) {
    await c.query("ROLLBACK TO SAVEPOINT sp");
    return e;
  }
}

const CROCK = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
let demKhoa = 0;
/** Khoá danh bạ đúng khuôn, xác định theo số đếm. */
const khoa = (tien) => `${tien}_01JD${String(++demKhoa).padStart(22, "0").split("").map((d) => CROCK[Number(d)]).join("")}`;

async function nutVung(c, ten) {
  const { rows: [r] } = await c.query(
    `INSERT INTO asset_nodes (node_type, name, slug) VALUES ('project', $1, $1) RETURNING id`, [ten]);
  return r.id;
}
async function chenToa(c, vung, upiCua, iso = "VN-HN") {
  const k = khoa("bld");
  const upi = upiCua(iso, k);
  await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, $4, 'xac_minh')`,
    [k, vung, upi, iso]);
  return { k, upi };
}
async function chenTin(c, offer_id, posts) {
  await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, property_type, bedrooms, area_m2, post_ids)
                 VALUES ($1, 'sale', now(), now(), 'S03', 'apartment', 2, 70, $2)`, [offer_id, posts]);
}
/** Dòng phát biểu gắn toà như bộ ghép PL20 (dongPhatBieu): S03:<bài>, universal_property_id, lớp suy luận. */
const dongToa = (post, upi, rule_id = "ghep-toa-cot") => ({
  subject_key: `S03:${post}`, field: "universal_property_id", value: upi, evidence_tier: "inferred",
  method: rule_id === "ghep-toa-model" ? "e2_llm" : "e1_rule", method_version: "ghep-toa@1", rule_id, evidence: { pb37: post },
});

after(async () => {
  for (const ten of [...dbTao]) await xoaDb(ten).catch((e) => console.error(`không xoá được ${ten}: ${e.message}`));
  rmSync(TAM, { recursive: true, force: true });
});

// ───── AC-2: DB dựng tới M chỉ nhận khuôn mới; rào chỉ-thêm còn sống ─────
test("PB37-AC-2 DB chỉ nhận khuôn mới", async () => {
  const db = await dungDbDen(M, { gom: true });
  const c = new pg.Client({ connectionString: db.url });
  await c.connect();
  try {
    const vung = await nutVung(c, "pb37-ac2");
    await c.query("BEGIN");
    // 1. Toà khuôn mới (đúc bằng upiToa) vào được.
    const moi = khoa("bld");
    assert.equal(await loiCua(c, `INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
        VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`, [moi, vung, upiToa("VN-HN", moi)]), null, "ô 1: toà khuôn mới phải vào được");
    // 2. Toà khuôn cũ bị từ chối. Postgres xét CHECK theo thứ tự tên (khop_khoa < khuon), mã cũ vi phạm cả hai nên câu chèn
    //    thường gọi tên khop_khoa; để thấy riêng buildings_upi_khuon, tạm gỡ khop_khoa trong savepoint rồi chèn lại.
    const cu = khoa("bld");
    const thamCu = [cu, vung, upiCu("VN-HN", cu)];
    const sqlChen = `INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`;
    const eCu = await loiCua(c, sqlChen, thamCu);
    assert.ok(eCu, "ô 2: toà khuôn cũ phải bị từ chối");
    assert.equal(eCu.code, "23514", `ô 2: phải là vi phạm CHECK, nhận ${eCu.code} ${eCu.message}`);
    await c.query("SAVEPOINT rieng_khuon");
    await c.query("ALTER TABLE buildings DROP CONSTRAINT buildings_upi_khop_khoa");
    const eKhuon = await loiCua(c, sqlChen, thamCu);
    await c.query("ROLLBACK TO SAVEPOINT rieng_khuon");
    assert.ok(eKhuon, "ô 2: toà khuôn cũ phải bị buildings_upi_khuon từ chối");
    assert.match(eKhuon.message, /buildings_upi_khuon/, `ô 2: thông điệp phải gọi tên buildings_upi_khuon, nhận «${eKhuon.message}»`);
    // 3. Toà khuôn mới mà upi lệch iso_region → buildings_upi_khop_khoa.
    const lech = khoa("bld");
    const eLech = await loiCua(c, `INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier)
        VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`, [lech, vung, upiToa("VN-SG", lech)]);
    assert.ok(eLech, "ô 3: toà lệch iso_region phải bị từ chối");
    assert.match(eLech.message, /buildings_upi_khop_khoa/, `ô 3: thông điệp phải gọi tên buildings_upi_khop_khoa, nhận «${eLech.message}»`);
    // 4. Hai câu UPDATE bị rào chỉ-thêm từ chối; đối chứng dương: UPDATE status vẫn qua.
    await c.query("COMMIT");
    await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, property_type, bedrooms, area_m2, post_ids)
                   VALUES ('pb37-ac2', 'sale', now(), now(), 'S03', 'apartment', 2, 70, ARRAY['pb37ac2'])`);
    await ghiGan(c, [dongToa("pb37ac2", upiToa("VN-HN", moi))]);
    const toa2 = khoa("bld");
    await c.query(`INSERT INTO buildings (building_key, region_node_id, upi, iso_region, catalog_tier) VALUES ($1, $2, $3, 'VN-HN', 'xac_minh')`,
      [toa2, vung, upiToa("VN-HN", toa2)]);
    await c.query("BEGIN");
    const eUpi = await loiCua(c, `UPDATE buildings SET upi = $2 WHERE building_key = $1`, [moi, upiToa("VN-SG", moi)]);
    assert.ok(eUpi, "ô 4a: UPDATE buildings SET upi phải bị từ chối");
    assert.match(eUpi.message, /chỉ thêm/, `ô 4a: phải là rào chỉ-thêm, nhận «${eUpi.message}»`);
    const eVal = await loiCua(c, `UPDATE field_assertions SET value = $1 WHERE field = 'universal_property_id' AND subject_key = 'S03:pb37ac2'`,
      [upiToa("VN-HN", toa2)]);
    assert.ok(eVal, "ô 4b: UPDATE field_assertions SET value phải bị từ chối");
    assert.match(eVal.message, /chỉ thêm/, `ô 4b: phải là rào chỉ-thêm, nhận «${eVal.message}»`);
    const eStatus = await loiCua(c, `UPDATE buildings SET status = 'retired' WHERE building_key = $1`, [toa2]);
    assert.equal(eStatus, null, `đối chứng dương: UPDATE status phải qua, nhận «${eStatus?.message}»`);
    await c.query("ROLLBACK");
    // Hai trigger bật.
    const trangThai = async () => Object.fromEntries((await c.query(`SELECT tgname, tgenabled FROM pg_trigger
       WHERE (tgrelid, tgname) IN (('buildings'::regclass, 'buildings_chi_them_dong'), ('field_assertions'::regclass, 'field_assertions_guard'))`))
      .rows.map((r) => [r.tgname, r.tgenabled]));
    assert.deepEqual(await trangThai(), { buildings_chi_them_dong: "O", field_assertions_guard: "O" }, "hai rào chỉ-thêm phải bật sau migration");

    // Chiều đỏ: bản chép bỏ câu ENABLE của từng trigger → khối tự kiểm cuối RAISE gọi đúng tên, giao dịch lùi, trigger vẫn bật.
    for (const [ten, bo] of [
      ["buildings_chi_them_dong", /ALTER TABLE buildings ENABLE TRIGGER buildings_chi_them_dong;\n/],
      ["field_assertions_guard", /ALTER TABLE field_assertions ENABLE TRIGGER field_assertions_guard;\n/],
    ]) {
      const tep = dotBien(`bo-enable-${ten}`, bo);
      await assert.rejects(apMigration(db.url, tep), (e) => {
        assert.match(e.message, new RegExp(`PB37 rào chỉ-thêm tắt sau migration: ${ten}`),
          `chiều đỏ bỏ ENABLE ${ten}: thông điệp lệch «${e.message}»`);
        return true;
      }, `chiều đỏ bỏ ENABLE ${ten}: áp phải lỗi`);
      assert.deepEqual(await trangThai(), { buildings_chi_them_dong: "O", field_assertions_guard: "O" },
        `chiều đỏ bỏ ENABLE ${ten}: giao dịch phải lùi trọn, trigger vẫn bật`);
    }
  } finally {
    await c.end();
    await db.xoa();
  }
});

/**
 * Fixture AC-3 trên DB dừng ở M-1, qua đường ghi thật: toà mã cũ (bản cũ của upiToa), phát biểu ghép toà qua bộ ghi PL20 (ghiGan →
 * trigger INSERT 082 đòi toà đang hoạt động), một dòng rút bằng lượt ghiGan kế (đường rút của guard), một toà gộp (UPDATE status
 * được phép), field_provenance của tin S03 mang hai gợi ý goi_y do chính bộ phân xử resolve_offer_fields dựng.
 */
async function dungFixture(c) {
  const vung = await nutVung(c, "pb37-ac3");
  const t1 = await chenToa(c, vung, upiCu);
  const t2 = await chenToa(c, vung, upiCu);
  const t3 = await chenToa(c, vung, upiCu);
  const t4 = await chenToa(c, vung, upiCu, "VN-SG");
  await chenTin(c, "pb37-a", ["pb37a1", "pb37a2"]);
  await chenTin(c, "pb37-b", ["pb37b"]);
  await chenTin(c, "pb37-c", ["pb37c"]);
  await ghiGan(c, [dongToa("pb37a1", t1.upi), dongToa("pb37a2", t2.upi, "ghep-toa-chu-model"), dongToa("pb37b", t2.upi),
    dongToa("pb37c", t4.upi)]);
  // Lượt kế: bài pb37b đổi toà → dòng cũ bị rút (retracted_at + retract_reason), dòng mới chèn.
  await ghiGan(c, [dongToa("pb37a1", t1.upi), dongToa("pb37a2", t2.upi, "ghep-toa-chu-model"), dongToa("pb37b", t3.upi),
    dongToa("pb37c", t4.upi)]);
  await c.query(`UPDATE buildings SET status = 'merged', merged_into = $2 WHERE building_key = $1`, [t3.k, t1.k]);
  await c.query(`INSERT INTO ops_audit (actor, action, detail) VALUES ('test:pb37', 'phat-bieu:cat-chuyen', '{}')`);
  await resolveOffers(c, ["pb37-a", "pb37-b", "pb37-c"]);
  const { rows: [fp] } = await c.query(`SELECT field_provenance -> 'universal_property_id' -> 'goi_y' AS g FROM sale_offer_records WHERE offer_id = 'pb37-a'`);
  assert.equal(fp.g?.length, 2, `fixture: tin pb37-a phải có hai gợi ý goi_y, có ${JSON.stringify(fp.g)}`);
  assert.ok(fp.g.every((x) => x.v.startsWith(CU)), "fixture: hai gợi ý phải mang tiền tố cũ");
  const { rows: [rut] } = await c.query(`SELECT count(*)::int AS n FROM field_assertions WHERE field = 'universal_property_id' AND retracted_at IS NOT NULL`);
  assert.equal(rut.n, 1, "fixture: phải có đúng một phát biểu đã rút");
  return { t1, t2, t3, t4 };
}

/** Cặp (khoá, giá trị) của ba nơi mang mã nhà. */
async function capDong(c) {
  const q = async (sql) => (await c.query(sql)).rows;
  return {
    buildings: await q(`SELECT building_key AS k, upi AS v FROM buildings ORDER BY building_key COLLATE "C"`),
    fa_value: await q(`SELECT id::text AS k, value AS v FROM field_assertions WHERE field = 'universal_property_id' ORDER BY id`),
    fa_value_key: await q(`SELECT id::text AS k, value_key AS v FROM field_assertions WHERE field = 'universal_property_id' ORDER BY id`),
    sor: await q(`SELECT offer_id AS k, field_provenance::text AS v FROM sale_offer_records ORDER BY offer_id COLLATE "C"`),
  };
}
const soRut = async (c) => Number((await c.query(`SELECT count(*) AS n FROM field_assertions WHERE retracted_at IS NOT NULL`)).rows[0].n);
const dinhNghiaCheck = async (c) => Object.fromEntries((await c.query(`SELECT conname, pg_get_constraintdef(oid) AS d FROM pg_constraint
   WHERE conrelid = 'buildings'::regclass AND conname IN ('buildings_upi_khuon', 'buildings_upi_khop_khoa')`)).rows.map((r) => [r.conname, r.d]));

// ───── AC-3: migration đổi trọn dữ liệu, giữ số dòng và mối nối ─────
test("PB37-AC-3 migration đổi trọn dữ liệu", async () => {
  const db = await dungDbDen(M);
  const c = new pg.Client({ connectionString: db.url });
  await c.connect();
  try {
    await dungFixture(c);
    const truoc = {
      bon: await demBonCot(c, `${CU}%`), soDong: await demSoDong(c), view: await demView(c), rut: await soRut(c), cap: await capDong(c),
    };
    assert.ok(Object.values(truoc.bon).every((n) => n > 0), `trước áp: cả bốn cột phải có tiền tố cũ, có ${JSON.stringify(truoc.bon)}`);
    assert.ok(truoc.view.offer_building > 0 && truoc.view.offer_registry_link > 0 && truoc.view.registry_buildings > 0,
      `trước áp: ba view phải có dòng, có ${JSON.stringify(truoc.view)}`);

    await apMigration(db.url, DUONG_M);

    assert.deepEqual(await demBonCot(c, `${CU}%`), { buildings_upi: 0, fa_value: 0, fa_value_key: 0, sor_provenance: 0 },
      "sau áp: bốn cột không còn tiền tố cũ");
    kiemQuet(await quetMoiCot(c, `${CU}%`));
    assert.deepEqual(await demSoDong(c), truoc.soDong, "sau áp: số dòng mọi bảng (kể cả history_*) phải bằng trước");
    assert.deepEqual(await demView(c), truoc.view, "sau áp: số dòng ba view phải bằng trước");
    assert.equal(await soRut(c), truoc.rut, "sau áp: số phát biểu đã rút phải bằng trước");
    const sau = await capDong(c);
    const doi = (s) => s.split(CU).join(MOI);
    for (const noi of ["buildings", "fa_value", "fa_value_key"]) {
      assert.deepEqual(sau[noi], truoc.cap[noi].map((r) => ({ k: r.k, v: doi(r.v) })), `sau áp: ${noi} mỗi giá trị mới = giá trị cũ thay đúng tiền tố`);
    }
    assert.deepEqual(sau.sor.map((r) => [r.k, JSON.parse(r.v)]), truoc.cap.sor.map((r) => [r.k, JSON.parse(doi(r.v))]),
      "sau áp: field_provenance mỗi giá trị mới = giá trị cũ thay đúng tiền tố");
    const check = await dinhNghiaCheck(c);
    assert.ok(check.buildings_upi_khuon?.includes(MOI) && check.buildings_upi_khop_khoa?.includes(MOI), `sau áp: hai CHECK khuôn mới, có ${JSON.stringify(check)}`);

    // Áp lần hai: không đổi dòng nào.
    const bam1 = await bamDongDoi(c);
    const soDong1 = await demSoDong(c);
    await apMigration(db.url, DUONG_M);
    assert.deepEqual(await demSoDong(c), soDong1, "áp lần hai: số dòng không đổi");
    assert.deepEqual(await bamDongDoi(c), bam1, "áp lần hai: băm dòng đổi không đổi");
    assert.deepEqual(await dinhNghiaCheck(c), check, "áp lần hai: hai CHECK như lần một");
  } finally {
    await c.end();
    await db.xoa();
  }
});

// ───── AC-3 chiều đỏ: thiếu bước field_provenance thì lùi trọn; mã cũ ngoài bốn cột thì bộ quét gọi tên ─────
test("PB37-AC-3 chiều đỏ: thiếu bước đổi và mã cũ ngoài bốn cột", async () => {
  const db = await dungDbDen(M);
  const c = new pg.Client({ connectionString: db.url });
  await c.connect();
  try {
    await dungFixture(c);
    const checkTruoc = await dinhNghiaCheck(c);
    assert.ok(checkTruoc.buildings_upi_khuon?.includes(CU) && checkTruoc.buildings_upi_khop_khoa?.includes(CU), "DB ở M-1 phải mang hai CHECK cũ");
    const bonTruoc = await demBonCot(c, `${CU}%`);
    const bamTruoc = await bamDongDoi(c);

    // (a) Bản chép bỏ câu UPDATE sale_offer_records → RAISE gọi tên cột, giao dịch lùi trọn: CHECK cũ còn, dữ liệu như trước.
    const tep = dotBien("bo-doi-field-provenance", /UPDATE sale_offer_records\n[^;]*;\n/);
    await assert.rejects(apMigration(db.url, tep), (e) => {
      assert.match(e.message, /PB37 còn tiền tố cũ: sale_offer_records\.field_provenance/, `(a): thông điệp lệch «${e.message}»`);
      return true;
    }, "(a): áp bản thiếu bước đổi field_provenance phải lỗi");
    assert.deepEqual(await dinhNghiaCheck(c), checkTruoc, "(a): DB phải còn hai CHECK cũ (giao dịch lùi trọn)");
    assert.deepEqual(await demBonCot(c, `${CU}%`), bonTruoc, "(a): bốn cột phải như trước");
    assert.deepEqual(await bamDongDoi(c), bamTruoc, "(a): dòng mang mã nhà phải như trước");

    // (b) Áp M thật, rồi cấy một mã cũ vào bảng ngoài bốn cột (jsonb lồng) → bộ quét rộng gọi đúng <bảng>.<cột>.
    await apMigration(db.url, DUONG_M);
    kiemQuet(await quetMoiCot(c, `${CU}%`));
    await c.query(`INSERT INTO ops_audit (actor, action, detail) VALUES ('test:pb37', 'pb37-cay', jsonb_build_object('ghi_chu', jsonb_build_object('upi', $1::text)))`,
      [upiCu("VN-HN", khoa("bld"))]);
    const trung = await quetMoiCot(c, `${CU}%`);
    assert.deepEqual(trung.map((t) => `${t.bang}.${t.cot}`), ["ops_audit.detail"], `(b): bộ quét phải chỉ đúng ops_audit.detail, có ${JSON.stringify(trung)}`);
    assert.throws(() => kiemQuet(trung), /PB37 còn tiền tố cũ: ops_audit\.detail/, "(b): ca quét phải đỏ gọi tên ops_audit.detail");
  } finally {
    await c.end();
    await db.xoa();
  }
});

// ───── ap172NeuCu (đường tự áp của các test chèn toà trên DB lượt): hai lượt song song chỉ áp một lần ─────
test("PB37 ap172NeuCu chạy hai lần song song", async () => {
  const db = await dungDbDen(M);
  const c = new pg.Client({ connectionString: db.url });
  await c.connect();
  try {
    const truoc = await dinhNghiaCheck(c);
    assert.ok(truoc.buildings_upi_khuon?.includes(CU), `DB ở M-1 phải mang CHECK cũ, có ${JSON.stringify(truoc)}`);
    const kq = await Promise.all([ap172NeuCu(db.url), ap172NeuCu(c)]);
    assert.deepEqual(kq.map((k) => k.da_ap).sort(), [false, true], `đúng một lượt áp, có ${JSON.stringify(kq)}`);
    assert.ok(kq.every((k) => typeof k.giay === "number" && k.giay >= 0), `giây phải là số, có ${JSON.stringify(kq)}`);
    const sau = await dinhNghiaCheck(c);
    assert.ok(sau.buildings_upi_khuon?.includes(MOI) && sau.buildings_upi_khop_khoa?.includes(MOI), `sau: hai CHECK khuôn mới, có ${JSON.stringify(sau)}`);
    // Lượt thứ ba: khuôn mới, không làm gì.
    assert.equal((await ap172NeuCu(db.url)).da_ap, false, "lượt thứ ba trên DB đã khuôn mới không được áp lại");
  } finally {
    await c.end();
    await db.xoa();
  }
});
