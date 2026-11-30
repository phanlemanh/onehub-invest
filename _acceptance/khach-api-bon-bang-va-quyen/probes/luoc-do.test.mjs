// luoc-do.test.mjs — PB13 khach-api-bon-bang-va-quyen, AC-1..AC-4 (eval E1–E4). Chạy trên DB thử của riêng lượt:
//   bash db/db-thu.sh oneinvest_suite_pb13 --chay-trong node --test --test-concurrency=1 _acceptance/khach-api-bon-bang-va-quyen/probes/luoc-do.test.mjs
// Cụm PostGIS dùng một lần của riêng lượt (chấm-1 vòng 1: ba lệnh chạy song song cùng sửa một role phạm vi cả cụm → «tuple
// concurrently updated»); cụm dựng từ migration của kho nên bảng đã có — test gỡ bằng lui-141 rồi áp lại tệp đang đo.
// Test tự áp db/migrations/141_khach_api.sql (gốc kho tính từ vị trí tệp — probe chiều đỏ chạy bản chép). Mỗi ca gom mọi ô lệch rồi
// fail một lần; thông điệp ghim «PB13 …» để pha.mjs đọc. Không gọi Supabase; role anon/authenticated chỉ sống trong giao dịch ROLLBACK.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const pg = createRequire(path.join(ROOT, "app", "package.json"))("pg");
const URL_THU = process.env.DATABASE_URL ?? "";
const tenDb = URL_THU.split("?")[0].split("/").pop() ?? "";
if (!tenDb.includes("_suite_")) throw new Error(`PB13 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`);
const MIG = readFileSync(path.join(ROOT, "db", "migrations", "141_khach_api.sql"), "utf8");
const LUI = readFileSync(path.join(ROOT, "db", "migrations", "lui", "lui-141.sql"), "utf8");
const BANG = ["api_clients", "api_agreements", "api_keys", "api_usage_daily"];
const ROLE = "onehub_data_api";

const c = new pg.Client({ connectionString: URL_THU });
c.on("error", () => {});
const thongBao = [];
c.on("notice", (n) => thongBao.push(n.message));
before(async () => {
  await c.connect();
  await c.query(LUI); // dựng sạch: bảng do migration của cụm dựng sẵn (IF NOT EXISTS) được gỡ để đo đúng tệp 141 đang kiểm
  await c.query(MIG); // ngoài giao dịch, DB không có anon: migration không lỗi (AC-4)
});
// Role onehub_data_api có phạm vi CẢ CỤM: lượt xong — kể cả khi đỏ — chạy lui-141 để xoá bảng, quyền và role (role chỉ bị xoá
// khi không còn DB nào khác dùng). Lỗi khi dọn KHÔNG bị nuốt: in ra và làm lượt thoát khác 0. Ca cuối tệp đo việc dọn.
after(async () => {
  await c.query("ROLLBACK").catch(() => {});
  await c.query("RESET ROLE").catch(() => {});
  try {
    await c.query(LUI);
  } catch (e) {
    console.error(`PB13 dọn role lỗi: ${e.code ?? "?"} ${String(e.message).slice(0, 160)}`);
    process.exitCode = 1;
  }
  await c.end();
});

/** Chạy fn trong giao dịch rồi ROLLBACK, kể cả khi lỗi. */
async function trongGd(fn) {
  await c.query("BEGIN");
  try {
    return await fn();
  } finally {
    await c.query("ROLLBACK");
  }
}
/** Lỗi của một câu trong SAVEPOINT: { constraint, code } hoặc null khi câu chạy được. */
async function loiCau(sql, ts = []) {
  await c.query("SAVEPOINT s");
  try {
    await c.query(sql, ts);
    await c.query("RELEASE SAVEPOINT s");
    return null;
  } catch (e) {
    await c.query("ROLLBACK TO SAVEPOINT s");
    return { constraint: e.constraint ?? null, code: e.code ?? null };
  }
}
const H = (ch) => ch.repeat(64);

