// ban-chieu-tinh-san.itest.mjs — DN8 sửa đồng bộ danh bạ (danh-ba-len-cloud-sua-dong-bo) AC-1, AC-2: migration 175, bốn bảng chiếu
// tính sẵn và hàm lam_tuoi_ban_chieu() (dựng bảng _moi rồi đổi tên trong lock_timeout 5 s).
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4b --chay node --test --test-concurrency=1 pipeline/tests/ban-chieu-tinh-san.itest.mjs
// DB của riêng lượt (chép máy thu). Khoá HMAC là khoá thử sinh mỗi lượt, đặt bằng GUC phiên. Các ca chạy TUẦN TỰ theo thứ tự tệp:
// ca «sau-huy» chỉ kiểm không sót gì; lượt làm tươi lành ngay sau nó là ca «doc-trong-luc-dung». Thông điệp ghim «DN8-AC-n …»,
// không in mã hay khoá.
import { strict as assert } from "node:assert";
import { randomBytes } from "node:crypto";
import { after, before, test } from "node:test";

import pg from "pg";

import { apDanhBaCloud, sqlMig } from "../lib/ap-danh-ba-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL.split("?")[0])) {
  throw new Error("ban-chieu-tinh-san.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
}
const KHOA = randomBytes(24).toString("hex");
/** Bảng chiếu → view tính của nó; khoá chính như bảng cloud. */
const CAP = [
  ["registry_building_names", "v_chieu_building_names", ["building_key", "name"]],
  ["registry_units", "v_chieu_units", ["unit_key"]],
  ["registry_code_hashes", "v_chieu_code_hashes", ["code_hmac", "object_key"]],
  ["registry_building_listing_counts", "v_chieu_listing_counts", ["building_key"]],
];
const KHOA_TU_VAN = "SELECT pg_advisory_lock(hashtext('lam_tuoi_ban_chieu'))";

