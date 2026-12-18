/** Nhãn số lệch của thẻ «Căn lệch» — hàm thuần, dùng chung client và test (không kéo lib/db). */

/** Số lệch theo loại — khoá evidence do pipeline/lib/s09-can-dung.mjs ghi; nhãn và thứ tự hiện trên thẻ. */
export const LOAI_LECH = [
  ["so_lech_tang", "Có cùng số căn, khác tầng"],
  ["so_khong_co", "Toà không có số căn này"],
  ["so_khop_nhieu", "Khớp từ hai căn trở lên"],
  ["so_tang_ngoai_khuon", "Tên tầng không đọc được thành số"],
  ["so_chi_s09_con_lai", "Đã nằm trong danh bạ, chỉ S09 có"],
] as const;

export type SoLech = { khoa: string; nhan: string; so: number };

export function soLechTheoLoai(evidence: Record<string, unknown>): SoLech[] {
  return LOAI_LECH.map(([khoa, nhan]) => {
    const n = Number(evidence[khoa]);
    return { khoa, nhan, so: Number.isFinite(n) ? n : 0 };
  });
}
