// nap-141.mjs — E8 (GS phán 05/12): nạp migration 141 (PB13, chưa vào main) vào DB lượt `db-thu.sh --chay` trước khi chạy mọi
// test data-api. Cụm rỗng (`--chay-trong`) không đo được bảy ca cần dữ liệu thật (PB4-AC-1..4, DRL-PB6, PB20-AC-1/2), còn bản
// chép có dữ liệu chưa có 141 — nên nạp 141 vào chính DB của lượt. 141 idempotent (đầu tệp).
// Rào: chỉ nhận DATABASE_URL trỏ DB tên oneinvest_suite_*; DB khác (DB chung, DB máy thu) thì thoát 2, không chạm.
// Gọi từ gốc kho, trong lệnh của db-thu.sh --chay (DATABASE_URL do db-thu.sh đặt).
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const url = process.env.DATABASE_URL ?? "";
const ten = (() => { try { return new URL(url).pathname.replace(/^\//, ""); } catch { return ""; } })();
if (!/^oneinvest_suite_[a-z0-9_]+$/.test(ten)) {
  console.error(`nap-141: từ chối — DATABASE_URL không trỏ DB lượt oneinvest_suite_* (thấy «${ten || "vắng"}»)`);
  process.exit(2);
}
const { Client } = createRequire(path.join(ROOT, "data-api", "package.json"))("pg");
const sql = readFileSync(path.join(ROOT, "db", "migrations", "141_khach_api.sql"), "utf8");
const c = new Client({ connectionString: url });
await c.connect();
try {
  await c.query(sql);
  const { rows } = await c.query(
    "SELECT count(*)::int AS n FROM unnest(ARRAY['api_clients','api_agreements','api_keys','api_usage_daily']) t WHERE to_regclass(t) IS NOT NULL");
  console.log(`nap-141: đã nạp 141 vào ${ten}; bảng khách có mặt ${rows[0].n}/4`);
} finally {
  await c.end();
}
