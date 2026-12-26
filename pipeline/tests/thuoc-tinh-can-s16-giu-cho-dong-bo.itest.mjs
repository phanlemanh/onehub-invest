// thuoc-tinh-can-s16-giu-cho-dong-bo.itest.mjs — hồ sơ bo-phong-ngu-giu-cho (DA84), AC-9: đồng bộ thật (syncOnce của sync-cloud.mjs) từ DB của
// lượt sang một DB thứ hai trong cùng cụm dùng một lần. DB đích dựng từ tệp DDL cloud của kho. Không khoá cloud: chạy qua probes/db.sh DA84-AC-9.
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import pg from "pg";
import { localTypes, syncOnce } from "../sync-cloud.mjs";
import { CAN, TOA, cayBaCan, ghiS16 } from "./giu-cho-cay.mjs";

const URL_DB = process.env.DATABASE_URL ?? "";
const TEN = URL_DB.split("?")[0].split("/").pop();
const DICH = `da84_dich_${process.pid}`;
const urlCua = (db) => { const u = new URL(URL_DB); u.pathname = `/${db}`; return u.toString(); };
const NAM = ["registry_buildings", "registry_building_names", "registry_units", "registry_code_hashes", "registry_building_listing_counts"];
const tep = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
let nguon, dich, sys;

before(async () => {
  assert.match(TEN, /^oneinvest_suite_/, "chỉ chạy trên DB thử của riêng lượt (db/db-thu.sh … --chay-trong)");
  assert.ok(process.env.DB_THU_CONTAINER, "chỉ chạy trong cụm dùng một lần: ca này tạo DB và role của cả cụm");
  sys = new pg.Client({ connectionString: urlCua("postgres") });
  await sys.connect();
  await sys.query(`CREATE DATABASE ${DICH}`);
  nguon = new pg.Client({ connectionString: URL_DB, types: localTypes });
  dich = new pg.Client({ connectionString: urlCua(DICH) });
  await nguon.connect(); await dich.connect();
  await nguon.query("SELECT set_config('onehub.danh_ba_khoa', 'khoa-thu-da84', false)");
  await dich.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN CREATE ROLE anon NOLOGIN; END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$`);
  await dich.query(tep("db/migrations/038_sync_stage.sql"));
  const { rows } = await nguon.query(`SELECT string_agg(format('%I %s', a.attname, format_type(a.atttypid, a.atttypmod)), ', ' ORDER BY a.attnum) AS cot
    FROM pg_attribute a WHERE a.attrelid = 'registry_buildings'::regclass AND a.attnum > 0 AND NOT a.attisdropped`);
  await dich.query(`CREATE TABLE registry_buildings (${rows[0].cot}, PRIMARY KEY (building_key)); CREATE TABLE sale_offers (offer_id text PRIMARY KEY, seller_ref text)`);
  await dich.query(tep("docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql"));
});
after(async () => {
  await nguon?.end(); await dich?.end();
  await sys?.query(`DROP DATABASE IF EXISTS ${DICH} WITH (FORCE)`); await sys?.end();
});

const dong = (r) => (Array.isArray(r) ? [...r].reverse().find((x) => x.rows?.length)?.rows ?? [] : r.rows);
async function dongBo() {
  await nguon.query("SELECT lam_tuoi_ban_chieu()");
  const nhatKy = [];
  const kq = await syncOnce({ local: nguon, exec: async (sql) => dong(await dich.query(sql)), log: (s) => nhatKy.push(s), fill: NAM, env: {},
    sourceEntries: [{ code: "S99", realName: "NguonCaySau", wholeOnly: false }] });
  console.log(`  lượt ${kq.kieu}: gửi ${kq.soGui.registry_units} căn, xoá ${kq.soXoa.registry_units}`);
  return kq;
}
const doc = async () => Object.fromEntries((await dich.query("SELECT unit_key, bedrooms, living_area, bathrooms FROM registry_units")).rows.map((r) => [r.unit_key, [r.bedrooms, r.living_area, r.bathrooms]]));
const SAU = { [CAN.thap]: [null, "240", null], [CAN.shop]: [null, "60", null], [CAN.ho]: ["2", "70", "1"] };

test("DA84-AC-9 lượt đồng bộ kế đưa ô trống sang DB đích; căn hộ giữ số, không căn nào mất; bỏ lượt ấy thì DB đích vẫn 1", async () => {
  await cayBaCan(nguon);
  ghiS16(URL_DB, { truocVong: true });
  const dau = await dongBo();
  assert.equal(dau.kieu, "tron");
  assert.deepEqual(await doc(), { [CAN.thap]: ["1", "240", null], [CAN.shop]: ["1", "60", null], [CAN.ho]: ["2", "70", "1"] }, "tiền đề: DB đích đang có số giữ chỗ");
  assert.equal(ghiS16(URL_DB).giu_cho.tong.rut, 2);
  // Chiều đỏ: đã rút ở nguồn mà chưa đồng bộ thì phép so dưới phải đỏ.
  const chua = await doc();
  assert.throws(() => assert.deepEqual(chua, SAU));
  assert.deepEqual([chua[CAN.thap][0], chua[CAN.shop][0]], ["1", "1"]);
  await dongBo();
  assert.deepEqual(await doc(), SAU);
  assert.deepEqual((await dich.query("SELECT building_key FROM registry_buildings ORDER BY 1")).rows.map((r) => r.building_key), Object.values(TOA).sort());
});
