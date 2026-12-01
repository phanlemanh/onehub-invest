// s09-can-cao-tang-mau.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba, bàn đo E10 (mẫu năm khuôn): số căn phía S16 của một cặp S09 → căn có S16.
// Chỉ bàn đo `scripts/danh-ba-s09-can-that.mjs` dùng; bước căn (`s09-can-cao-tang.mjs`) không import tệp này.
// Lượt dò M5 01/12: ba_doan 21/40 sai khớp vì mã S16 viết liền <toà><tầng><trục> (khuôn AA99999) không có dấu tách — cắt theo dấu
// lấy cả cụm thành «số». Mã khớp đúng một khuôn của bộ tách mã S16/S08 (`tachMa`, mỗi khuôn một luật có tên) → trục của khuôn ấy;
// không khớp khuôn nào (hay khớp hai) → đoạn sau dấu tách cuối như trước.
import { tachMa } from "./ma-can-s08.mjs";

const b0 = (s) => String(s ?? "").trim().toUpperCase().replace(/^0+(?=[0-9A-Z])/, "");

/** @param {string|null|undefined} ma16 bí danh S16 `<dự án>/<mã căn>` hay mã căn trần */
export function soS16(ma16) {
  const s = String(ma16 ?? "");
  const ma = s.slice(s.indexOf("/") + 1).trim();
  const t = tachMa(ma);
  return b0("truc" in t ? t.truc : ma.split(/[-._\s]/).at(-1));
}
