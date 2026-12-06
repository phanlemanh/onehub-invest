// truoc-070.mjs — trợ giúp CHỈ cho test (kiem-do-sau-070, so-ghep-s06): dựng lược đồ «như trước 070» trong lược đồ thử.
// Không nằm trong pipeline/lib: thư viện mà script chạy thật dùng không được chứa lệnh xoá cột (GS phán 02/12, PL37 vòng 3).

/**
 * Cột thêm vào sale_offer_records SAU 070 mà view sale_offers mang (159 PL37, 169 TS1). Thân view của 070 không có chúng, nên lược đồ
 * «như trước 070» của test phải bỏ chúng khỏi bảng bản ghi trước khi dựng view SELECT * — không thì áp 070 báo 42P16 «cannot drop
 * columns from view». Migration sau thêm cột vào view thì thêm tên vào đây.
 */
export const COT_SAU_070 = Object.freeze([
  "building_name_post", "subdivision_name_post", // 159
  "direction_faces", "furnished", "documents_available", // 169
]);

/**
 * Bỏ các cột sau 070 khỏi bảng bản ghi của một lược đồ thử. Rào: chỉ chạy trên DB của riêng lượt (oneinvest_suite_*, hay DB dùng một lần của
 * runner CI) và lược đồ khác public; ngược lại ném lỗi, không xoá gì.
 * @param {import("pg").Client} client đang trong giao dịch ROLLBACK của test
 * @param {string} sc tên lược đồ thử
 */
export async function boCotSau070(client, sc) {
  if (!/^[a-z][a-z0-9_]*$/.test(sc) || sc === "public") throw new Error(`boCotSau070: chỉ chạy trên lược đồ thử, nhận «${sc}»`);
  const { rows } = await client.query("SELECT current_database() AS db");
  // Runner CI dựng Postgres dùng một lần tên «oneinvest»; máy thu không đặt hai biến này nên rào ở đó không đổi.
  const ciDungMotLan = process.env.GITHUB_ACTIONS === "true" && process.env.CI === "true" && rows[0].db === "oneinvest";
  if (!ciDungMotLan && !/^oneinvest_suite_[a-z0-9_]+$/.test(rows[0].db)) throw new Error(`boCotSau070: chỉ chạy trên DB của riêng lượt, nhận «${rows[0].db}»`);
  for (const cot of COT_SAU_070) await client.query(`ALTER TABLE ${sc}.sale_offer_records DROP COLUMN IF EXISTS ${cot}`);
}
