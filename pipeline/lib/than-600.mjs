// than-600.mjs — DV7 du-an-cua-tin-len-dinh-vi: thân của pipeline/sql/600_data_flow.sql để chạy BÊN TRONG một giao dịch do
// bộ gọi giữ (chạy thử trên DB máy thu, đo hiệu năng, itest). Tệp 600 tự mở `BEGIN;` và chốt `COMMIT;` — để nguyên thì
// `COMMIT` chốt luôn giao dịch ngoài (vd 105 vừa áp thử) lên DB. Hàm bỏ ĐÚNG MỘT dòng `BEGIN;` và MỘT dòng `COMMIT;`, rồi
// từ chối nếu thân còn chữ COMMIT/END/ROLLBACK đứng riêng làm câu lệnh — bộ gọi phải thoát trước khi gửi câu nào.

/** @param {string} sql nội dung 600_data_flow.sql @returns {string} thân không tự mở/chốt giao dịch */
export function than600(sql) {
  const dong = sql.split("\n");
  const iB = dong.findIndex((d) => /^\s*BEGIN\s*;\s*$/i.test(d));
  const iC = dong.findLastIndex((d) => /^\s*COMMIT\s*;\s*$/i.test(d));
  if (iB < 0 || iC < 0) throw new Error("than-600: không thấy đúng một dòng BEGIN; và một dòng COMMIT; trong 600");
  const con = dong.filter((_, i) => i !== iB && i !== iC);
  const sach = con.map((d) => d.replace(/--.*$/, "")).join("\n");
  if (/(^|;)\s*(COMMIT|END|ROLLBACK|BEGIN|START\s+TRANSACTION)\s*;/im.test(sach)) {
    throw new Error("than-600: thân còn câu mở/chốt giao dịch — không chạy");
  }
  return con.join("\n");
}

// DV7: hai hàm dưới nằm ở đây (không ở refresh-data-flow.mjs) để test import được mà không kéo URL DB chung theo (DT-AC-7).
/** Dòng nối ô Định vị của 600 vào nguồn chung offer_project (DV7, migration 105). */
export const DONG_DINH_VI = /^dinh_vi_link AS MATERIALIZED \(SELECT offer_id FROM offer_project WHERE status = 'mot_du_an'\),$/m;

/**
 * DV7: DB chưa có `offer_project` (máy thu sau gộp mà chưa áp 105, hay DB chép cũ) → thay dòng nối Định vị bằng CTE rỗng như
 * trước DV7 và báo một dòng stderr, thay vì để cả lượt làm tươi lỗi. Có view (hay bảng cùng tên trên search_path) → giữ nguyên.
 * @param {import("pg").Client} c @param {string} sql @returns {Promise<string>}
 */
export async function dinhViKhiCoView(c, sql) {
  if (!DONG_DINH_VI.test(sql)) return sql;
  const { rows: [r] } = await c.query("SELECT to_regclass('offer_project') IS NOT NULL AS co");
  if (r?.co) return sql;
  console.error("refresh-data-flow: chưa có offer_project (chưa áp 105) — ô Định vị tạm bằng 0");
  return sql.replace(DONG_DINH_VI, "dinh_vi_link AS (SELECT NULL::text AS offer_id WHERE false),");
}

/** Dòng nối «Khớp toà» của 600 vào bộ ghép toà PL20 (view offer_building, migration 117) — ON25 `ops-hien-dung-chang-s03`. */
export const DONG_KHOP_TOA = /^toa_link AS MATERIALIZED \(SELECT offer_id FROM offer_building WHERE status = 'gan' AND muc = 'toa'\),$/m;

/**
 * ON25: DB chưa có `offer_building` (DB chép cũ, lược đồ thử chưa áp 117) → thay dòng nối Khớp toà bằng CTE rỗng như trước ON25 và
 * báo một dòng stderr, thay vì để cả lượt làm tươi lỗi. Có view (hay bảng cùng tên trên search_path) → giữ nguyên. Cùng khuôn
 * `dinhViKhiCoView`.
 * @param {import("pg").Client} c @param {string} sql @returns {Promise<string>}
 */
