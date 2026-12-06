#!/usr/bin/env node
// mau.mjs — PB13 khach-api-bon-bang-va-quyen, AC-5 (eval E5). Chạy qua db/db-thu.sh (DATABASE_URL = DB thử của riêng lượt):
//   bash db/db-thu.sh oneinvest_suite_pb13mau --chay-trong node _acceptance/khach-api-bon-bang-va-quyen/probes/mau.mjs
// (cụm PostGIS dùng một lần của riêng lượt — role onehub_data_api có phạm vi cả cụm, không dùng chung với lượt khác).
// (a) áp db/migrations/141_khach_api.sql hai lần trên DB thử: cả hai lần không lỗi, lược đồ bốn bảng (cột, ràng buộc, chỉ mục)
//     không đổi ở lần hai;
// (b) dựng DB rỗng từ data-api/db/schema.sql + seed.sql: đủ bốn bảng, cùng 33 cột, cùng tập (bảng, contype, pg_get_constraintdef)
//     và pg_get_indexdef như DB thử, tên khớp danh sách viết trước; bốn bảng rỗng.
// Gốc kho tính từ vị trí tệp (probe chiều đỏ chạy bản chép). Thoát 0 đạt, 1 lệch (mỗi lệch một dòng «PB13 …»), 2 thiếu DATABASE_URL.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const pg = createRequire(path.join(ROOT, "app", "package.json"))("pg");
const QUAN = process.env.DATABASE_URL;
if (!QUAN) { console.log("mau.mjs: thiếu DATABASE_URL — chạy qua bash db/db-thu.sh <tên> --chay node <probe>"); process.exit(2); }
const tenThu = new URL(QUAN).pathname.slice(1);
if (!tenThu.includes("_suite_")) { console.log(`mau.mjs: từ chối chạy — DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenThu || "trống"}»)`); process.exit(2); }
const LUI = readFileSync(path.join(ROOT, "db", "migrations", "lui", "lui-141.sql"), "utf8");
const urlDb = (db) => { const u = new URL(QUAN); u.pathname = `/${db}`; return u.toString(); };
const BANG = ["api_clients", "api_agreements", "api_keys", "api_usage_daily"];

// Danh sách viết trước (design §2): 22 ràng buộc (không tính NOT NULL), 6 chỉ mục.
const RANG_BUOC = {
  api_clients: ["api_clients_pkey", "api_clients_org_name_check", "api_clients_kind_check", "api_clients_status_check"],
  api_agreements: ["api_agreements_pkey", "api_agreements_client_id_fkey", "api_agreements_layers_nonempty_check",
    "api_agreements_layers_known_check", "api_agreements_layers_distinct_check", "api_agreements_daily_call_quota_check",
    "api_agreements_daily_contact_quota_check", "api_agreements_valid_range_check"],
  api_keys: ["api_keys_pkey", "api_keys_client_id_fkey", "api_keys_key_hash_key", "api_keys_key_hash_check",
    "api_keys_key_prefix_check", "api_keys_revoked_by_check"],
  api_usage_daily: ["api_usage_daily_pkey", "api_usage_daily_key_id_fkey", "api_usage_daily_calls_check",
    "api_usage_daily_contact_listings_check"],
};
const CHI_MUC = {
  api_clients: ["api_clients_pkey"],
  api_agreements: ["api_agreements_pkey", "api_agreements_one_active_idx"],
  api_keys: ["api_keys_pkey", "api_keys_key_hash_key"],
  api_usage_daily: ["api_usage_daily_pkey"],
};

