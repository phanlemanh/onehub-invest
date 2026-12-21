#!/usr/bin/env node
// Thử bước A3 trên cụm Postgres dùng một lần (không chạm cổng 5433, không chạm cloud):
//   bash db/db-thu.sh oneinvest_suite_pb41a --chay-trong node _acceptance/data-api-du-an-cho-inventory/chang-a/thu-nang-db.mjs
// Dựng hai DB: `cu` = lược đồ + dữ liệu của commit đang chạy trên sandbox, `moi` = của cây hiện tại. Nâng `cu` rồi so với `moi`.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chay, napPg, rutLuocDo } from "./nang-db-ban-mau.mjs";

// Main lúc /sync-public 15/12; cây data-api của nó bằng đúng cây commit 2aca8a988 của kho công khai.
const BAN_CU = "e6915e95acb409e9f54e5617afdb634eb5e41005";
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const goc = process.env.TEST_DATABASE_URL_ADMIN;
assert.ok(goc && process.env.DB_THU_CONTAINER, "chỉ chạy qua db/db-thu.sh … --chay-trong");

const pg = napPg();
const url = (db) => Object.assign(new URL(goc), { pathname: `/${db}` }).toString();
const boGd = (s) => s.replace(/^[ \t]*(BEGIN|COMMIT)[ \t]*;[ \t]*$/gim, "");
const cu = (t) => execFileSync("git", ["-C", GOC, "show", `${BAN_CU}:data-api/${t}`], { maxBuffer: 1e8 }).toString();
const nay = (t) => readFileSync(path.join(GOC, "data-api", t), "utf8");
const admin = new pg.Client({ connectionString: goc });
await admin.connect();

async function dung(ten, doc) {
  await admin.query(`CREATE DATABASE ${ten}`);
  const c = new pg.Client({ connectionString: url(ten) });
  await c.connect();
  await c.query(doc("db/schema.sql"));
  await c.query(boGd(doc("seed.sql")));
  return c;
}
/** Vật so: ràng buộc, định nghĩa view, và dòng của các bảng, view danh bạ (bỏ cột giờ và số thứ tự). */
async function anh(c) {
  const q = async (s) => (await c.query(s)).rows.map((r) => JSON.stringify(r)).sort();
  const co = (await c.query("SELECT to_regclass('public.registry_buildings') IS NOT NULL AS co")).rows[0].co;
  const coSo = (await c.query("SELECT to_regclass('public.registry_projects') IS NOT NULL AS co")).rows[0].co;
  return {
    duAn: coSo ? await q("SELECT * FROM registry_projects") : [],
    rangBuoc: await q("SELECT conname, pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conrelid = 'buildings'::regclass"),
    view: await q("SELECT viewname, definition FROM pg_views WHERE schemaname = 'public'"),
    toa: await q("SELECT building_key, status, region_node_id, upi, iso_region, catalog_tier FROM buildings"),
    phatBieu: await q("SELECT resource_name, subject_key, field, value, method FROM field_assertions"),
    ghepToa: await q("SELECT * FROM offer_building"),
    danhBa: co ? await q("SELECT * FROM registry_buildings") : [],
    can: co ? await q("SELECT * FROM registry_units") : [],
    bam: co ? await q("SELECT * FROM registry_code_hashes") : [],
    demTin: co ? await q("SELECT * FROM registry_building_listing_counts") : [],
  };
}

const luocDo = rutLuocDo(nay("db/schema.sql"), nay("seed.sql"));
const im = { luocDo, log: () => {} };
const a = await dung("pb41a_cu", cu);
const b = await dung("pb41a_moi", nay);
try {
  await a.query("INSERT INTO api_clients (org_name, kind, created_by) VALUES ('thu', 'internal', 'thu')");
  const goc0 = await anh(a);
  const dich = await anh(b);
  assert.notDeepEqual(goc0, dich, "đối chứng: DB cũ phải khác DB mới trước khi nâng");
  assert.equal(goc0.danhBa.length, 0);

  assert.equal(await chay(a, { che: "thu", ...im }), 0);
  assert.deepEqual(await anh(a), goc0, "chạy thử không được ghi");
  assert.equal(await chay(a, { che: "ghi", ...im }), 0);
  assert.deepEqual(await anh(a), dich, "nâng xong phải bằng DB dựng mới");
  assert.equal((await a.query("SELECT count(*)::int AS n FROM api_clients")).rows[0].n, 1, "khách của bản mẫu phải còn");
  assert.equal(await chay(a, { che: "ghi", ...im }), 0);
  assert.deepEqual(await anh(a), dich, "chạy lại không đổi gì");
  assert.equal(await chay(a, { che: "lui", ...im }), 0);
  assert.deepEqual(await anh(a), goc0, "lùi xong phải bằng DB cũ");
  console.log("ĐẠT nâng · chạy lại · lùi");

  // Chiều đỏ: DB không mang dấu mẫu thì không câu nào được ghi; một phép kiểm lệch thì cả giao dịch lùi.
  await a.query("DELETE FROM data_api_dataset");
  assert.equal(await chay(a, { che: "ghi", ...im }), 3);
  assert.deepEqual(await anh(a), goc0, "DB lạ phải nguyên vẹn");
  await a.query("INSERT INTO data_api_dataset (environment) VALUES ('test')");
  await a.query("UPDATE units SET status = 'retired'");
  let loi = "";
  assert.equal(await chay(a, { che: "ghi", luocDo, log: (s) => (loi += s) }), 1);
  assert.match(loi, /registry_units: 0, cần 1/);
  assert.deepEqual((await anh(a)).toa, goc0.toa, "lệch thì phải ROLLBACK");
  console.log("ĐẠT chặn DB lạ · lùi khi lệch");
} finally {
  await Promise.all([a.end(), b.end()]);
  await admin.end();
}
