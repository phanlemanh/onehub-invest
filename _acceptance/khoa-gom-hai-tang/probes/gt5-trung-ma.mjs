// gt5-trung-ma.mjs — HT89: hai phía của phép so «công tắc tắt thì như đường chuẩn» có phải cùng một mã không.
//   node gt5-trung-ma.mjs <transform đường chuẩn> <transform đang đo>
// Đi theo mọi import tương đối từ transform-zalo.mjs ở mỗi phía rồi so từng tệp. Trùng hết → phép so là một mã so với chính nó, 0 lệch là
// hiển nhiên: in «KHÔNG CÓ GIÁ TRỊ CHỨNG», thoát 3. Khác → in các tệp khác, thoát 0. Đọc hỏng → thoát 2. Không so tệp đọc lúc chạy (YAML, SQL).
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** @param {string} vao tệp vào @returns {Map<string,string>} đường tương đối thư mục của tệp vào → nội dung, mọi tệp tới được qua import tương đối */
export function baoDong(vao) {
  const goc = dirname(resolve(vao)); const ra = new Map(); const cho = [resolve(vao)];
  while (cho.length) {
    const t = cho.pop(); const ten = relative(goc, t);
    if (ra.has(ten)) continue;
    const chu = readFileSync(t, "utf8"); ra.set(ten, chu);
    for (const m of chu.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.{1,2}\/[^"']+)["']/g)) { const d = resolve(dirname(t), m[1]); if (existsSync(d)) cho.push(d); }
  }
  return ra;
}
/** @returns {{ khac: string[], tong: number }} tệp khác nội dung hay chỉ có ở một phía */
export function soMa(a, b) {
  const [x, y] = [baoDong(a), baoDong(b)]; const ten = [...new Set([...x.keys(), ...y.keys()])].sort();
  return { khac: ten.filter((t) => x.get(t) !== y.get(t)), tong: ten.length };
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { khac, tong } = soMa(process.argv[2], process.argv[3]);
    if (khac.length) console.log(`vế «công tắc tắt thì như đường chuẩn»: có giá trị chứng — ${khac.length}/${tong} tệp mã khác đường chuẩn: ${khac.join(", ")}`);
    else { console.log(`vế «công tắc tắt thì như đường chuẩn»: KHÔNG CÓ GIÁ TRỊ CHỨNG — ${tong} tệp mã trùng hết đường chuẩn, 0 lệch là hiển nhiên`); process.exitCode = 3; }
  } catch (e) { console.error(`ĐỎ: không so được mã hai phía: ${e.message}`); process.exitCode = 2; }
}