/** Ảnh lược đồ bốn bảng: bảng có mặt, cột, ràng buộc (tên → định nghĩa), chỉ mục (tên → định nghĩa), số dòng. */
async function anh(c) {
  const co = new Set((await c.query(`SELECT relname FROM pg_class WHERE relkind = 'r' AND relname = ANY($1)
                                       AND relnamespace = 'public'::regnamespace`, [BANG])).rows.map((r) => r.relname));
  const cot = (await c.query(
    `SELECT table_name || '.' || column_name AS k, data_type || ' ' || is_nullable || ' ' || (column_default IS NOT NULL) AS v
       FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ANY($1)`, [BANG])).rows;
  const rb = (await c.query(
    `SELECT t.relname || '.' || k.conname AS k, k.contype::text || ' ' || pg_get_constraintdef(k.oid) AS v
       FROM pg_constraint k JOIN pg_class t ON t.oid = k.conrelid
      WHERE t.relname = ANY($1) AND t.relnamespace = 'public'::regnamespace AND k.contype <> 'n'`, [BANG])).rows;
  const cm = (await c.query(
    `SELECT tablename || '.' || indexname AS k, indexdef AS v FROM pg_indexes WHERE schemaname = 'public' AND tablename = ANY($1)`, [BANG])).rows;
  const dong = {};
  for (const t of co) dong[t] = Number((await c.query(`SELECT count(*) AS n FROM ${t}`)).rows[0].n);
  const m = (rows) => new Map(rows.map((r) => [r.k, r.v]));
  return { co, cot: m(cot), rb: m(rb), cm: m(cm), dong };
}
const giong = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

const loi = [];
// (a) áp hai lần trên DB thử.
const c = new pg.Client({ connectionString: QUAN });
c.on("error", () => {});
await c.connect();
const MIG = readFileSync(path.join(ROOT, "db", "migrations", "141_khach_api.sql"), "utf8");
let thu;
try {
  // Dựng sạch trước khi đo: bảng do migration dựng sẵn (IF NOT EXISTS) được gỡ, để lần áp 1 dựng từ chính tệp đang đo.
  await c.query(LUI);
  const anhLan = [];
  for (const lan of [1, 2]) {
    try { await c.query(MIG); } catch (e) { loi.push(`PB13 áp lần ${lan} lỗi: ${e.code ?? "?"} ${String(e.message).slice(0, 120)}`); }
    anhLan.push(await anh(c));
  }
  thu = anhLan[1];
  const [a1, a2] = anhLan;
  for (const k of ["cot", "rb", "cm"]) if (!giong(a1[k].entries(), a2[k].entries())) loi.push(`PB13 áp lần hai đổi lược đồ: ${k}`);
} finally {
  // Role có phạm vi cả cụm: dọn bằng lui-141 trước khi đóng (DB thử của lượt bị db-thu.sh xoá sau đó).
  try { await c.query(LUI); } catch (e) { loi.push(`PB13 dọn role lỗi: ${e.code ?? "?"} ${String(e.message).slice(0, 120)}`); }
  await c.end();
}
// Ảnh DB thử phải khớp danh sách viết trước (tên) — để bên mẫu không «khớp» với một migration thiếu.
for (const t of BANG) {
  for (const n of RANG_BUOC[t]) if (!thu.rb.has(`${t}.${n}`)) loi.push(`PB13 migration thiếu ràng buộc: ${t}.${n}`);
  for (const n of CHI_MUC[t]) if (!thu.cm.has(`${t}.${n}`)) loi.push(`PB13 migration thiếu chỉ mục: ${t}.${n}`);
}
const soRb = Object.values(RANG_BUOC).flat().length, soCm = Object.values(CHI_MUC).flat().length;
if (thu.rb.size !== soRb) loi.push(`PB13 migration có ${thu.rb.size} ràng buộc ≠ ${soRb} viết trước`);
if (thu.cm.size !== soCm) loi.push(`PB13 migration có ${thu.cm.size} chỉ mục ≠ ${soCm} viết trước`);

