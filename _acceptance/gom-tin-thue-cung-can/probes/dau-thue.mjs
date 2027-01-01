// dau-thue.mjs — GT21: dấu nối bảng đọc tay (E4) với lượt đo dữ liệu thật (E3); cùng công thức với GT19.
import { fileURLToPath } from "node:url";
export { dauLuat, dauTap } from "../../gia-tot-khong-lap-can/probes/dau.mjs";
export const TEP_E3 = fileURLToPath(new URL("../luot-e3.json", import.meta.url));
export const TEP_LUOT = ".acceptance-runs/gom-tin-thue-cung-can/luot-e3.json";
