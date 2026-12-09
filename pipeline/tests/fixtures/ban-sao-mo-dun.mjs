// ban-sao-mo-dun.mjs — GT9 bai-anh-thanh-tin-s03: nạp bản sao của một mô-đun mang một đột biến, cho cặp hai chiều của thước
// (vật lành xanh, bản phá đỏ). Bản sao chép cạnh tệp gốc để import tương đối vẫn trỏ đúng, nạp xong thì xoá; cùng khuôn với
// banSao của scripts/sdt-trong-duong.itest.mjs.
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

let dem = 0;

/**
 * @param {URL|string} urlGoc URL file: của mô-đun gốc
 * @param {string} cu chuỗi gốc, phải khớp đúng một lần
 * @param {string} moi chuỗi thay
 * @returns {Promise<Record<string, any>>} mô-đun bản sao
 */
export async function banSaoMoDun(urlGoc, cu, moi) {
  const tep = fileURLToPath(urlGoc);
  const goc = readFileSync(tep, "utf8");
  const n = goc.split(cu).length - 1;
  if (n !== 1) throw new Error(`đột biến không khớp mã nguồn: «${cu}» khớp ${n} lần trong ${tep}`);
  const sao = tep.replace(/\.mjs$/, `.dotbien-${process.pid}-${++dem}.mjs`);
  writeFileSync(sao, goc.replace(cu, () => moi));
  try {
    return await import(pathToFileURL(sao).href);
  } finally {
    unlinkSync(sao);
  }
}
