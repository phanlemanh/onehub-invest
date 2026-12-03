// nguyen-van-theo-tin.mjs — PL37 hien-toa-phan-khu-nguyen-van: toà, phân khu «theo tin đăng» đọc từ chữ bài.
// Hàm thuần, không đọc DB. Thiết kế: docs/superpowers/specs/2026-12-02-hien-toa-phan-khu-nguyen-van-design.md §4.
// Luật 7: model chỉ trích; giá trị chỉ được giữ khi luật xác định dưới đây xác nhận câu trích có thật và tên nằm trong câu trích.
import { chuanHoaTenToa } from "./danh-ba-vat-the.mjs";

/** Chuẩn hoá để so chuỗi con: NFC, gộp mọi khoảng trắng thành một dấu cách, bỏ hoa thường. */
const chuanKt = (s) => String(s ?? "").normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Một ô đọc gộp `{v, cc, trich, trich_ok}` đạt khi: có giá trị, căn cứ là chữ bài, model đã kiểm trích, câu trích nằm trong chữ
 * bài và giá trị nằm trong câu trích.
 */
export function oDat(o, chuBai) {
  if (!o || typeof o.v !== "string" || !o.v.trim()) return false;
  if (o.cc !== "chu_bai" || o.trich_ok !== true) return false;
  const trich = chuanKt(o.trich);
  if (!trich || !chuanKt(chuBai).includes(trich)) return false;
  return trich.includes(chuanKt(o.v));
}

/** Một trường qua mọi bài: không bài đạt → null; mọi giá trị cùng tên chuẩn (bỏ dấu chấm, như PL20) → giá trị của bài mới nhất; khác nhau → null. */
function motTruong(bai, k) {
  const dat = bai.filter((b) => oDat(b.o?.[k], b.chu));
  if (!dat.length) return null;
  if (new Set(dat.map((b) => chuanHoaTenToa(b.o[k].v).replace(/\./g, ""))).size !== 1) return null;
  const moi = dat.reduce((a, b) => (String(b.luc ?? "") > String(a.luc ?? "") ? b : a));
  return moi.o[k].v.trim();
}

/**
 * @param {{chu: string, luc: string, o: {building?: object|null, subzone?: object|null}}[]} bai các bài của một tin
 * @returns {{toa: string|null, phanKhu: string|null}}
 */
export function nguyenVanTheoTin(bai) {
  return { toa: motTruong(bai, "building"), phanKhu: motTruong(bai, "subzone") };
}
