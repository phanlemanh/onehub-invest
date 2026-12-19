// trang-du-an-ddl.itest.mjs — DA13 trang-du-an-invest E15 (AC-10): tệp DDL cloud khớp view của 164, chỉ tạo một bảng, không khoá
// ngoại, role của app đọc được dòng cấy còn anon/authenticated thì không, áp lại được; ap.md đủ năm mục.
// Chạy: bash db/db-thu.sh oneinvest_suite_da13d --chay node --test --test-concurrency=1 pipeline/tests/trang-du-an-ddl.itest.mjs
// Mọi ca trong BEGIN … ROLLBACK: view dựng ở lược đồ tạm da13dv_<pid>, bảng cloud ở da13dc_<pid> (search_path), không đụng public.
//
// Role đọc của app: app Invest và data-api đọc cloud bằng role postgres qua pooler — chủ bảng (docs/ops/supabase-lock-anon-rls.md).
// Ở đây role chạy tệp DDL là chủ bảng, nên «app đọc được» = chủ bảng đọc được dòng cấy khi RLS bật; anon, authenticated không đọc
// được (khác chữ E15 «anon, authenticated như sale_offers»: sale_offers trên cloud cũng khoá anon từ 037 — xem decisions.jsonl).
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

import pg from "pg";

// CI (GitHub, lệnh chấm M5 trong container) có Postgres riêng dựng từ migration ở :5433, tên `oneinvest`, không đặt DATABASE_URL —
// db-thu.sh --chay chạy thẳng lệnh khi CI=true. Ngoài CI thì DB chung bị từ chối.
const CI = process.env.CI === "true";
const DB_URL = process.env.DATABASE_URL ?? (CI ? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" : "");
// Cùng luật với db/db-thu.sh --chay: chỉ từ chối DB chung (`oneinvest` ở :5433 máy này); DB riêng lượt, Postgres của CI hay
// bản chép M5 do lệnh chấm truyền sẵn đều nhận.
const laDbChung = (u) => {
  try {
    const x = new URL(u);
    return x.pathname.replace(/^\//, "") === "oneinvest" && ["localhost", "127.0.0.1"].includes(x.hostname) && x.port === "5433";
  } catch {
    return true;
  }
};
if (!DB_URL || (!CI && laDbChung(DB_URL))) throw new Error("trang-du-an-ddl.itest: cần DATABASE_URL trỏ DB riêng lượt (db/db-thu.sh oneinvest_suite_* --chay), không phải DB chung");
const MIG = readFileSync(new URL("../../db/migrations/164_project_public_profiles.sql", import.meta.url), "utf8");
const CATCHUP = readFileSync(new URL("../../docs/ops/cloud-schema-catchup-2026-12-05-trang-du-an.sql", import.meta.url), "utf8");
const GRANT = readFileSync(new URL("../../docs/ops/cloud-grant-2026-12-05-trang-du-an-sync-swap.sql", import.meta.url), "utf8");
const AP = readFileSync(new URL("../../_acceptance/trang-du-an-invest/ap.md", import.meta.url), "utf8");
const BANG = "project_public_profiles";
const SC_VIEW = `da13dv_${process.pid}`;
const SC = `da13dc_${process.pid}`;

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
});
after(async () => { await c?.end(); });

async function ca(fn) {
  await c.query("BEGIN");
  try {
    for (const r of ["anon", "authenticated"]) {
      if (!(await c.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [r])).rowCount) await c.query(`CREATE ROLE ${r} NOLOGIN`);
    }
    await c.query(`CREATE SCHEMA ${SC}`);
    await c.query(`SET LOCAL search_path TO ${SC}, public`);
    await fn();
  } finally {
    await c.query("ROLLBACK");
  }
}
const cot = async (schema, bang) => (await c.query(
  `SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = $1 AND table_name = $2 ORDER BY ordinal_position`,
  [schema, bang])).rows;
const quanHe = async () => (await c.query(
  `SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = $1 ORDER BY 1`, [SC])).rows;

/** Cột của view 164 dựng trên lược đồ tạm riêng (đọc nguồn ở public của DB lượt). */
async function cotView() {
  await c.query(`CREATE SCHEMA ${SC_VIEW}`);
  await c.query(`SET LOCAL search_path TO ${SC_VIEW}, public`);
  await c.query(MIG);
  await c.query(`SET LOCAL search_path TO ${SC}, public`);
  return cot(SC_VIEW, BANG);
}

