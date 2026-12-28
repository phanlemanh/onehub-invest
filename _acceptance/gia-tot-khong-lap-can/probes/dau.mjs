// dau.mjs — GT19: hai dấu nối bảng đọc tay (E4) với lượt đo dữ liệu thật (E3). Một công thức cho cả bên ghi lẫn bên kiểm.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const bam = (s) => createHash("sha256").update(s).digest("hex").slice(0, 16);
/** Dấu của một tập: mọi cặp [mã nhóm, mã tin], không kể thứ tự. @param {Array<[string, string]>} cap */
export const dauTap = (cap) => bam([...new Set(cap.map((x) => x.join(" ")))].sort().join("\n"));
/** Dấu của luật gom đang có trong cây: hai tệp luật, bỏ dòng ghi chú. Sửa luật thì bảng đọc tay của luật cũ không còn giá trị. */
export const dauLuat = () => bam(["nhom-cung-can.mjs", "doc-tin-cung-can.mjs"].map((t) => readFileSync(new URL(`../../../pipeline/lib/${t}`, import.meta.url), "utf8")
  .split("\n").map((d) => d.trim()).filter((d) => d && !/^(\/\/|\/\*|\*)/.test(d)).join("\n")).join("\n"));
/** Số của lượt E3 mà bảng đọc tay đọc theo (có trong kho); mỗi lượt E3 ghi số của mình ở thư mục tạm. */
export const TEP_E3 = fileURLToPath(new URL("../luot-e3.json", import.meta.url));
export const TEP_LUOT = ".acceptance-runs/gia-tot-khong-lap-can/luot-e3.json";
