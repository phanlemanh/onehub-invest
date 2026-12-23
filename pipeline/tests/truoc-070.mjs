// truoc-070.mjs — trợ giúp CHỈ cho test (kiem-do-sau-070, so-ghep-s06): dựng lược đồ «như trước 070» trong lược đồ thử.
// Không nằm trong pipeline/lib: thư viện mà script chạy thật dùng không được chứa lệnh xoá cột (GS phán 02/12, PL37 vòng 3).

/**
 * Cột thêm vào sale_offer_records SAU 070 mà view sale_offers mang (159 PL37, 169 TS1, 170 CG12, 176 GT6). Thân view của 070 không có chúng, nên lược đồ
 * «như trước 070» của test phải bỏ chúng khỏi bảng bản ghi trước khi dựng view SELECT * — không thì áp 070 báo 42P16 «cannot drop
 * columns from view». Migration sau thêm cột vào view thì thêm tên vào đây.
 */
export const COT_SAU_070 = Object.freeze([
  "building_name_post", "subdivision_name_post", // 159
  "direction_faces", "furnished", "documents_available", // 169
  "view", // 170
  "original_list_price", "previous_list_price", "price_change_timestamp", // 176
]);

/**
 * Bỏ các cột sau 070 khỏi bảng bản ghi của một lược đồ thử. Rào: chỉ chạy trên DB của riêng lượt (oneinvest_suite_*, hay DB dùng một lần của
 * runner CI) và lược đồ khác public; ngược lại ném lỗi, không xoá gì.
 * @param {import("pg").Client} client đang trong giao dịch ROLLBACK của test
 * @param {string} sc tên lược đồ thử
 * @returns {Promise<{cot: string, kieu: string}[]>} các cột đã bỏ kèm kiểu, để traCotSau070 trả lại
 */
export async function boCotSau070(client, sc) {
  if (!/^[a-z][a-z0-9_]*$/.test(sc) || sc === "public") throw new Error(`boCotSau070: chỉ chạy trên lược đồ thử, nhận «${sc}»`);
  const { rows } = await client.query("SELECT current_database() AS db");
  // Runner CI dựng Postgres dùng một lần tên «oneinvest»; máy thu không đặt hai biến này nên rào ở đó không đổi.
  const ciDungMotLan = process.env.GITHUB_ACTIONS === "true" && process.env.CI === "true" && rows[0].db === "oneinvest";
  if (!ciDungMotLan && !/^oneinvest_suite_[a-z0-9_]+$/.test(rows[0].db)) throw new Error(`boCotSau070: chỉ chạy trên DB của riêng lượt, nhận «${rows[0].db}»`);
  const { rows: co } = await client.query(
    `SELECT column_name AS cot, format_type(a.atttypid, a.atttypmod) AS kieu
       FROM information_schema.columns c JOIN pg_attribute a ON a.attrelid = to_regclass($1) AND a.attname = c.column_name
      WHERE c.table_schema = $2 AND c.table_name = 'sale_offer_records' AND c.column_name = ANY ($3) ORDER BY c.ordinal_position`,
    [`${sc}.sale_offer_records`, sc, COT_SAU_070]);
  for (const cot of COT_SAU_070) await client.query(`ALTER TABLE ${sc}.sale_offer_records DROP COLUMN IF EXISTS ${cot}`);
  return co;
}

/**
 * Trả lại vào bảng bản ghi các cột boCotSau070 vừa bỏ, SAU khi view «như trước 070» đã dựng (SELECT * dựng xong thì không mang cột
 * thêm sau). Cho test chạy phân xử hay transform thật trên lược đồ ấy: resolve_offer_fields (169) ghi ba cột 169 vào bảng.
 * @param {import("pg").Client} client
 * @param {string} sc tên lược đồ thử
 * @param {{cot: string, kieu: string}[]} ds kết quả của boCotSau070
 */
export async function traCotSau070(client, sc, ds) {
  if (!/^[a-z][a-z0-9_]*$/.test(sc) || sc === "public") throw new Error(`traCotSau070: chỉ chạy trên lược đồ thử, nhận «${sc}»`);
  for (const { cot, kieu } of ds) {
    if (!COT_SAU_070.includes(cot)) throw new Error(`traCotSau070: cột lạ «${cot}»`);
    await client.query(`ALTER TABLE ${sc}.sale_offer_records ADD COLUMN IF NOT EXISTS ${cot} ${kieu}`);
  }
}
