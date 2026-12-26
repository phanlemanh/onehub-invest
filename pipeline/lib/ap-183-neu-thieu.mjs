// ap-183-neu-thieu.mjs — HT87 trần chung tiền model: test chạm bộ gọi model áp migration 183 vào DB lượt khi DB ấy (bản chép máy thu) chưa có
// bảng ai_spend. Đã có thì trả ngay, không xét tên DB (CI và cụm dùng một lần dựng đủ migration). Thiếu bảng thì chỉ nhận DB
// `oneinvest_suite_*`, đọc bằng current_database(); hai tiến trình cùng gọi thì khoá advisory cho một bên áp.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

import { apMigration } from "./ap-172-neu-cu.mjs";

const pg = createRequire(new URL("../../app/package.json", import.meta.url))("pg");
export const TEP_183 = fileURLToPath(new URL("../../db/migrations/183_tran_chung_tien_model.sql", import.meta.url));
const KHOA_AP_183 = 3_717_200_183;

/**
 * @param {string} databaseUrl
 * @returns {Promise<boolean>} true khi lượt này đã áp
 */
export async function apNeuThieu183(databaseUrl) {
  const c = new pg.Client({ connectionString: databaseUrl });
  await c.connect();
  try {
    const co = async () => (await c.query("SELECT to_regclass('public.ai_spend') IS NOT NULL AS co")).rows[0].co;
    if (await co()) return false;
    const ten = (await c.query("SELECT current_database() AS d")).rows[0].d;
    if (!/^oneinvest_suite_/.test(ten)) throw new Error(`apNeuThieu183: DB ${ten} không phải DB lượt oneinvest_suite_*`);
    await c.query("SELECT pg_advisory_lock($1::bigint)", [KHOA_AP_183]);
    if (await co()) return false;
    await apMigration(databaseUrl, TEP_183);
    return true;
  } finally {
    await c.end(); // đóng kết nối là nhả khoá phiên
  }
}
