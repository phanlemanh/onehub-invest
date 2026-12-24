// cot-cam-cloud.mjs — mẫu tên cột và khoá json không bao giờ được lên cloud, khai ở MỘT chỗ. Tách khỏi sync-cloud.mjs (HT85 AC-8) để lệnh đo
// dùng mẫu này mà không nạp tệp đồng bộ. Không import gì.

/** NG5 (Hỏi-5): mẫu tên cột và khoá json cấm lên cloud theo chữ luật 6 — ngày sinh, giới tính (lời 18/11), mã tài khoản Zalo (lời
 * 28/11). Hồ sơ Zalo (has_zalo, zalo_display_name, ảnh đại diện) không khớp: lời 28/11 cho lớp L3 nhận nó.
 * `ma_tai_khoan` là tên thật kho dùng cho mã tài khoản Zalo (080, lib/lien-lac-ho-so.mjs) — vòng 3 thiếu nó. Mỗi nhánh thêm ở đây phải
 * có hàng trong ma trận NG5-AC-4 của sync-cloud-danh-ba-nguoi.test.mjs, không thì ca «đủ nhánh» đỏ. */
export const NHANH_COT_CAM = Object.freeze([
  "birth", "dob", "gender", "ngay_sinh", "gioi_tinh", "zalo_uid", "zalo_id", "zalo_user_id", "zalo_account", "ma_tai_khoan",
]);
export const MAU_COT_CAM = `(${NHANH_COT_CAM.join("|")})`;
export const MAU_COT_CAM_RE = new RegExp(MAU_COT_CAM, "i");
