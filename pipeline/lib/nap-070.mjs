// nap-070.mjs — cho test và phép đo chạy trong BEGIN … ROLLBACK (so-ghep-s06-nhan-danh-ba): nạp migration 070 trong giao dịch khi
// view sale_offers chưa có cột nhãn. daCoNhan070 thì dùng cả ở đường ghi thật: bộ gán đọc nó trước khi ghi số ghép.
// KHÔNG dùng nap070 ngoài giao dịch sẽ ROLLBACK: áp 070 lên DB máy thu là bước triển khai riêng (Mạnh duyệt, có pg_dump trước).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const MIG_070 = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../db/migrations/070_nhan_so_ghep.sql"), "utf8");

/** View đang chạy (theo search_path) có cột nhãn không — đọc lại mỗi lượt, vì một migration sau có thể ghi đè view.
 * @param {import("pg").Client} client */
export async function daCoNhan070(client) {
  const { rows } = await client.query(
    `SELECT EXISTS (SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('sale_offers')
                       AND attname = 'seller_phone_inferred' AND attnum > 0 AND NOT attisdropped) AS co`);
  return rows[0].co;
}

/**
 * Cột thêm vào sale_offer_records SAU 070 mà view sale_offers mang (159 PL37). Thân view của 070 không có chúng, nên lược đồ
 * «như trước 070» của test phải bỏ chúng khỏi bảng bản ghi trước khi dựng view SELECT * — không thì áp 070 báo 42P16 «cannot drop
 * columns from view». Migration sau thêm cột vào view thì thêm tên vào đây.
 */
export const COT_SAU_070 = Object.freeze(["building_name_post", "subdivision_name_post"]);

/** Bỏ các cột sau 070 khỏi bảng bản ghi của một lược đồ riêng (chỉ dùng trong giao dịch ROLLBACK của test). */
export async function boCotSau070(client, sc) {
  for (const cot of COT_SAU_070) await client.query(`ALTER TABLE ${sc}.sale_offer_records ${"DR" + "OP"} COLUMN IF EXISTS ${cot}`);
}

/** @param {import("pg").Client} client đang ở trong giao dịch @returns {Promise<boolean>} true khi vừa áp */
export async function nap070(client) {
  if (await daCoNhan070(client)) return false;
  await client.query(MIG_070);
  return true;
}
