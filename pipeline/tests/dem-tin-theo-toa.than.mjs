// dem-tin-theo-toa.than.mjs — HT108: thân câu đếm lấy nguyên văn từ migration 190 và từ tệp lùi; mọi phép đo của hồ sơ đọc ở đây, không chép câu ra chỗ khác.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
// HT108_GOC_MIG chỉ để thử thước trên bản nháp; phép đo thật không đặt.
const MIG = process.env.HT108_GOC_MIG || path.join(GOC, "db/migrations");
export const TEP_190 = path.join(MIG, "190_dem_tin_theo_toa_nhanh.sql");
export const TEP_LUI = path.join(MIG, "lui/lui-190.sql");
export const VIEW = "v_chieu_listing_counts";

const doc = (tep, ten) => { try { return readFileSync(tep, "utf8"); } catch { throw new Error(`HT108 không đọc được ${ten}`); } };
export const sql190 = () => doc(TEP_190, "190");
export const sqlLui = () => doc(TEP_LUI, "lui-190");
function than(sql, ten) {
  const m = [...sql.matchAll(/CREATE OR REPLACE VIEW v_chieu_listing_counts AS\s+([^;]+);/g)];
  if (m.length !== 1) throw new Error(`HT108 ${ten}: cần đúng một câu tạo view, thấy ${m.length}`);
  return m[0][1].trim();
}
export const thanMoi = () => than(sql190(), "190");
export const thanCu = () => than(sqlLui(), "lui-190");

const CAT = {
  "dang-rao": [" AND o.offer_status = 'active'", ""],
  "muc-toa": ["ob.muc = 'toa' AND ", ""],
  "trang-thai-gan": ["ob.status = 'gan' AND ", ""],
  "mot-tin-mot-lan": ["count(DISTINCT ob.offer_id)", "count(ob.offer_id)"],
  "trong-ban-chieu": [" WHERE building_key IN (SELECT building_key FROM toa)", ""],
};
export const DIEU_KIEN = Object.keys(CAT);
/** Bỏ đúng một điều kiện khỏi thân mới; mẫu cắt không khớp đúng một chỗ thì ném lỗi (thước hỏng, không phải xanh). */
export function boDieuKien(sql, ten) {
  const [a, b] = CAT[ten], n = sql.split(a).length - 1;
  if (n !== 1) throw new Error(`HT108 thước không cấy được «${ten}»: mẫu khớp ${n} chỗ`);
  return sql.replace(a, b);
}
/** Địa chỉ DB của riêng lượt; DB nào khác thì dừng. */
export function dbLuot() {
  const u = process.env.DATABASE_URL ?? "";
  if (!/\/oneinvest_suite_ht108[a-z0-9_]*$/.test(u.split("?")[0])) { console.error("HT108: chỉ chạy trên DB của riêng lượt oneinvest_suite_ht108*"); process.exit(2); }
  return u;
}