// (b) lược đồ mẫu trên DB rỗng. Tệp nào dựng lỗi thì đỏ (vòng 1: seed.sql hỏng mà E5 vẫn xanh); đối chứng cùng lượt: seed.sql cấy
// một câu hỏng phải ra lỗi dựng đúng tên tệp.
async function dungMau(nhan, tep) {
  const db = `oneinvest_suite_pb13_${nhan}_${process.pid}`;
  const quan = new pg.Client({ connectionString: QUAN });
  await quan.connect();
  const loiDung = [];
  try {
    await quan.query(`DROP DATABASE IF EXISTS ${db}`);
    await quan.query(`CREATE DATABASE ${db}`);
    const m = new pg.Client({ connectionString: urlDb(db) });
    m.on("error", () => {});
    await m.connect();
    try {
      for (const [ten, sql] of tep) {
        try { await m.query(sql); }
        catch (e) {
          loiDung.push(`PB13 lược đồ mẫu dựng lỗi: ${ten} (${e.code ?? "?"} ${String(e.message).slice(0, 100)})`);
          await m.query("ROLLBACK").catch(() => {}); // tệp có BEGIN/COMMIT: lỗi để giao dịch treo, đọc ảnh sau đó phải được
        }
      }
      return { anh: await anh(m), loiDung };
    } finally {
      await m.end().catch(() => {});
    }
  } finally {
    await quan.query(`DROP DATABASE IF EXISTS ${db} WITH (FORCE)`).catch(() => {});
    await quan.end();
  }
}
const SCHEMA = readFileSync(path.join(ROOT, "data-api", "db", "schema.sql"), "utf8");
const SEED = readFileSync(path.join(ROOT, "data-api", "seed.sql"), "utf8");
const kq = await dungMau("mau", [["db/schema.sql", SCHEMA], ["seed.sql", SEED]]);
const mau = kq.anh;
loi.push(...kq.loiDung);
const hong = await dungMau("mauhong", [["db/schema.sql", SCHEMA], ["seed.sql", `${SEED}\nSELECT 1 FROM pb13_bang_khong_co;\n`]]);
if (!hong.loiDung.some((l) => l.startsWith("PB13 lược đồ mẫu dựng lỗi: seed.sql"))) loi.push("PB13 thước seed không đỏ: seed.sql cấy câu hỏng mà không ra lỗi dựng");
for (const t of BANG) {
  if (!mau.co.has(t)) { loi.push(`PB13 lược đồ mẫu thiếu bảng: ${t}`); continue; }
  if (mau.dong[t] !== 0) loi.push(`PB13 lược đồ mẫu có dòng: ${t} (${mau.dong[t]})`);
}
for (const [k, v] of thu.cot) if (mau.cot.get(k) !== v && mau.co.has(k.split(".")[0])) loi.push(`PB13 lược đồ mẫu lệch cột: ${k}`);
for (const k of mau.cot.keys()) if (!thu.cot.has(k)) loi.push(`PB13 lược đồ mẫu lệch cột: ${k} (thừa)`);
for (const [k, v] of thu.rb) if (mau.rb.get(k) !== v && mau.co.has(k.split(".")[0])) loi.push(`PB13 lược đồ mẫu lệch ràng buộc: ${k}`);
for (const k of mau.rb.keys()) if (!thu.rb.has(k)) loi.push(`PB13 lược đồ mẫu lệch ràng buộc: ${k} (thừa)`);
for (const [k, v] of thu.cm) if (mau.cm.get(k) !== v && mau.co.has(k.split(".")[0])) loi.push(`PB13 lược đồ mẫu lệch chỉ mục: ${k}`);
for (const k of mau.cm.keys()) if (!thu.cm.has(k)) loi.push(`PB13 lược đồ mẫu lệch chỉ mục: ${k} (thừa)`);

if (loi.length) {
  for (const l of loi) console.log(l);
  console.log(`mau: ${loi.length} lệch`);
  process.exit(1);
}
console.log(`mau: áp hai lần không đổi lược đồ; lược đồ mẫu đủ 4 bảng khớp migration (${mau.cot.size} cột, cùng tập ràng buộc và chỉ mục theo danh sách viết trước: ${mau.rb.size} ràng buộc, ${mau.cm.size} chỉ mục), 4 bảng rỗng`);
