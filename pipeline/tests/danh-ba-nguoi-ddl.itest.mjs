// danh-ba-nguoi-ddl.itest.mjs — NG5 danh-ba-nguoi-len-cloud AC-5 (E5): tệp DDL cloud của sáu bảng Người khớp CLOUD_ALLOW, áp lại được,
// không khoá ngoại, khoá quyền đọc công khai, có chỉ mục đọc, có nhãn ref_lookup mà /ops/people đọc; ap.md đủ năm mục.
// Chạy: bash db/db-thu.sh oneinvest_suite_ng5d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-ddl.itest.mjs
// Mọi ca trong BEGIN … ROLLBACK trên DB của riêng lượt; tệp DDL áp vào lược đồ tạm ng5d_<pid> (search_path chỉ lược đồ ấy), giả cloud:
// có bảng ref_lookup (nhãn kind, property_type như 043 đã áp) và bảng sale_offers chưa có cột originating_system_key.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { BANG_NGUOI, CLOUD_ALLOW, DDL_NGUOI, MIGRATION_PARTY_ALIASES } from "../sync-cloud.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("danh-ba-nguoi-ddl.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const doc = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), "utf8");
const DDL = doc(DDL_NGUOI);
const GRANT = doc("docs/ops/cloud-grant-2026-12-20-danh-ba-nguoi-sync-swap.sql");
const AP = doc("_acceptance/danh-ba-nguoi-len-cloud/ap.md");
const PEOPLE = ["people.ts", "people-ho-so.ts", "people-loc.ts"].map((f) => doc(`app/src/lib/ops/${f}`)).join("\n");
const SCH = `ng5d_${process.pid}`;
// Khoá chính máy thu: party_aliases là view (khoá của registry_aliases), năm bảng kia đọc từ pg_constraint public.
const KHOA_VIEW = { party_aliases: ["id"] };

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await c.query(doc(MIGRATION_PARTY_ALIASES)); // view party_aliases máy thu (177) lên DB lượt — cột máy thu để so
});
after(async () => { await c?.end(); });

async function ca(fn) {
  await c.query("BEGIN");
  try {
    for (const r of ["anon", "authenticated"]) {
      if (!(await c.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [r])).rowCount) await c.query(`CREATE ROLE ${r} NOLOGIN`);
    }
    await c.query(`CREATE SCHEMA ${SCH}`);
    await c.query(`CREATE TABLE ${SCH}.ref_lookup (LIKE public.ref_lookup INCLUDING ALL)`);
    await c.query(`INSERT INTO ${SCH}.ref_lookup SELECT * FROM public.ref_lookup WHERE lookup_name IN ('kind', 'property_type')`);
    const cotTin = CLOUD_ALLOW.sale_offers.filter((x) => x !== "originating_system_key").map((x) => `"${x}"`).join(", ");
    await c.query(`CREATE TABLE ${SCH}.sale_offers AS SELECT ${cotTin} FROM public.sale_offers LIMIT 0`);
    await c.query(`SET LOCAL search_path TO ${SCH}`);
    await fn();
  } finally {
    await c.query("ROLLBACK");
  }
}
const cot = async (schema, bang) => (await c.query(
  `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`,
  [schema, bang])).rows;
const khoaChinh = async (schema, bang) => (await c.query(
  `SELECT a.attname AS c FROM pg_constraint k JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = ANY (k.conkey)
    WHERE k.contype = 'p' AND k.conrelid = to_regclass($1) ORDER BY a.attname`, [`${schema}.${bang}`])).rows.map((r) => r.c);
const soQuanHe = async () => Number((await c.query(`SELECT count(*) AS n FROM pg_class WHERE relnamespace = $1::regnamespace`, [SCH])).rows[0].n);

/** Lệch giữa bảng cloud (lược đồ tạm) với CLOUD_ALLOW và kiểu cột máy thu, mỗi lệch một dòng «bảng.cột: …». */
async function lechCot(allow = CLOUD_ALLOW) {
  const lech = [];
  for (const t of BANG_NGUOI) {
    const may = new Map((await cot("public", t)).map((r) => [r.column_name, r.data_type]));
    const cl = new Map((await cot(SCH, t)).map((r) => [r.column_name, r.data_type]));
    for (const x of allow[t]) {
      if (!cl.has(x)) lech.push(`${t}.${x}: thiếu ở cloud`);
      else if (cl.get(x) !== may.get(x)) lech.push(`${t}.${x}: máy thu ${may.get(x) ?? "thiếu"} · cloud ${cl.get(x)}`);
    }
    for (const x of cl.keys()) if (!allow[t].includes(x)) lech.push(`${t}.${x}: ngoài CLOUD_ALLOW`);
  }
  return lech;
}

