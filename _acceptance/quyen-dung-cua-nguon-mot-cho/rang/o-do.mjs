// o-do.mjs — ô mà E2, E3, E5 thật sự đo. Ba phép đo lặp trên chính các danh sách này; E10 so chúng với nhóm «lọc theo sổ» của
// DUONG_DOC. Không chạm DB, import được ở test thuần.
export const NGUON_TIN = ["S03", "S05", "S06"];
export const NGUON_API = ["S01", ...NGUON_TIN];
export const NGUON_ANH = ["S03", "S06"];
export const MAT_CONG = ["Bán", "Cho thuê", "chi tiết", "Xem số", "trang dự án"];
export const MAT_API = ["danh sách", "giá tốt", "thuê ngắn hạn", "một tin"];
/** Ô của E3 mà nguồn không có ở mặt ấy. */
export const KHONG_AP_DUNG = new Map([["S01 · giá tốt", "tin thuê ngắn hạn không có số so giá"],
  ...NGUON_TIN.map((s) => [`${s} · thuê ngắn hạn`, "nguồn này chỉ có tin bán và thuê dài hạn"])]);

const cap = (loai, mat, ma) => ma.map((code) => `${code} · ${loai} · ${mat}`);
/** Cặp ô × mặt mà mỗi phép đo tắt rồi xem dữ liệu có ngừng ra không. */
export const CAP_DO = {
  E2: cap("listings", "portal", NGUON_TIN),
  E3: cap("listings", "api", NGUON_API.filter((s) => MAT_API.some((m) => !KHONG_AP_DUNG.has(`${s} · ${m}`)))),
  E5: cap("media", "api", NGUON_ANH),
};
