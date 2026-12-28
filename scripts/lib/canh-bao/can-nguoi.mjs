// can-nguoi.mjs — HT111: loại cảnh báo nào chỉ người mới xử được, nên phải gọi tới điện thoại của người nhận.
// Bảng đóng; thêm loại là thêm một dòng ở đây. Người nhận KHÔNG nằm ở đây: kho cảnh báo tự khai (biến NGUOI_NHAN).

/** Khoá cảnh báo → các lý do heartbeat cần người. S03 mất phiên thì phải quét mã đăng nhập lại; lý do khác máy có thể tự hồi. */
const BANG_CAN_NGUOI = Object.freeze({ s03: Object.freeze(["session"]) });

export const laCanNguoi = (khoa, lyDo) => (Object.hasOwn(BANG_CAN_NGUOI, khoa) ? BANG_CAN_NGUOI[khoa] : []).includes(lyDo);

/** Thêm vào điều kiện s03 đang đỏ: dấu cần người, và giờ dòng DOWN đầu của chuỗi heartbeat đang đứt (không có thì thôi). */
export function ganCanNguoi(doMap, heartbeat) {
  const v = doMap.get("s03");
  if (!v) return;
  if (laCanNguoi("s03", v.reason)) v.canNguoi = true;
  if (heartbeat?.chuoiDownTu) v.tu = heartbeat.chuoiDownTu.toISOString();
}
