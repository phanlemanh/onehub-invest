// so-du-an-ddl.itest.mjs — PB41 data-api-du-an-cho-inventory AC-5 (E7): tệp DDL cloud của registry_projects khớp view 180, áp lại được,
// không mở quyền đọc công khai, cấp đúng quyền cho sync_swap.
// Chạy (M5): bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ddl-cloud — cụm PostGIS dùng một lần.
// Mọi ca trong BEGIN … ROLLBACK; tệp cloud áp vào lược đồ tạm (search_path), không đụng public.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { COT_SO_DU_AN } from "../sync-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("so-du-an-ddl.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const doc = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const DDL = doc("docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql");
const GRANT = doc("docs/ops/cloud-grant-2026-12-21-so-du-an-sync-swap.sql");
const BANG = "registry_projects";
const SCH = `pb41d_${process.pid}`;

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await c.query(doc("db/migrations/180_so_du_an_cong_khai.sql"));
});
after(async () => { await c?.end(); });

async function ca(fn) {
  await c.query("BEGIN");
  try {
    for (const r of ["anon", "authenticated", "sync_swap"]) {
      if (!(await c.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [r])).rowCount) await c.query(`CREATE ROLE ${r} NOLOGIN`);
    }
    await c.query(`CREATE SCHEMA ${SCH}`);
    // Như Supabase: bảng mới được cấp sẵn quyền đọc cho anon/authenticated — DDL phải tự thu lại.
    await c.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA ${SCH} GRANT SELECT ON TABLES TO anon, authenticated`);
    await c.query(`SET LOCAL search_path TO ${SCH}, public`);
    await fn();
  } finally { await c.query("ROLLBACK"); }
}
const cot = async (schema) => (await c.query(`SELECT column_name AS ten, data_type || ':' || udt_name || ':' || coalesce(datetime_precision::text, '') AS kieu
  FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`, [schema, BANG])).rows;
async function lechCot() {
  const [view, bang] = [await cot("public"), await cot(SCH)];
  const b = new Map(bang.map((r) => [r.ten, r.kieu]));
  return [...view.filter((r) => b.get(r.ten) !== r.kieu).map((r) => (b.has(r.ten) ? `${r.ten}: view ${r.kieu} · cloud ${b.get(r.ten)}` : `thiếu ${r.ten}`)),
    ...bang.filter((r) => !view.some((v) => v.ten === r.ten)).map((r) => `thừa ${r.ten}`)];
}
const quyen = async (role, loai) => (await c.query("SELECT has_table_privilege($1, $2, $3) AS co", [role, `${SCH}.${BANG}`, loai])).rows[0].co;

test("PB41-ddl/ap-hai-lan: DDL và quyền áp hai lần không lỗi", async () => {
  await ca(async () => { for (let i = 0; i < 2; i += 1) { await c.query(DDL); await c.query(GRANT); } });
});

test("PB41-ddl/cot-khop: cột (tên, kiểu) của bảng cloud bằng view máy thu và danh sách cho phép; không khoá ngoại; khoá chính project_node_id", async () => {
  await ca(async () => {
    await c.query(DDL);
    assert.deepEqual(await lechCot(), []);
    assert.deepEqual((await cot("public")).map((r) => r.ten), COT_SO_DU_AN);
    const { rows } = await c.query("SELECT contype::text AS loai, pg_get_constraintdef(oid) AS dn FROM pg_constraint WHERE conrelid = $1::regclass AND contype IN ('p', 'f')", [`${SCH}.${BANG}`]);
    assert.deepEqual(rows, [{ loai: "p", dn: "PRIMARY KEY (project_node_id)" }]);
  });
});

test("PB41-ddl/cot-khop-do: bản sao DDL bỏ unit_count → ca so cột nêu đúng cột", async () => {
  const hong = DDL.replace(/\n  unit_count +integer NOT NULL,/, "");
  assert.notEqual(hong, DDL, "tiền đề: bản sao phải mất dòng unit_count");
  await ca(async () => { await c.query(hong); assert.deepEqual(await lechCot(), ["thiếu unit_count"]); });
});

test("PB41-ddl/quyen: anon, authenticated không đọc được; sync_swap đọc, chèn, xoá, không sửa", async () => {
  await ca(async () => {
    await c.query(DDL);
    await c.query(GRANT);
    for (const r of ["anon", "authenticated"]) for (const q of ["SELECT", "INSERT", "UPDATE", "DELETE"]) assert.equal(await quyen(r, q), false, `${r} có ${q}`);
    for (const [q, co] of [["SELECT", true], ["INSERT", true], ["DELETE", true], ["UPDATE", false]]) assert.equal(await quyen("sync_swap", q), co, `sync_swap ${q}`);
  });
});