let c;
const moPhien = async (coKhoa = true) => {
  const k = new pg.Client({ connectionString: DB_URL });
  await k.connect();
  await k.query("SELECT set_config('onehub.danh_ba_khoa', $1, false)", [coKhoa ? KHOA : ""]);
  return k;
};
const motGiaTri = async (k, sql, p = []) => Object.values((await k.query(sql, p)).rows[0])[0];
const oid = (k, t) => motGiaTri(k, "SELECT to_regclass($1)::oid::int AS o", [`public.${t}`]);
const lamLuc = (k) => motGiaTri(k, "SELECT lam_luc::text FROM danh_ba_chieu_phien");
/** Bảng tạm còn sót của pha dựng hay đổi tên. */
const bangSot = (k) => motGiaTri(k, `SELECT count(*)::int FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r' AND c.relname LIKE 'registry\\_%' AND (c.relname LIKE '%\\_moi' OR c.relname LIKE '%\\_cu')`);
/** Hiệu hai chiều giữa bảng chiếu và view tính của nó (EXCEPT ALL). */
async function lech(k, bang, view) {
  const thua = await motGiaTri(k, `SELECT count(*)::int FROM (TABLE ${bang} EXCEPT ALL TABLE ${view}) x`);
  const thieu = await motGiaTri(k, `SELECT count(*)::int FROM (TABLE ${view} EXCEPT ALL TABLE ${bang}) x`);
  return { thua, thieu };
}
/** Chờ tới khi phiên `pid` đang ngủ trong pg_sleep (pha giữa dựng và đổi tên). */
async function choNgu(pid, giayToiDa = 3600) {
  for (let i = 0; i < giayToiDa * 4; i++) {
    const w = await motGiaTri(c, "SELECT wait_event FROM pg_stat_activity WHERE pid = $1", [pid]);
    if (w === "PgSleep") return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("DN8-AC-2 phiên làm tươi không tới pha chờ trước đổi tên");
}

before(async () => {
  await apDanhBaCloud(DB_URL, { khoa: KHOA });
  c = await moPhien();
});
after(async () => { await c?.end(); });

test("DN8-AC-1/khop-view: bốn bảng chiếu bằng đúng view tính của chúng, hai chiều", async () => {
  for (const [bang, view] of CAP) {
    const { thua, thieu } = await lech(c, bang, view);
    assert.deepEqual({ thua, thieu }, { thua: 0, thieu: 0 }, `DN8-AC-1 ${bang} thừa ${thua} thiếu ${thieu}`);
  }
  const soCan = await motGiaTri(c, "SELECT count(*)::int FROM registry_units");
  assert.ok(soCan > 0, "DN8-AC-1 registry_units rỗng sau làm tươi — DB lượt không có căn, phép so không phân biệt gì");
});

test("DN8-AC-1/do-chieu: bớt một dòng registry_units thì phép so lệch đúng bảng ấy (chiều đỏ)", async () => {
  await c.query("BEGIN");
  try {
    await c.query("DELETE FROM registry_units WHERE unit_key = (SELECT min(unit_key) FROM registry_units)");
    const { thua, thieu } = await lech(c, "registry_units", "v_chieu_units");
    assert.deepEqual({ thua, thieu }, { thua: 0, thieu: 1 }, `DN8-AC-1 chiều đỏ registry_units thừa ${thua} thiếu ${thieu}`);
  } finally {
    await c.query("ROLLBACK");
  }
});

test("DN8-AC-1/khoa-chinh: khoá chính như bảng cloud; registry_buildings vẫn là view", async () => {
  for (const [bang, , cot] of CAP) {
    const { rows } = await c.query(
      `SELECT c.relkind, i.indexrelid::regclass::text AS ten,
              array(SELECT a.attname::text FROM unnest(i.indkey) WITH ORDINALITY k(n, o)
                    JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = k.n ORDER BY k.o) AS cot
         FROM pg_class c JOIN pg_index i ON i.indrelid = c.oid AND i.indisprimary
        WHERE c.oid = to_regclass($1)`, [`public.${bang}`]);
    assert.equal(rows.length, 1, `DN8-AC-1 ${bang} không có khoá chính`);
    assert.equal(rows[0].relkind, "r", `DN8-AC-1 ${bang} phải là bảng`);
    assert.deepEqual(rows[0].cot, cot, `DN8-AC-1 ${bang} khoá chính ${rows[0].cot}`);
    assert.equal(rows[0].ten, `${bang}_pkey`, `DN8-AC-1 ${bang} tên khoá chính ${rows[0].ten}`);
  }
  assert.equal(await motGiaTri(c, "SELECT relkind::text FROM pg_class WHERE oid = 'public.registry_buildings'::regclass"), "v",
    "DN8-AC-1 registry_buildings phải giữ là view");
});

test("DN8-AC-1/ap-hai-lan: áp 175 lần nữa không lỗi, số dòng bốn bảng không đổi; apDanhBaCloud gọi lại không áp 173/174", async () => {
  const dem = async () => Promise.all(CAP.map(([b]) => motGiaTri(c, `SELECT count(*)::int FROM ${b}`)));
  const truoc = await dem();
  await c.query(sqlMig("175_ban_chieu_tinh_san.sql"));
  assert.deepEqual(await dem(), truoc, "DN8-AC-1 áp 175 lần hai đổi số dòng");
  await apDanhBaCloud(DB_URL, { khoa: KHOA }); // DN8-RF/ap-sau-175: 173/174 trên bảng sẽ lỗi nếu bị áp lại
  assert.deepEqual(await dem(), truoc, "DN8-AC-1 gọi lại apDanhBaCloud cùng khoá đổi số dòng (không được làm tươi lại)");
});

test("DN8-AC-2/khoa-vang: không có khoá HMAC → lỗi gọi tên GUC, không đổi gì, không sót bảng", async () => {
  const k = await moPhien(false);
  try {
    const truoc = { lam: await lamLuc(c), oid: await oid(c, "registry_units") };
    await assert.rejects(k.query("SELECT lam_tuoi_ban_chieu()"), /onehub\.danh_ba_khoa/, "DN8-AC-2 thiếu khoá phải lỗi gọi tên GUC");
    assert.deepEqual({ lam: await lamLuc(c), oid: await oid(c, "registry_units") }, truoc, "DN8-AC-2 thiếu khoá mà bản chiếu đổi");
    assert.equal(await bangSot(c), 0, "DN8-AC-2 thiếu khoá mà còn sót bảng _moi/_cu");
  } finally {
    await k.end();
  }
});

test("DN8-RF/dang-chay: lượt khác đang giữ khoá tư vấn → lỗi «đang có lượt làm tươi khác»", async () => {
  const giu = await moPhien();
  try {
    await giu.query(KHOA_TU_VAN);
    await assert.rejects(c.query("SELECT lam_tuoi_ban_chieu()"), /đang có lượt làm tươi khác/, "DN8-RF hai lượt làm tươi chồng nhau");
  } finally {
    await giu.end();
  }
});

test("DN8-RF/sau-huy: lượt làm tươi bị huỷ giữa chừng không sót bảng _moi/_cu, bản chiếu giữ nguyên", async () => {
  const k = await moPhien();
  try {
    const truoc = { lam: await lamLuc(c), oid: await oid(c, "registry_units") };
    await k.query("SET statement_timeout = '1s'; SET onehub.chieu_cho_truoc_doi_ten = '3'");
    await assert.rejects(k.query("SELECT lam_tuoi_ban_chieu()"), /statement timeout/, "DN8-RF lượt phải bị huỷ bởi statement_timeout");
    assert.deepEqual({ lam: await lamLuc(c), oid: await oid(c, "registry_units") }, truoc, "DN8-RF lượt bị huỷ mà bản chiếu đổi");
    assert.equal(await bangSot(c), 0, "DN8-RF lượt bị huỷ mà còn sót bảng _moi/_cu");
  } finally {
    await k.end();
  }
});

test("DN8-AC-2/doc-trong-luc-dung: trong lúc dựng, người đọc thấy bản cũ không lỗi; xong thì thấy bản mới, không sót bảng", async () => {
  const b = await moPhien();
  const a = await moPhien();
  try {
    const oidCu = await oid(a, "registry_units");
    const lamCu = await lamLuc(a);
    await b.query("SET onehub.chieu_cho_truoc_doi_ten = '5'");
    const pidB = await motGiaTri(b, "SELECT pg_backend_pid()");
    const lamTuoi = b.query("SELECT lam_tuoi_ban_chieu()");
    await choNgu(pidB);
    await a.query("SET lock_timeout = '2s'");
    const soCu = await motGiaTri(a, "SELECT count(*)::int FROM registry_units");
    assert.ok(soCu > 0, "DN8-AC-2 đọc trong lúc dựng ra rỗng");
    assert.equal(await oid(a, "registry_units"), oidCu, "DN8-AC-2 trong lúc dựng mà bảng đã đổi");
    await lamTuoi;
    assert.notEqual(await oid(a, "registry_units"), oidCu, "DN8-AC-2 làm tươi xong mà registry_units vẫn là bảng cũ");
    assert.ok((await lamLuc(a)) > lamCu, "DN8-AC-2 làm tươi xong mà lam_luc không đổi");
    assert.equal(await bangSot(a), 0, "DN8-AC-2 làm tươi xong còn sót bảng _moi/_cu");
  } finally {
    await a.end();
    await b.end();
  }
});

test("DN8-AC-2/doc-giu-bang: người đọc giữ registry_units → lượt làm tươi lỗi lock timeout, bản cũ giữ nguyên, người đọc đọc tiếp", async () => {
  const a = await moPhien();
  const b = await moPhien();
  try {
    const truoc = { lam: await lamLuc(c), oid: await oid(c, "registry_units") };
    await a.query("BEGIN");
    await a.query("SELECT 1 FROM registry_units LIMIT 1");
    await assert.rejects(b.query("SELECT lam_tuoi_ban_chieu()"), /lock timeout/, "DN8-AC-2 đổi tên phải chịu lock_timeout");
    assert.ok((await motGiaTri(a, "SELECT count(*)::int FROM registry_units")) > 0, "DN8-AC-2 người đọc không đọc tiếp được");
    await a.query("COMMIT");
    assert.deepEqual({ lam: await lamLuc(c), oid: await oid(c, "registry_units") }, truoc, "DN8-AC-2 lượt lỗi mà bản chiếu đổi");
    assert.equal(await bangSot(c), 0, "DN8-AC-2 lượt lỗi còn sót bảng _moi/_cu");
  } finally {
    await a.end();
    await b.end();
  }
});

test("DN8-AC-2/do-truncate: bản thử TRUNCATE trên bảng thật ở pha dựng chặn người đọc (chiều đỏ)", async () => {
  const schema = `dn8t${process.pid}`;
  const b = await moPhien();
  const a = await moPhien();
  try {
    await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE; CREATE SCHEMA ${schema}`);
    await c.query(`CREATE FUNCTION ${schema}.lam_tuoi_truncate() RETURNS void LANGUAGE plpgsql AS $$
      BEGIN TRUNCATE public.registry_units; PERFORM pg_sleep(5); RAISE EXCEPTION 'dn8 thử: lùi để giữ dữ liệu'; END $$`);
    const pidB = await motGiaTri(b, "SELECT pg_backend_pid()");
    const chay = b.query(`SELECT ${schema}.lam_tuoi_truncate()`).catch((e) => e);
    await choNgu(pidB, 60);
    await a.query("SET lock_timeout = '2s'");
    await assert.rejects(a.query("SELECT count(*) FROM registry_units"), /lock timeout/,
      "DN8-AC-2 chiều đỏ: TRUNCATE ở pha dựng phải chặn người đọc registry_units (lock timeout)");
    const loi = await chay;
    assert.match(String(loi?.message), /dn8 thử/, "DN8-AC-2 bản thử phải lùi");
  } finally {
    await a.end();
    await b.end();
    await c.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
  }
});
