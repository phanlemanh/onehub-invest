// pha-ham-cu.mjs (VHZ3) — bản phá sửa chính MÃ PLUGIN trong BẢN DỰNG TẠM: hai bản của E4 (hàm cũ), hai bản của E3 (bộ ghi nhật ký).
import { readFileSync, writeFileSync } from "node:fs";
const [, , ban, kieu] = process.argv;
const tep = `${ban}/extensions/zalouser/src/zalo-js.ts`;
let s = readFileSync(tep, "utf8");
const hong = () => { throw new Error(`không dựng được bản phá «${kieu}»`); };
if (!s.includes("export async function queryZaloSession(")) hong();
const chenDauHam = (mau, dong) => {
  const m = mau.exec(s) ?? hong();
  s = s.slice(0, m.index + m[0].length) + dong + s.slice(m.index + m[0].length);
};
const HAM_CU = /export async function checkZaloAuthenticated\([\s\S]*?\): Promise<boolean> \{\n/;
const GHI = /function ghiDongPhien\([\s\S]*?\): void \{\n/;
if (kieu === "chua-ro-la-con") {
  chenDauHam(HAM_CU, `  if ((await queryZaloSession(profileInput)) !== "not-linked") return true;\n`);
} else if (kieu === "ham-cu-goi-ham-moi") {
  chenDauHam(HAM_CU, `  return (await queryZaloSession(profileInput)) === "linked";\n`);
} else if (kieu === "im-lang") {
  chenDauHam(GHI, "  return;\n");
} else if (kieu === "lo-cau-loi") {
  // Giữ câu lỗi gốc ở mọi chỗ bắt lỗi của hàm hỏi phiên rồi in nó sau mã loại: đúng cái sai một người sửa sau này dễ mắc.
  const dau = s.indexOf("export async function queryZaloSession(");
  const cuoi = s.indexOf("\n}\n", dau);
  const than = s.slice(dau, cuoi);
  const moi = than
    .replace("Promise<ZaloSessionQueryResult> {\n", (d) => `${d}  cauLoiGoc = "";\n`)
    .replace(/catch (?:\((\w+)\) )?\{\n/g, (_, ten = "loiPha") => `catch (${ten}) {\n cauLoiGoc = \` \${String((${ten} as Error)?.message)}\`;\n`);
  if (dau < 0 || cuoi < 0 || (moi.match(/cauLoiGoc = /g) ?? []).length < 4) hong();
  s = s.slice(0, dau) + moi + s.slice(cuoi);
  const so = s.split("loại ${loai}").length - 1;
  if (so < 2) hong();
  s = s.replaceAll("loại ${loai}", "loại ${loai}${cauLoiGoc}");
  const m = GHI.exec(s) ?? hong();
  s = `${s.slice(0, m.index)}let cauLoiGoc = "";\n${s.slice(m.index)}`;
} else {
  hong();
}
writeFileSync(tep, s);
