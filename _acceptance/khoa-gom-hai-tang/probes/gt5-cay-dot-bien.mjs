// gt5-cay-dot-bien.mjs — HT89: hai bản làm hỏng của cong-tac.sh (A, B), tách khỏi heredoc để thử được mà không cần DB.
//   node gt5-cay-dot-bien.mjs A <gom-tin.mjs>        A: công tắc GT5 đọc dòng ops_audit CŨ nhất
//   node gt5-cay-dot-bien.mjs B <transform-zalo.mjs> B: bộ tìm mã mới chạy cả khi công tắc tắt
// Mỗi neo phải khớp ĐÚNG MỘT chỗ; khác một → thoát 2, in neo và số lần khớp, không ghi tệp. Không neo vào dòng import nào: import của
// ES module có hiệu lực ở mọi vị trí cấp mô-đun nên dòng import thêm được nối vào cuối tệp (GT6 đổi dòng import congTacGom làm neo cũ gãy).
import { readFileSync, realpathSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const DOT_BIEN = {
  A: {
    // Kèm tên hằng CONG_TAC_GOM: từ GT6 tệp có hai câu ORDER BY id DESC, chỉ câu của GT5 được sửa.
    thay: [["WHERE action = '${CONG_TAC_GOM}' ORDER BY id DESC LIMIT 1", "WHERE action = '${CONG_TAC_GOM}' ORDER BY id ASC LIMIT 1"]],
    noi: "",
  },
  B: {
    thay: [[": repostKey(pr, chuKhoaGom ? ", ': repostKey({ ...pr, ma: [...new Set([...(pr.ma ?? []), ...maMoiHt89(gatSo(pr.post.text ?? ""))])] }, chuKhoaGom ? ']],
    noi: '\nimport { maMoi as maMoiHt89 } from "./lib/gom-tin-ma.mjs";\n',
  },
};

/** @param {"A"|"B"} ten @param {string} ma @returns {string} mã đã làm hỏng; ném lỗi nêu neo khi neo không khớp đúng một chỗ */
export function cayDotBien(ten, ma) {
  const d = DOT_BIEN[ten];
  if (!d) throw new Error(`không có đột biến «${ten}»`);
  let ra = ma;
  for (const [neo, moi] of d.thay) {
    const n = ma.split(neo).length - 1;
    if (n !== 1) throw new Error(`đột biến ${ten}: neo «${neo}» khớp ${n} chỗ, cần đúng 1 — thước lệch mã`);
    ra = ra.replace(neo, () => moi);
  }
  return ra + d.noi;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [ten, tep] = process.argv.slice(2);
  try {
    writeFileSync(tep, cayDotBien(ten, readFileSync(tep, "utf8")));
    console.log(`đã cấy đột biến ${ten} vào ${tep.split("/").slice(-2).join("/")}`);
  } catch (e) { console.error(`ĐỎ: ${e.message}`); process.exit(2); }
}
