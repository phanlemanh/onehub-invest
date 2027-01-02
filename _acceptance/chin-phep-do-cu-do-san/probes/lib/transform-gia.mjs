// transform-gia.mjs — bản giả của pipeline/transform-chotot.mjs cho hai phép chọn-nạp. Từ efa86e070 (05/12) script thu gọi bước chuyển đổi sau
// khi nạp; bước thật dừng trên DB chưa cắt chuyển và không phải thứ hai phép này đo. Bản giả ghi lại lời gọi để phép kiểm: vòng nào có nạp
// thì bước chuyển đổi được gọi đúng một lần, sau bước nạp. Cùng mẫu với vietTransformGia của pipeline/scripts/thu-duoi-chon-nap-e2e.test.mjs.
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const TEP_TRANSFORM = "transform-chotot.mjs";
export function vietTransformGia(thuMucPipeline, vet) {
  writeFileSync(join(thuMucPipeline, TEP_TRANSFORM), `import { appendFileSync } from "node:fs";
appendFileSync(${JSON.stringify(vet)}, JSON.stringify(process.argv.slice(2)) + "\\n");
console.log("[transform-gia] " + process.argv.slice(2).join(" "));
`);
  return vet;
}
/** Trước mỗi vòng: xoá vết. */
export const xoaVet = (vet) => rmSync(vet, { force: true });
/** null khi đúng; chuỗi lý do khi sai. Vòng không nạp thì không xét. */
export function loiTransform(vet, stdout, soNap) {
  if (!soNap) return null;
  let goi = [];
  try { goi = readFileSync(vet, "utf8").split("\n").filter(Boolean); } catch { /* chưa lần nào được gọi */ }
  if (goi.length !== 1 || goi[0] !== '["--phan-moi"]') return `gọi ${goi.length} lần (${goi.join(" ") || "—"})`;
  if (stdout.indexOf("[transform-gia]") < stdout.lastIndexOf("nạp snapshot đuôi ")) return "gọi trước bước nạp";
  return null;
}
