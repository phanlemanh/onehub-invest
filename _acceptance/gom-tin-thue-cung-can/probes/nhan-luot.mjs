// nhan-luot.mjs <gt21|gt19> <tệp luot-e3.json của lượt E3 vừa chạy> — đường DUY NHẤT đổi dấu luật cạnh bảng đọc tay mà không đọc lại: lượt E3 chạy bằng đúng luật của cây
// này ra đúng tập nhóm của bảng. Khác một tin, hay luật đã đổi sau lượt, thì thoát 1 và không ghi gì. Không sửa luot-e3.json bằng tay.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dauLuat, dauTap } from "./dau-thue.mjs";

const HS = { gt21: "gom-tin-thue-cung-can", gt19: "gia-tot-khong-lap-can" };
/** @returns {string[]} lý do không nhận; rỗng là nhận được */
export function xetNhan(luot, daDoc, bang, luat) {
  const cot = bang.split("\n").filter((x) => x && !x.startsWith("#")).map((x) => x.split("\t")), [ten, ...dong] = cot, o = (x, k) => x[ten.indexOf(k)];
  const tap = [...new Map(dong.flatMap((x) => [o(x, "ma_tin_goc"), o(x, "ma_tin_so")].map((t) => [t, [o(x, "ma_nhom"), t]]))).values()], loi = [];
  if (luot.luat !== luat) loi.push("lượt E3 không chạy bằng luật đang có trong cây");
  if (luot.dau !== dauTap(tap) || luot.tin !== tap.length || luot.nhom !== new Set(tap.map((x) => x[0])).size) loi.push("tập nhóm của lượt khác bảng đọc tay, phải đọc lại");
  if (luot.dau !== daDoc.dau) loi.push("dấu tập nhóm khác dấu đang ghi");
  return loi;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [ten, tep] = process.argv.slice(2);
  if (!HS[ten] || !tep) { console.log("ĐỎ: dùng nhan-luot.mjs <gt21|gt19> <tệp lượt E3>"); process.exit(2); }
  const nha = new URL(`../../${HS[ten]}/`, import.meta.url), dich = new URL("luot-e3.json", nha), luot = JSON.parse(readFileSync(tep, "utf8"));
  const loi = xetNhan(luot, JSON.parse(readFileSync(dich, "utf8")), readFileSync(new URL("doc-tay.tsv", nha), "utf8"), dauLuat());
  for (const x of loi) console.log(`ĐỎ: ${x}`);
  if (loi.length) process.exit(1);
  writeFileSync(dich, `${JSON.stringify(luot)}\n`);
  console.log(`XANH: ${ten} nhận lượt ${luot.nhom} nhóm, ${luot.tin} tin, dấu luật ${luot.luat}`);
}
