// danh-ba-len-cloud-ddl.itest.mjs — DN4 danh bạ lên cloud AC-3 (E5): tệp DDL cloud khớp bốn view của 173, áp lại được, khoá quyền đọc
// công khai, có chỉ mục cho từng câu route.
// Chạy: bash db/db-thu.sh oneinvest_suite_dn4d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs
// Mọi ca trong BEGIN … ROLLBACK trên DB của riêng lượt; tệp DDL áp vào lược đồ tạm dn4d_<pid> (search_path), không đụng public.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { ap172NeuCu } from "../lib/ap-172-neu-cu.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("danh-ba-len-cloud-ddl.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const doc = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const MIG = doc("db/migrations/173_danh_ba_len_cloud.sql");
const VT1 = doc("docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql");
const DDL = doc("docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql");
const GRANT = doc("docs/ops/cloud-grant-2026-12-16-danh-ba-api-sync-swap.sql");
const BANG = ["registry_building_listing_counts", "registry_building_names", "registry_code_hashes", "registry_units"];
const SCH = `dn4d_${process.pid}`;

/** So cột (tên + kiểu) của view máy thu với bảng cloud (khuôn soCot của gan-tin-ddl.itest.mjs; không import để khỏi kéo ca của tệp ấy). */
function soCot(view, bang) {
  const lech = [];
  const b = new Map(bang.map((r) => [r.column_name, r.data_type]));
  const v = new Map(view.map((r) => [r.column_name, r.data_type]));
  for (const [ten, kieu] of v) if (b.get(ten) !== kieu) lech.push(`${ten}: view ${kieu} · cloud ${b.get(ten) ?? "thiếu"}`);
  for (const ten of b.keys()) if (!v.has(ten)) lech.push(`${ten}: chỉ có ở cloud`);
  return lech;
}

let c;
before(async () => {
  await ap172NeuCu(DB_URL);
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await c.query(MIG);
});
after(async () => { await c?.end(); });

async function ca(fn) {
  await c.query("BEGIN");
  try {
    for (const r of ["anon", "authenticated"]) {
      if (!(await c.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [r])).rowCount) await c.query(`CREATE ROLE ${r} NOLOGIN`);
    }
    await c.query(`CREATE SCHEMA ${SCH}`);
    await c.query(`SET LOCAL search_path TO ${SCH}, public`);
    await c.query(VT1);
    await fn();
  } finally {
    await c.query("ROLLBACK");
  }
}
const cot = async (schema, bang) => (await c.query(
  `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`,
  [schema, bang])).rows;

/** Lệch cột của bốn bảng (lược đồ tạm) so với bốn view public, kèm tên bảng. */
async function lechCot() {
  const lech = [];
  for (const b of BANG) for (const l of soCot(await cot("public", b), await cot(SCH, b))) lech.push(`${b}.${l}`);
  return lech;
}

test("DN4-AC-3/ap-hai-lan: DDL và grant áp hai lần không lỗi", async () => {
  await ca(async () => { for (let i = 0; i < 2; i++) { await c.query(DDL); await c.query(GRANT); } });
});

test("DN4-AC-3/cot-khop: cột (tên, kiểu) của bốn bảng bằng cột view máy thu", async () => {
  await ca(async () => {
    await c.query(DDL);
    assert.deepEqual(await lechCot(), [], "DN4-AC-3 cột lệch");
    const rb = soCot(await cot("public", "registry_buildings"), await cot(SCH, "registry_buildings"));
    assert.deepEqual(rb, [], "DN4-AC-3 registry_buildings của VT1 phải còn khớp view 173");
  });
});

test("DN4-AC-3/cot-khop-do: bản sao DDL bỏ một cột → ca so cột nêu đúng cột", async () => {
  const hong = DDL.replace(/\n  bathrooms +text,/, "");
  assert.notEqual(hong, DDL, "DN4-AC-3 tiền đề: bản sao phải mất dòng bathrooms");
  await ca(async () => {
    await c.query(hong);
    const lech = await lechCot();
    assert.ok(lech.some((l) => /^registry_units\.bathrooms: view text · cloud thiếu$/.test(l)), `DN4-AC-3 chiều đỏ không nêu cột: ${lech.join("; ")}`);
  });
});

test("DN4-AC-3/khong-khoa-ngoai: bốn bảng không có khoá ngoại", async () => {
  await ca(async () => {
    await c.query(DDL);
    const { rows } = await c.query(`SELECT conrelid::regclass::text AS t FROM pg_constraint
        WHERE contype = 'f' AND connamespace = $1::regnamespace`, [SCH]);
    assert.deepEqual(rows, [], "DN4-AC-3 có khoá ngoại");
  });
});

test("DN4-AC-3/quyen: anon và authenticated không đọc được bảng nào", async () => {
  await ca(async () => {
    // Như Supabase: bảng mới trong lược đồ được cấp sẵn quyền đọc cho anon/authenticated — DDL phải tự thu lại.
    await c.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA ${SCH} GRANT SELECT ON TABLES TO anon, authenticated`);
    await c.query(DDL);
    for (const b of BANG) for (const r of ["anon", "authenticated"]) {
      const { rows: [{ co }] } = await c.query(`SELECT has_table_privilege($1, $2, 'SELECT') AS co`, [r, `${SCH}.${b}`]);
      assert.equal(co, false, `DN4-AC-3 ${r} đọc được ${b}`);
    }
  });
});

test("DN4-AC-3/chi-muc: mỗi câu route đi qua chỉ mục", async () => {
  await ca(async () => {
    await c.query(DDL);
    await c.query("SET LOCAL enable_seqscan = off");
    const cau = {
      "căn của toà": "SELECT * FROM registry_units WHERE building_key = 'bld_x'",
      "tra mã": `SELECT object_key FROM registry_code_hashes WHERE code_hmac = '${"0".repeat(64)}'`,
      "tra phần căn": `SELECT object_key FROM registry_code_hashes WHERE unit_code_hmac = '${"0".repeat(64)}'`,
      "mã theo toà": "SELECT 1 FROM registry_code_hashes WHERE building_key = 'bld_x'",
      "tên toà": "SELECT name FROM registry_building_names WHERE building_key = ANY ('{bld_x,bld_y}')",
      "số tin": "SELECT active_listing_count FROM registry_building_listing_counts WHERE building_key = ANY ('{bld_x}')",
      "toà theo dự án": "SELECT building_key FROM registry_buildings WHERE region_node_id = ANY ('{1,2}')",
      "toà theo UPI": "SELECT building_key FROM registry_buildings WHERE universal_property_id = 'x'",
    };
    for (const [ten, sql] of Object.entries(cau)) {
      const ke = (await c.query(`EXPLAIN ${sql}`)).rows.map((r) => r["QUERY PLAN"]).join("\n");
      assert.match(ke, /Index (Only )?Scan|Bitmap Index Scan/, `DN4-AC-3 câu «${ten}» không đi qua chỉ mục:\n${ke}`);
    }
  });
});