export async function toaKhiCoView(c, sql) {
  if (!DONG_KHOP_TOA.test(sql)) return sql;
  const { rows: [r] } = await c.query("SELECT to_regclass('offer_building') IS NOT NULL AS co");
  if (r?.co) return sql;
  console.error("refresh-data-flow: chưa có offer_building (chưa áp 117) — ô Khớp toà tạm bằng 0");
  return sql.replace(DONG_KHOP_TOA, "toa_link AS (SELECT NULL::text AS offer_id WHERE false),");
}

/** Hai dòng nối «Gắn căn» và «Khớp trục» của 600 vào bộ gắn trục, căn PL36 (view offer_unit, migration 131 + 138) — ON26. */
export const DONG_GAN_CAN = /^gan_can_link AS MATERIALIZED \(SELECT offer_id FROM offer_unit WHERE status = 'gan' AND muc = 'can'\),$/m;
export const DONG_KHOP_TRUC = /^truc_link AS MATERIALIZED \(SELECT offer_id FROM offer_unit WHERE status = 'gan' AND muc IN \('truc', 'can'\)\),$/m;

/**
 * ON26: DB chưa có `offer_unit` (chưa áp 131) → hai dòng nối về CTE rỗng như trước ON26 và báo một dòng stderr, thay vì để cả lượt
 * làm tươi lỗi. Có view (hay bảng cùng tên trên search_path) → giữ nguyên. Cùng khuôn `toaKhiCoView`.
 * @param {import("pg").Client} c @param {string} sql @returns {Promise<string>}
 */
export async function canKhiCoView(c, sql) {
  if (!DONG_GAN_CAN.test(sql) && !DONG_KHOP_TRUC.test(sql)) return sql;
  const { rows: [r] } = await c.query("SELECT to_regclass('offer_unit') IS NOT NULL AS co");
  if (r?.co) return sql;
  console.error("refresh-data-flow: chưa có offer_unit (chưa áp 131) — ô Gắn căn, Khớp trục tạm bằng 0");
  return sql
    .replace(DONG_GAN_CAN, "gan_can_link AS (SELECT NULL::text AS offer_id WHERE false),")
    .replace(DONG_KHOP_TRUC, "truc_link AS (SELECT NULL::text AS offer_id WHERE false),");
}

/** Dòng «Có hạng cấp toà» của 600 (CG11 `gia-tot-cap-toa`): tệp giữ dòng RỖNG; bộ chạy thay bằng dòng đọc bảng 147. */
export const DONG_HANG_TOA_RONG = "hang_toa_link AS (SELECT NULL::text AS offer_id WHERE false),";
export const DONG_HANG_TOA_THAT = "hang_toa_link AS MATERIALIZED (SELECT r.offer_id FROM offer_price_rank_toa r JOIN offer_building b ON b.offer_id = r.offer_id WHERE r.hang_pct IS NOT NULL AND b.status = 'gan'),";
export const DONG_HANG_TOA = /^hang_toa_link AS \(SELECT NULL::text AS offer_id WHERE false\),$/m;

/**
 * CG11: DB có `offer_price_rank_toa` (147) và `offer_building` → thay dòng rỗng của 600 bằng dòng đọc bảng (`that`, mặc định
 * DONG_HANG_TOA_THAT; test truyền bản đột biến). Thiếu một trong hai → giữ dòng rỗng (ô «Có hạng cấp toà» bằng 0) và báo một dòng
 * stderr. Tệp không còn dòng rỗng (người gọi đã tự thay) → giữ nguyên.
 * @param {import("pg").Client} c @param {string} sql @param {{ that?: string }} [o] @returns {Promise<string>}
 */
export async function hangToaKhiCoBang(c, sql, { that = DONG_HANG_TOA_THAT } = {}) {
  if (!DONG_HANG_TOA.test(sql)) return sql;
  const { rows: [r] } = await c.query(
    "SELECT to_regclass('offer_price_rank_toa') IS NOT NULL AND to_regclass('offer_building') IS NOT NULL AS co");
  if (!r?.co) {
    console.error("refresh-data-flow: chưa áp 147 hay chưa có offer_building — ô Có hạng cấp toà tạm bằng 0");
    return sql;
  }
  return sql.replace(DONG_HANG_TOA, () => that);
}