// ── AC-1: 33 cột viết trước (tên, kiểu, nullable, có default) ─────────────────────────────────────────────────────────
const COT = [
  ["api_clients", "id", "uuid", "NO", true], ["api_clients", "org_name", "text", "NO", false],
  ["api_clients", "contact_name", "text", "YES", false], ["api_clients", "contact_email", "text", "YES", false],
  ["api_clients", "kind", "text", "NO", false], ["api_clients", "status", "text", "NO", true],
  ["api_clients", "notes", "text", "YES", false], ["api_clients", "created_at", "timestamp with time zone", "NO", true],
  ["api_clients", "created_by", "text", "NO", false],
  ["api_agreements", "id", "uuid", "NO", true], ["api_agreements", "client_id", "uuid", "NO", false],
  ["api_agreements", "layers", "ARRAY", "NO", false], ["api_agreements", "daily_call_quota", "integer", "NO", false],
  ["api_agreements", "daily_contact_quota", "integer", "NO", false], ["api_agreements", "valid_from", "timestamp with time zone", "NO", true],
  ["api_agreements", "valid_to", "timestamp with time zone", "YES", false], ["api_agreements", "document_ref", "text", "YES", false],
  ["api_agreements", "created_at", "timestamp with time zone", "NO", true], ["api_agreements", "created_by", "text", "NO", false],
  ["api_keys", "id", "uuid", "NO", true], ["api_keys", "client_id", "uuid", "NO", false],
  ["api_keys", "key_prefix", "text", "NO", false], ["api_keys", "key_hash", "text", "NO", false],
  ["api_keys", "created_at", "timestamp with time zone", "NO", true], ["api_keys", "created_by", "text", "NO", false],
  ["api_keys", "expires_at", "timestamp with time zone", "YES", false], ["api_keys", "revoked_at", "timestamp with time zone", "YES", false],
  ["api_keys", "revoked_by", "text", "YES", false],
  ["api_usage_daily", "key_id", "uuid", "NO", false], ["api_usage_daily", "day", "date", "NO", false],
  ["api_usage_daily", "calls", "integer", "NO", true], ["api_usage_daily", "contact_listings", "integer", "NO", true],
  ["api_usage_daily", "updated_at", "timestamp with time zone", "NO", true],
];

