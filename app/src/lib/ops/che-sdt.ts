/**
 * Che số điện thoại trong chữ bài trước khi chữ rời máy chủ (GT7 `ngan-bai-da-gop` AC-3). SĐT VN: mở đầu `0`, `84` hay `+84`, 9–11 chữ số,
 * cho phép dấu chấm, gạch, khoảng trắng giữa các số. Đuôi nhóm nghìn của một số tiền («2.700.000.000») KHÔNG phải SĐT — cùng luật với
 * `laDuoiNhomNghin` của bộ đọc (pipeline/transform-zalo.mjs), viết lại ở đây vì app không import pipeline.
 */
const SDT = /(?<!\d)(?:\+?84|0)(?:[.\-\s]?\d){8,10}(?!\d)/g

export const DAU_CHE = "•••"

/** Khớp ở vị trí `i` là đuôi nhóm nghìn: đứng ngay sau «chữ số + dấu chấm/phẩy» và chỉ gồm các nhóm 3 chữ số nối bằng cùng dấu ấy. */
function laDuoiNhomNghin(t: string, m: string, i: number): boolean {
  const dau = t[i - 1]
  if ((dau !== "." && dau !== ",") || !/\d/.test(t[i - 2] ?? "")) return false
  const nhom = m.split(dau)
  return nhom.length >= 2 && nhom.every((g) => /^\d{3}$/.test(g))
}

/** Một dãy bắt đầu bằng số trong cụm giá nhóm nghìn («2.700.000.000»): không che. */
function trongSoTien(t: string, m: string, i: number): boolean {
  if (laDuoiNhomNghin(t, m, i)) return true
  const sau = t.slice(i + m.length)
  // «0.700.000.000» không có thật; nhưng «2.700.000.000» bị khớp từ «700…» ở giữa — đã loại bằng (?<!\d). Dãy mở đầu khớp mà ngay sau là
  // «.ddd» thì là phần đầu của số tiền nhóm nghìn.
  return /^[.,]\d{3}(?!\d)/.test(sau) && /^\d{1,3}(?:[.,]\d{3})+$/.test(m)
}

export function cheSdt(text: string): string {
  return text.replace(SDT, (m, i: number, t: string) => (trongSoTien(t, m, i) ? m : DAU_CHE))
}