test("NG5-AC-5/dong-dau: dòng đầu tệp DDL là lệnh lùi", () => {
  assert.match(DDL.split("\n")[0], /^-- Lùi: DROP TABLE IF EXISTS parties, party_aliases, party_roles, party_contacts, party_activity_stats, party_activity_weeks;/);
});

test("NG5-AC-5/ap-hai-lan: DDL và grant áp hai lần không lỗi, không nhân nhãn, không tạo quan hệ thừa", async () => {
  await ca(async () => {
    const truoc = await soQuanHe();
    await c.query(DDL);
    await c.query(GRANT);
    const nhan1 = Number((await c.query("SELECT count(*) AS n FROM ref_lookup")).rows[0].n);
    const qh1 = await soQuanHe();
    await c.query(DDL);
    await c.query(GRANT);
    assert.equal(Number((await c.query("SELECT count(*) AS n FROM ref_lookup")).rows[0].n), nhan1, "NG5-AC-5 nhãn nhân dòng khi áp lại");
    assert.equal(await soQuanHe(), qh1, "NG5-AC-5 áp lại tạo thêm quan hệ");
    // Bảng TOAST nằm ở lược đồ pg_toast, không đếm ở đây.
    const moi = (await c.query(`SELECT relname, relkind::text AS k FROM pg_class WHERE relnamespace = $1::regnamespace AND relkind IN ('r','i','v','m','S')`,
      [SCH])).rows.map((r) => r.relname).sort();
    const mong = [...BANG_NGUOI, "party_aliases_object_key_idx", "party_aliases_kind_value_idx", "party_roles_party_key_idx",
      "party_contacts_party_key_idx", "sale_offers_nguon_khoa_idx", ...BANG_NGUOI.map((t) => `${t}_pkey`), "ref_lookup", "ref_lookup_pkey", "sale_offers"].sort();
    assert.deepEqual(moi, mong, "NG5-AC-5 tệp tạo quan hệ ngoài danh sách");
    assert.ok(qh1 > truoc);
  });
});

test("NG5-AC-5/cot-khop: cột mỗi bảng Người bằng đúng CLOUD_ALLOW, kiểu như máy thu; sale_offers có originating_system_key", async () => {
  await ca(async () => {
    await c.query(DDL);
    assert.deepEqual(await lechCot(), [], "NG5-AC-5 cột lệch");
    assert.ok((await cot(SCH, "sale_offers")).some((r) => r.column_name === "originating_system_key"), "NG5-AC-5 sale_offers thiếu originating_system_key");
    const v = (await cot(SCH, "party_aliases")).length;
    assert.equal(v, CLOUD_ALLOW.party_aliases.length);
    const nn = (await c.query(`SELECT is_nullable FROM information_schema.columns WHERE table_schema = $1 AND table_name = 'party_aliases' AND column_name = 'value'`, [SCH])).rows[0];
    assert.equal(nn.is_nullable, "YES", "NG5-AC-5 party_aliases.value phải nhận NULL (bí danh tên mang tên nguồn về NULL)");
  });
});

test("NG5-AC-5/cot-khop-do: thêm một cột vào CLOUD_ALLOW mà không vào tệp DDL → ca nêu đúng cột", async () => {
  await ca(async () => {
    await c.query(DDL);
    const allow = { ...CLOUD_ALLOW, party_roles: [...CLOUD_ALLOW.party_roles, "run_id"] };
    assert.deepEqual(await lechCot(allow), ["party_roles.run_id: thiếu ở cloud"], "NG5-AC-5 chiều đỏ không nêu cột lệch");
  });
});

test("NG5-AC-5/khoa: khoá chính như máy thu, không khoá ngoại", async () => {
  await ca(async () => {
    await c.query(DDL);
    for (const t of BANG_NGUOI) {
      const may = KHOA_VIEW[t] ?? (await khoaChinh("public", t));
      assert.deepEqual(await khoaChinh(SCH, t), [...may].sort(), `NG5-AC-5 khoá chính ${t} lệch máy thu`);
    }
    const { rows } = await c.query(`SELECT conrelid::regclass::text AS t FROM pg_constraint WHERE contype = 'f' AND connamespace = $1::regnamespace`, [SCH]);
    assert.deepEqual(rows, [], "NG5-AC-5 có khoá ngoại");
  });
});

