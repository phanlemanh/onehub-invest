// gan-tin-ddl.itest.mjs — VT1 gan-tin-len-cloud AC-7: tệp DDL cloud khớp hai view của 148, chỉ tạo hai bảng, không khoá ngoại,
// khoá quyền đọc công khai, áp lại được; ap.md đủ năm mục.
// Chạy: bash db/db-thu.sh oneinvest_suite_vt1d --chay node --test --test-concurrency=1 pipeline/tests/gan-tin-ddl.itest.mjs
// Mọi ca trong BEGIN … ROLLBACK trên DB của riêng lượt; tệp catchup áp vào lược đồ tạm vt1d_<pid> (search_path), không đụng public.
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

import { apGanTin } from "../lib/gan-tin-tinh-san.mjs";

const DB_URL = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(DB_URL)) throw new Error("gan-tin-ddl.itest: cần DATABASE_URL trỏ DB của riêng lượt oneinvest_suite_*");
const MIG = readFileSync(new URL("../../db/migrations/148_gan_tin_len_cloud.sql", import.meta.url), "utf8");
const CATCHUP = readFileSync(new URL("../../docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql", import.meta.url), "utf8");
const AP = readFileSync(new URL("../../_acceptance/gan-tin-len-cloud/ap.md", import.meta.url), "utf8");
const BANG = ["offer_registry_link", "registry_buildings"];
const SCH = `vt1d_${process.pid}`;

/** So cột (tên + kiểu, theo thứ tự) của view máy thu với bảng cloud; trả danh sách lệch có tên cột. */
export function soCot(view, bang) {
  const lech = [];
  const b = new Map(bang.map((r) => [r.column_name, r.data_type]));
  const v = new Map(view.map((r) => [r.column_name, r.data_type]));
  for (const [ten, kieu] of v) if (b.get(ten) !== kieu) lech.push(`${ten}: view ${kieu} · cloud ${b.get(ten) ?? "thiếu"}`);
  for (const ten of b.keys()) if (!v.has(ten)) lech.push(`${ten}: chỉ có ở cloud`);
  return lech;
}

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await apGanTin(c, { mig148Sql: MIG }); // NG1: đổi đích sang v_offer_registry_link khi đã là bảng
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
    await fn();
  } finally {
    await c.query("ROLLBACK");
  }
}
const cot = async (schema, bang) => (await c.query(
  `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`,
  [schema, bang])).rows;
const quanHe = async () => (await c.query(
  `SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = $1 ORDER BY 1`, [SCH])).rows;

test("VT1-AC-7/ap-hai-lan", async () => {
  await ca(async () => { await c.query(CATCHUP); await c.query(CATCHUP); });
});
test("VT1-AC-7/chi-hai-bang", async () => {
  await ca(async () => {
    assert.equal((await quanHe()).length, 0);
    await c.query(CATCHUP);
    const bang = (await quanHe()).filter((r) => ["r", "v", "m", "p"].includes(r.relkind)).map((r) => r.relname);
    assert.deepEqual(bang, [...BANG].sort(), `tệp chỉ được tạo đúng hai bảng, có: ${bang.join(", ")}`);
  });
});
test("VT1-AC-7/cot-khop-view", async () => {
  await ca(async () => {
    await c.query(CATCHUP);
    for (const t of BANG) assert.deepEqual(soCot(await cot("public", t), await cot(SCH, t)), [], `cột ${t} lệch giữa view máy thu và bảng cloud`);
  });
});
// Chiều đỏ của cùng phép so: view có thêm một cột mà catchup không có → ca nêu đúng tên cột.
test("VT1-AC-7/cot-khop-view-chieu-do", async () => {
  await ca(async () => {
    await c.query(CATCHUP);
    const v = [...(await cot("public", "registry_buildings")), { column_name: "cot_moi_vt1", data_type: "text" }];
    assert.deepEqual(soCot(v, await cot(SCH, "registry_buildings")), ["cot_moi_vt1: view text · cloud thiếu"]);
  });
});
test("VT1-AC-7/khong-fk", async () => {
  await ca(async () => {
    await c.query(CATCHUP);
    const { rows } = await c.query(`SELECT conname FROM pg_constraint k JOIN pg_namespace n ON n.oid = k.connamespace
                                      WHERE n.nspname = $1 AND k.contype = 'f'`, [SCH]);
    assert.deepEqual(rows, [], "bảng cloud không được có khoá ngoại");
  });
});
// Quyền mặc định như Supabase: bảng mới tạo trong lược đồ tự cấp SELECT cho anon, authenticated. Áp tệp thật → REVOKE gỡ được;
// áp bản đột biến bỏ dòng REVOKE → anon đọc được (chiều đỏ: phép đo phân biệt được tệp có và không có REVOKE).
async function anonDoc(sql) {
  let doc = {};
  await ca(async () => {
    await c.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA ${SCH} GRANT SELECT ON TABLES TO anon, authenticated`);
    await c.query(sql);
    for (const t of BANG) for (const r of ["anon", "authenticated"]) {
      const { rows: [x] } = await c.query(`SELECT has_table_privilege($1, $2, 'SELECT') AS ok`, [r, `${SCH}.${t}`]);
      doc[`${r}:${t}`] = x.ok;
    }
  });
  return doc;
}
test("VT1-AC-7/revoke", async () => {
  const REVOKE = /^REVOKE ALL ON registry_buildings, offer_registry_link FROM anon, authenticated;$/m;
  assert.match(CATCHUP, REVOKE);
  const that = await anonDoc(CATCHUP);
  for (const [k, ok] of Object.entries(that)) assert.equal(ok, false, `tệp thật: ${k} đọc được`);
  const dotBien = await anonDoc(CATCHUP.replace(REVOKE, ""));
  assert.ok(Object.values(dotBien).every(Boolean), `đột biến bỏ REVOKE phải để anon, authenticated đọc được: ${JSON.stringify(dotBien)}`);
});
test("VT1-AC-7/quyen-sync-swap", () => {
  // Bước tráo đi pooler bằng role sync_swap chỉ có quyền 139 cấp; hai bảng mới phải được cấp đọc, chèn, xoá, không UPDATE.
  // Cấp quyền role là lời riêng (b) của Mạnh, tách khỏi lời DDL: tệp DDL không được cấp quyền cho sync_swap, tệp GRANT riêng thì có.
  const GRANT = readFileSync(new URL("../../docs/ops/cloud-grant-2026-12-01-gan-tin-sync-swap.sql", import.meta.url), "utf8");
  assert.doesNotMatch(CATCHUP.replace(/^--.*$/gm, ""), /sync_swap/, "tệp DDL không được cấp quyền sync_swap (cần lời riêng)");
  assert.match(GRANT, /GRANT SELECT, INSERT, DELETE ON registry_buildings, offer_registry_link TO sync_swap;/);
  assert.doesNotMatch(GRANT, /GRANT[^;]*UPDATE/, "hai bảng không phải bảng giữ-chỗ — không cấp UPDATE");
});
test("VT1-AC-7/ap-md-nam-muc", () => {
  for (const muc of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"]) {
    assert.match(AP, new RegExp(`^## ${muc}$`, "m"), `ap.md thiếu mục «${muc}»`);
  }
});