test("DA13-E15/ap-hai-lan", async () => {
  await ca(async () => { await c.query(CATCHUP); await c.query(CATCHUP); });
});
test("DA13-E15/chi-mot-bang", async () => {
  await ca(async () => {
    assert.equal((await quanHe()).length, 0);
    await c.query(CATCHUP);
    const bang = (await quanHe()).filter((r) => ["r", "v", "m", "p"].includes(r.relkind)).map((r) => r.relname);
    assert.deepEqual(bang, [BANG], `tệp chỉ được tạo đúng một bảng, có: ${bang.join(", ")}`);
  });
});
test("DA13-E15/cot-khop-view", async () => {
  await ca(async () => {
    const v = await cotView();
    assert.ok(v.length >= 20, `view 164 có ${v.length} cột`);
    await c.query(CATCHUP);
    assert.deepEqual(soCot(v, await cot(SC, BANG)), [], "cột lệch giữa view máy thu và bảng cloud");
  });
});
// Chiều đỏ của cùng phép so: view có thêm một cột mà catchup không có → ca nêu đúng tên cột.
test("DA13-E15/cot-khop-view-chieu-do", async () => {
  await ca(async () => {
    const v = [...(await cotView()), { column_name: "cot_moi_da13", data_type: "text" }];
    await c.query(CATCHUP);
    assert.deepEqual(soCot(v, await cot(SC, BANG)), ["cot_moi_da13: view text · cloud thiếu"]);
  });
});
test("DA13-E15/khong-fk", async () => {
  await ca(async () => {
    await c.query(CATCHUP);
    const { rows } = await c.query(`SELECT conname FROM pg_constraint k JOIN pg_namespace n ON n.oid = k.connamespace
                                      WHERE n.nspname = $1 AND k.contype = 'f'`, [SC]);
    assert.deepEqual(rows, [], "bảng cloud không được có khoá ngoại");
  });
});

// Quyền mặc định như Supabase trước 037: bảng mới tự cấp SELECT cho anon, authenticated. Áp tệp thật → chủ bảng (role của app)
// đọc được dòng cấy dù RLS bật, anon/authenticated không đọc được; bản đột biến bỏ REVOKE → anon đọc được (phép đo phân biệt).
async function doQuyen(sql) {
  const kq = {};
  await ca(async () => {
    await c.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA ${SC} GRANT SELECT ON TABLES TO anon, authenticated`);
    await c.query(sql);
    await c.query(`INSERT INTO ${SC}.${BANG} (project_node_id, slug, name, eligibility_basis) VALUES (1, 'du-an-cay', 'Dự án cấy', '{S08-the-luat}')`);
    kq.rls = (await c.query(`SELECT relrowsecurity AS b FROM pg_class WHERE oid = $1::regclass`, [`${SC}.${BANG}`])).rows[0].b;
    kq.chuDoc = (await c.query(`SELECT count(*)::int AS n FROM ${SC}.${BANG}`)).rows[0].n;
    for (const r of ["anon", "authenticated"]) {
      kq[r] = (await c.query(`SELECT has_table_privilege($1, $2, 'SELECT') AS ok`, [r, `${SC}.${BANG}`])).rows[0].ok;
    }
  });
  return kq;
}
test("DA13-E15/role-app-doc-anon-khong", async () => {
  const REVOKE = /^REVOKE ALL ON project_public_profiles FROM anon, authenticated;$/m;
  assert.match(CATCHUP, REVOKE);
  const that = await doQuyen(CATCHUP);
  assert.equal(that.rls, true, "RLS phải bật như mọi bảng public sau 037");
  assert.equal(that.chuDoc, 1, "role của app (chủ bảng) phải đọc được dòng cấy");
  assert.equal(that.anon, false, "anon đọc được bảng");
  assert.equal(that.authenticated, false, "authenticated đọc được bảng");
  const dotBien = await doQuyen(CATCHUP.replace(REVOKE, ""));
  assert.equal(dotBien.anon, true, "đột biến bỏ REVOKE phải để anon đọc được — phép đo không phân biệt");
});
test("DA13-E15/quyen-sync-swap", () => {
  assert.doesNotMatch(CATCHUP.replace(/^--.*$/gm, ""), /sync_swap/, "tệp DDL không được cấp quyền sync_swap (cần lời riêng)");
  assert.match(GRANT, /GRANT SELECT, INSERT, DELETE ON project_public_profiles TO sync_swap;/);
  assert.doesNotMatch(GRANT, /GRANT[^;]*UPDATE/, "bảng thường xoá rồi chèn theo khoá — không cấp UPDATE");
});
test("DA13-E15/ap-md-nam-muc", () => {
  for (const muc of ["Lệnh áp", "Số chạy thử", "Sao lưu trước", "Cách lùi", "Lệnh kiểm sau"]) {
    assert.match(AP, new RegExp(`^## ${muc}$`, "m"), `ap.md thiếu mục «${muc}»`);
  }
  assert.match(AP, /--kiem-anon/, "lệnh kiểm sau phải soát anon");
  assert.match(AP, /do-cloud\.mjs/, "lệnh kiểm sau phải đọc bảng bằng role của app");
});
