// dau-thue.mjs — GT21: dấu nối bảng đọc tay (E4) với lượt đo dữ liệu thật (E3); cùng công thức với GT19.
import { fileURLToPath } from "node:url";
import { dauLuat, dauTap } from "../../gia-tot-khong-lap-can/probes/dau.mjs";
export { dauLuat, dauTap };
export const TEP_E3 = fileURLToPath(new URL("../luot-e3.json", import.meta.url));
export const TEP_LUOT = ".acceptance-runs/gom-tin-thue-cung-can/luot-e3.json";
/**
 * Lượt E3 vừa đo so với lượt mà bảng đọc tay đọc theo. Cùng bản DB thì tập nhóm phải đúng tập đã đọc; DB khác bản thì không so tập được, chỉ nói ra.
 * @param {{ dau: string, luat: string, nhom: number, tin: number, db?: string }} moi lượt vừa đo @param {typeof moi} daDoc luot-e3.json @returns {{ loi: string[], noi: string }}
 */
export function soLuot(moi, daDoc) {
  const loi = [], khacDb = daDoc.db != null && moi.db != null && moi.db !== daDoc.db, khacTap = moi.dau !== daDoc.dau || moi.nhom !== daDoc.nhom || moi.tin !== daDoc.tin;
  if (khacTap && !khacDb) loi.push(`tập nhóm khác tập đã đọc tay trên cùng bản DB: ${moi.nhom} nhóm ${moi.tin} tin, bảng đọc ${daDoc.nhom} nhóm ${daDoc.tin} tin`);
  if (moi.luat !== daDoc.luat) loi.push("dấu luật của lượt này khác dấu luật ghi cạnh bảng đọc tay: nhận bằng nhan-luot.mjs, hoặc đọc lại");
  return { loi, noi: khacDb ? "bản DB khác bản đã đọc tay, không so tập nhóm" : khacTap ? "khác tập đã đọc tay" : "đúng tập đã đọc tay" };
}
