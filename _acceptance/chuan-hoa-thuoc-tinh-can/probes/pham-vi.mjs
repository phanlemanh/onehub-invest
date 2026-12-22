// pham-vi.mjs — nửa «danh sách đẩy» của E8 (AC-7). ĐỌC CHỮ của pipeline/sync-cloud.mjs, KHÔNG import: tệp ấy chạy lượt đồng bộ thật khi tưởng
// mình là tệp chính (sự cố 22/12: import kèm đường dẫn ở argv[1] đã khởi một lượt sync). Đối số: đường dẫn tệp cần xét.
import { readFileSync } from "node:fs";
const src = readFileSync(process.argv[2], "utf8");
const hang = (ten, mo, dong) => {
  const i = src.indexOf(`export const ${ten} = ${mo}`);
  const j = src.indexOf(dong, i);
  if (i < 0 || j < 0) { console.error(`không đọc được hằng ${ten}`); process.exit(2); }
  return src.slice(i, j).replace(/\/\/.*$/gm, "");
};
const chu = (s) => [...s.matchAll(/"([a-z0-9_]+)"/g)].map((m) => m[1]);
const fill = hang("FILL", "[", "\n];");
const rai = [...fill.matchAll(/\.\.\.(\w+)/g)].map((m) => m[1]);
if (rai.some((r) => r !== "BANG_NGUOI")) { console.error(`FILL rải hằng lạ: ${rai}`); process.exit(2); }
const ten = [...chu(fill), ...(rai.length ? chu(hang("BANG_NGUOI", "Object.freeze([", "])")) : [])];
if (ten.length < 30 || !ten.includes("sale_offers")) { console.error(`FILL đổi khuôn, chỉ đọc được ${ten.length} bảng`); process.exit(2); }
const co = ["field_assertions", "v_unit_thuoc_tinh", "stg_s10_stock", "stg_s08_inventory", "stg_s16_can_chi_tiet"].filter((t) => ten.includes(t));
if (co.length) { console.error(`ĐỎ bảng trong danh sách đẩy: ${co.join(", ")}`); process.exit(1); }
console.log(`danh sách đẩy ${ten.length} bảng, không có bảng thuộc tính căn`);