test("PB13-AC-1 bốn bảng đúng 33 cột", async () => {
  const { rows } = await c.query(
    `SELECT table_name, column_name, data_type, is_nullable, column_default IS NOT NULL AS co_default
       FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ANY($1)`, [BANG]);
  const lech = [];
  const that = new Map(rows.map((r) => [`${r.table_name}.${r.column_name}`, r]));
  let so = 0;
  for (const [t, col, kieu, nul, def] of COT) {
    so++;
    const r = that.get(`${t}.${col}`);
    if (!r || r.data_type !== kieu || r.is_nullable !== nul || r.co_default !== def) {
      lech.push(`PB13 cột lệch: ${t}.${col} (${r ? `${r.data_type} ${r.is_nullable} default=${r.co_default}` : "không có"})`);
    }
  }
  const mong = new Set(COT.map(([t, col]) => `${t}.${col}`));
  for (const k of that.keys()) if (!mong.has(k)) lech.push(`PB13 cột ngoài bảng: ${k}`);
  for (const [t, n] of [["api_clients", 9], ["api_agreements", 10], ["api_keys", 9], ["api_usage_daily", 5]]) {
    if (COT.filter((x) => x[0] === t).length !== n) lech.push(`PB13 cột lệch: bảng viết trước ${t} ≠ ${n} cột`);
  }
  assert.equal(so, 33, "PB13-AC-1 số ô ≠ 33");
  assert.deepEqual(lech, [], `PB13-AC-1 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

// ── AC-2: 16 dòng hỏng viết trước, mỗi dòng đúng tên ràng buộc / mã lỗi ─────────────────────────────────────────────────
const KH = "00000000-0000-4000-8000-0000000000a1"; // khách cấy
const KHOA = "00000000-0000-4000-8000-0000000000b1"; // khoá cấy
async function cayHopLe() {
  await c.query(`INSERT INTO api_clients (id, org_name, kind, created_by) VALUES ($1, 'PB13 khách thử', 'partner', 'ops@pb13.invalid')`, [KH]);
  await c.query(`INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by)
                 VALUES ($1, '{L0,L1,L2,L3}', 5000, 2000, 'ops@pb13.invalid')`, [KH]);
  await c.query(`INSERT INTO api_keys (id, client_id, key_prefix, key_hash, created_by) VALUES ($1, $2, 'ohk_pb13', $3, 'ops@pb13.invalid')`, [KHOA, KH, H("a")]);
  await c.query(`INSERT INTO api_usage_daily (key_id, day, calls) VALUES ($1, DATE '2026-11-30', 1)`, [KHOA]);
}
const AG = (layers, call, contact, extra = "") =>
  `INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by${extra ? ", valid_from, valid_to" : ""})
   VALUES ('${KH}', '${layers}', ${call}, ${contact}, 'ops@pb13.invalid'${extra})`;
const O_HONG = [
  ["kind-la", `INSERT INTO api_clients (org_name, kind, created_by) VALUES ('x', 'xyz', 'ops')`, "api_clients_kind_check"],
  ["status-la", `INSERT INTO api_clients (org_name, kind, status, created_by) VALUES ('x', 'partner', 'paused', 'ops')`, "api_clients_status_check"],
  ["org-rong", `INSERT INTO api_clients (org_name, kind, created_by) VALUES ('   ', 'partner', 'ops')`, "api_clients_org_name_check"],
  ["layers-rong", AG("{}", 1, 0), "api_agreements_layers_nonempty_check"],
  ["layers-L4", AG("{L0,L4}", 1, 0), "api_agreements_layers_known_check"],
  ["layers-trung", AG("{L1,L1}", 1, 0), "api_agreements_layers_distinct_check"],
  ["call-quota-0", AG("{L0}", 0, 0), "api_agreements_daily_call_quota_check"],
  ["contact-quota-am", AG("{L0}", 1, -1), "api_agreements_daily_contact_quota_check"],
  ["valid-to-truoc", AG("{L0}", 1, 0, ", now(), now() - interval '1 day'"), "api_agreements_valid_range_check"],
  ["hai-hieu-luc", AG("{L0}", 1, 0), "api_agreements_one_active_idx"],
  ["key_hash-khong-hex", `INSERT INTO api_keys (client_id, key_prefix, key_hash, created_by) VALUES ('${KH}', 'ohk_pb13', '${"Z".repeat(64)}', 'ops')`, "api_keys_key_hash_check"],
  ["key_hash-trung", `INSERT INTO api_keys (client_id, key_prefix, key_hash, created_by) VALUES ('${KH}', 'ohk_pb13', '${H("a")}', 'ops')`, "api_keys_key_hash_key"],
  ["revoked-thieu-nguoi", `INSERT INTO api_keys (client_id, key_prefix, key_hash, created_by, revoked_at) VALUES ('${KH}', 'ohk_pb13', '${H("c")}', 'ops', now())`, "api_keys_revoked_by_check"],
  ["calls-am", `INSERT INTO api_usage_daily (key_id, day, calls) VALUES ('${KHOA}', DATE '2026-11-29', -1)`, "api_usage_daily_calls_check"],
  ["usage-trung", `INSERT INTO api_usage_daily (key_id, day) VALUES ('${KHOA}', DATE '2026-11-30')`, "api_usage_daily_pkey"],
  ["khoa-tro-khach-khong-co", `INSERT INTO api_keys (client_id, key_prefix, key_hash, created_by) VALUES ('00000000-0000-4000-8000-0000000000ff', 'ohk_pb13', '${H("d")}', 'ops')`, "api_keys_client_id_fkey"],
];

test("PB13-AC-2 ràng buộc chặn dòng hỏng", async () => {
  const lech = [];
  await trongGd(async () => {
    const l = await loiCau(`SELECT 1`);
    if (l) lech.push("PB13 dòng hợp lệ bị chặn: savepoint");
    try {
      await cayHopLe();
    } catch (e) {
      lech.push(`PB13 dòng hợp lệ bị chặn: ${e.table ?? "?"} (${e.constraint ?? e.code})`);
      return;
    }
    let so = 0;
    for (const [o, sql, mong] of O_HONG) {
      so++;
      const r = await loiCau(sql);
      if (!r) lech.push(`PB13 ràng buộc không chặn: ${o}`);
      else if (r.constraint !== mong) lech.push(`PB13 ràng buộc không chặn: ${o} (chặn bởi ${r.constraint ?? r.code} ≠ ${mong})`);
    }
    if (so !== 16) lech.push(`PB13 số ô ràng buộc ${so} ≠ 16`);
  });
  assert.deepEqual(lech, [], `PB13-AC-2 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

// ── AC-3: quyền role onehub_data_api ──────────────────────────────────────────────────────────────────────────────────
const QUYEN = ["SELECT", "INSERT", "UPDATE", "DELETE", "TRUNCATE"];
const MONG_QUYEN = (t, q) => q === "SELECT" || ((q === "INSERT" || q === "UPDATE") && t === "api_usage_daily");

test("PB13-AC-3 quyền role onehub_data_api", async () => {
  const lech = [];
  let so = 0;
  for (const t of BANG) {
    for (const q of QUYEN) {
      so++;
      const { rows } = await c.query(`SELECT has_table_privilege($1, $2, $3) AS co`, [ROLE, `public.${t}`, q]);
      if (rows[0].co !== MONG_QUYEN(t, q)) lech.push(`PB13 quyền sai: ${t} ${q}`);
    }
  }
  if (so !== 20) lech.push(`PB13 số ô quyền ${so} ≠ 20`);
  const { rows: khac } = await c.query(
    `SELECT c.relname, q FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace,
            unnest(ARRAY['INSERT','UPDATE','DELETE','TRUNCATE']) q
      WHERE n.nspname = 'public' AND c.relkind IN ('r','p','v','m','f') AND NOT (c.relname = ANY($1))
        AND has_table_privilege($2, c.oid, q)`, [BANG, ROLE]);
  for (const r of khac) lech.push(`PB13 quyền sai: ${r.relname} ${r.q}`);
  const { rows: lg } = await c.query(`SELECT rolcanlogin FROM pg_roles WHERE rolname = $1`, [ROLE]);
  if (lg[0]?.rolcanlogin !== false) lech.push("PB13 quyền sai: role không phải NOLOGIN");
  // Gọi thật bằng SET ROLE.
  await trongGd(async () => {
    await cayHopLe();
    await c.query(`SET LOCAL ROLE ${ROLE}`);
    for (const t of ["api_clients", "api_agreements", "api_keys"]) {
      const { rows } = await c.query(`SELECT count(*)::int AS n FROM ${t}`);
      if (rows[0].n < 1) lech.push(`PB13 role đọc 0 dòng: ${t}`);
    }
    const upsert = `INSERT INTO api_usage_daily (key_id, day, calls) VALUES ($1, DATE '2026-12-01', 1)
                    ON CONFLICT (key_id, day) DO UPDATE SET calls = api_usage_daily.calls + 1`;
    for (let i = 0; i < 2; i++) {
      const l = await loiCau(upsert, [KHOA]);
      if (l) lech.push(`PB13 quyền sai: upsert api_usage_daily bị chặn (${l.code})`);
    }
    const { rows: n } = await c.query(`SELECT calls FROM api_usage_daily WHERE key_id = $1 AND day = DATE '2026-12-01'`, [KHOA]);
    if (n[0]?.calls !== 2) lech.push(`PB13 quyền sai: upsert hai lần ra calls = ${n[0]?.calls ?? "không dòng"} ≠ 2`);
    for (const [ten, sql] of [["UPDATE api_keys", `UPDATE api_keys SET revoked_by = 'x'`], ["DELETE FROM api_usage_daily", `DELETE FROM api_usage_daily`]]) {
      const l = await loiCau(sql);
      if (!l || l.code !== "42501") lech.push(`PB13 role ghi được: ${ten}`);
    }
  });
  assert.deepEqual(lech, [], `PB13-AC-3 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

// ── AC-4: RLS, policy, và khoá Supabase (anon/authenticated chỉ trong giao dịch ROLLBACK) ─────────────────────────────
test("PB13-AC-4 RLS và khoá Supabase", async () => {
  const lech = [];
  const { rows: rls } = await c.query(`SELECT relname, relrowsecurity FROM pg_class WHERE relname = ANY($1) AND relkind = 'r'`, [BANG]);
  for (const t of BANG) if (rls.find((r) => r.relname === t)?.relrowsecurity !== true) lech.push(`PB13 thiếu RLS: ${t}`);
  const { rows: pol } = await c.query(`SELECT tablename, cmd, roles::text[] AS roles FROM pg_policies WHERE schemaname = 'public' AND tablename = ANY($1)`, [BANG]);
  for (const t of BANG) {
    const p = pol.filter((x) => x.tablename === t);
    if (!p.some((x) => x.cmd === "SELECT")) lech.push(`PB13 thiếu policy: ${t}`);
    for (const x of p) if (x.roles.length !== 1 || x.roles[0] !== ROLE) lech.push(`PB13 policy trao role khác: ${t} ${x.roles.join(",")}`);
  }
  for (const [cmd, ten] of [["INSERT", "insert"], ["UPDATE", "update"]]) {
    if (!pol.some((x) => x.tablename === "api_usage_daily" && x.cmd === cmd)) lech.push(`PB13 thiếu policy: api_usage_daily ${ten}`);
  }
  const { rows: coSan } = await c.query(`SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')`);
  if (coSan.length) lech.push(`PB13 cụm đã có role ${coSan.map((r) => r.rolname).join(",")} trước test — không đo được trong giao dịch`);
  else {
    await trongGd(async () => {
      await c.query(`CREATE ROLE anon NOLOGIN`);
      await c.query(`CREATE ROLE authenticated NOLOGIN`);
      await c.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated`);
      // Đối chứng dương: bảng tạo sau default privileges cho anon quyền SELECT (giống Supabase).
      await c.query(`CREATE TABLE pb13_thu_default (x int)`);
      const { rows: dc } = await c.query(`SELECT has_table_privilege('anon', 'public.pb13_thu_default', 'SELECT') AS co`);
      if (dc[0].co !== true) lech.push("PB13 đối chứng default privileges hỏng: anon không có SELECT trên bảng thử");
      // Bảng tạo lại khi đã có default privileges kiểu Supabase, rồi 141 phải thu hồi.
      await c.query(`DROP TABLE api_usage_daily, api_keys, api_agreements, api_clients`);
      await c.query(MIG);
      for (const t of BANG) {
        for (const r of ["anon", "authenticated"]) {
          const { rows } = await c.query(
            `SELECT bool_or(has_table_privilege($1, $2, q)) AS co FROM unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) q`,
            [r, `public.${t}`]);
          if (rows[0].co) lech.push(`PB13 anon có quyền: ${t} (${r})`);
        }
      }
    });
    const { rows: con } = await c.query(`SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')`);
    if (con.length) lech.push(`PB13 role còn lại trên cụm sau test: ${con.map((r) => r.rolname).join(",")}`);
  }
  assert.deepEqual(lech, [], `PB13-AC-4 ${lech.length} ô lệch:\n${lech.join("\n")}`);
});

// ── Dọn: sau lượt test không còn role sót trên cụm (chấm-1 vòng 1 bắt role còn lại trên one-invest-db) ─────────────────
test("PB13 dọn role sau lượt test", async () => {
  const lech = [];
  thongBao.length = 0;
  await c.query(LUI);
  const { rows: b } = await c.query(`SELECT relname FROM pg_class WHERE relname = ANY($1) AND relnamespace = 'public'::regnamespace`, [BANG]);
  for (const r of b) lech.push(`PB13 dọn còn bảng: ${r.relname}`);
  const { rows: con } = await c.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [ROLE]);
  if (con.length) {
    // Còn role chỉ hợp lệ khi lùi báo đúng những DB KHÁC đang thật sự dùng role (lượt khác chạy song song).
    const bao = thongBao.find((m) => m.includes("role còn dùng ở"));
    const { rows: dung } = await c.query(
      `SELECT DISTINCT d.datname FROM pg_shdepend s JOIN pg_database d ON d.oid = s.dbid
        WHERE s.refclassid = 'pg_authid'::regclass AND s.refobjid = (SELECT oid FROM pg_roles WHERE rolname = $1) AND d.datname <> current_database()`, [ROLE]);
    if (!bao || dung.length === 0 || !dung.every((r) => bao.includes(r.datname))) lech.push(`PB13 role sót sau lượt: ${ROLE}`);
  }
  assert.deepEqual(lech, [], `PB13 dọn ${lech.length} ô lệch:\n${lech.join("\n")}`);
});