test("NG5-AC-5/quyen: anon và authenticated không đọc được bảng Người nào", async () => {
  await ca(async () => {
    // Như Supabase: bảng mới trong lược đồ được cấp sẵn quyền đọc cho anon/authenticated — DDL phải tự thu lại.
    await c.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA ${SCH} GRANT SELECT ON TABLES TO anon, authenticated`);
    await c.query(DDL);
    for (const t of BANG_NGUOI) for (const r of ["anon", "authenticated"]) {
      const { rows: [{ co }] } = await c.query(`SELECT has_table_privilege($1, $2, 'SELECT') AS co`, [r, `${SCH}.${t}`]);
      assert.equal(co, false, `NG5-AC-5 ${r} đọc được ${t}`);
    }
  });
});

test("NG5-AC-5/chi-muc: câu đọc của /ops/people đi qua chỉ mục", async () => {
  await ca(async () => {
    await c.query(DDL);
    await c.query("SET LOCAL enable_seqscan = off");
    const cau = {
      "bí danh của người": "SELECT * FROM party_aliases WHERE object_key = 'pty_x'",
      "tìm theo tên": "SELECT object_key FROM party_aliases WHERE kind = 'ten' AND value = 'x'",
      "vai của người": "SELECT * FROM party_roles WHERE party_key = 'pty_x'",
      "liên hệ của người": "SELECT * FROM party_contacts WHERE party_key = 'pty_x'",
      "tin theo khoá nguồn": "SELECT 1 FROM sale_offers WHERE source = 'S06' AND originating_system_key = 'x'",
    };
    for (const [ten, sql] of Object.entries(cau)) {
      const ke = (await c.query(`EXPLAIN ${sql}`)).rows.map((r) => r["QUERY PLAN"]).join("\n");
      assert.match(ke, /Index (Only )?Scan|Bitmap Index Scan/, `NG5-AC-5 câu «${ten}» không đi qua chỉ mục:\n${ke}`);
    }
  });
});

test("NG5-AC-5/nhan: mọi nhãn ref_lookup mà people*.ts đọc có ở cloud sau khi áp", async () => {
  const ten = [...new Set([...PEOPLE.matchAll(/lookup_name = '([a-z_]+)'/g)].map((m) => m[1]))].sort();
  assert.ok(ten.length >= 6, `NG5-AC-5 tiền đề: đọc được tên nhãn từ people*.ts (${ten.join(",")})`);
  await ca(async () => {
    await c.query(DDL);
    const { rows } = await c.query(`SELECT p.lookup_name || '=' || p.lookup_value AS k FROM public.ref_lookup p
        WHERE p.lookup_name = ANY ($1) AND NOT EXISTS (SELECT 1 FROM ref_lookup q WHERE q.lookup_name = p.lookup_name AND q.lookup_value = p.lookup_value)
        ORDER BY 1`, [ten]);
    assert.deepEqual(rows.map((r) => r.k), [], "NG5-AC-5 nhãn thiếu ở cloud");
  });
});

test("NG5-AC-5/ap-md: ap.md có năm mục có tên cho DDL cloud và migration máy thu, cỡ bảng và ngưỡng dừng", () => {
  for (const muc of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"]) {
    const n = AP.split(`**${muc}.**`).length - 1;
    assert.ok(n >= 2, `NG5-AC-5 ap.md thiếu mục «${muc}» ở đủ hai bước (có ${n})`);
  }
  assert.match(AP, /177_party_aliases\.sql/, "NG5-AC-5 ap.md thiếu bước migration máy thu");
  assert.match(AP, new RegExp(DDL_NGUOI.replace(/[.]/g, "\\.")), "NG5-AC-5 ap.md thiếu bước DDL cloud");
  assert.match(AP, /pg_total_relation_size/, "NG5-AC-5 ap.md thiếu cỡ bảng kể cả chỉ mục");
  assert.match(AP, /nửa chỗ trống/, "NG5-AC-5 ap.md thiếu ngưỡng dừng cỡ");
});
