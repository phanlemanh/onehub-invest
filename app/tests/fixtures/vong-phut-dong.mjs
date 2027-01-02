// vong-phut-dong.mjs — dòng thử của khối «Vòng phút của tin S03» (BT37). Dòng đóng bằng CHÍNH `gopDong` của lệnh đo, nên khuôn dòng đổi là ca thử đổi theo.
// Phần đủ ảnh chưa có lệnh đo nào sinh: `anh` ở đây viết theo thiết kế mục «Dòng lưu», cùng khoá với `chu` cộng `khong_anh`.
import { congNgay, daChot, dauNgay, gopDong } from "../../../scripts/vong-phut/dong.mjs";
export { congNgay };
export const TEN_KIEM = "s03-vong-phut";

/** @param {string} day
 * @param {{ chu?: object, anh?: object | null, bai?: number, baiTruoc?: number[], doi?: object[], chuaHien?: number, dungLai?: boolean, tam?: boolean }} sua
 * @returns {{ entity: string, check_name: string, status: string, checked_at: string, detail: string }}
 * Dòng của một ngày. `chu`, `anh`: { n, p50, p90, kip10, kip30, muon, cho }; `luc`: giờ đo, mặc định 05:00 ngày D+7. `thieu`, `dungLai` là chuyện của lệnh đo. */
export function dongVp(day, { chu = {}, anh = null, bai = 200, baiTruoc = Array(14).fill(200), doi = [], chuaHien = 0, dungLai = false, tam = false } = {}) {
  const luc = tam ? dauNgay(congNgay(day, 1)) + 6 * 3600e3 : dauNgay(congNgay(day, 7)) + 5 * 3600e3;
  const moi = { n: 20, p50: 20, p90: 40, kip10: 2, kip30: 12, muon: 0, cho: 0, chua_hien: chuaHien, ...chu };
  const d = gopDong({ ngay: day, moi, bai, baiTruoc, doi, luc, dungLai });
  if (d.chot !== daChot(day, luc) || d.chot === tam) throw new Error("dữ liệu thử sai giờ đo");
  return { entity: day, check_name: TEN_KIEM, status: "pass", checked_at: d.do_luc, detail: JSON.stringify(anh ? { ...d, anh } : d) };
}
/** @param {string} cuoi
 * @param {number} n
 * @param {(day: string, k: number) => object | null} sua
 * `n` ngày kết ở `cuoi`; `sua(day, k)`: k là số ngày lùi, trả null để bỏ ngày. */
export const nhieuNgay = (cuoi, n, sua = () => ({})) =>
  Array.from({ length: n }, (_, i) => n - 1 - i).flatMap((k) => { const d = congNgay(cuoi, -k), x = sua(d, k); return x === null ? [] : [dongVp(d, x)]; });
