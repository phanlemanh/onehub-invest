// tin-ngung-rao-chu.test.ts — GT22 tin-s03-ngung-rao AC-7, phần thuần: chữ lý do trên màn và hai mục của CONTEXT.md. Không chạm DB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { CHU_LY_DO, CHU_LY_DO_LA, chuLyDo } from "../src/lib/deals-chi-tiet";

const CAU = "Ngừng rao — quá 21 ngày không thấy đăng lại";
const CONTEXT = readFileSync(join(import.meta.dirname, "../../CONTEXT.md"), "utf8");
const muc = (ten: string): string => {
  const m = CONTEXT.match(new RegExp(`^\\*\\*${ten}\\*\\*: [^\\n]*(?:\\n(?!\\*\\*)[^\\n]+)*`, "m"));
  assert.ok(m, `CONTEXT.md thiếu mục «${ten}»`);
  return m[0];
};

test("GT22-AC-7 lý do «ngung-rao» có đúng câu trên màn, không rơi về câu chung", () => {
  assert.equal(chuLyDo("ngung-rao"), CAU);
  // Chiều đỏ: bỏ dòng ấy khỏi bảng chữ thì hàm rơi về câu chung, và phép so trên thấy được.
  const cat = CHU_LY_DO["ngung-rao"];
  delete CHU_LY_DO["ngung-rao"];
  try { assert.equal(chuLyDo("ngung-rao"), CHU_LY_DO_LA); } finally { CHU_LY_DO["ngung-rao"] = cat; }
});

function kiemContext(chao: string, ngung: string) {
  for (const [ten, m] of [["Trạng thái chào", chao], ["Ngừng rao", ngung]]) {
    assert.match(m, /tin S03 không thấy (đăng )?lại quá 21 ngày/i, `«${ten}» chưa nói luật áp cho tin S03`);
    assert.match(m, /ngày kênh (S03 )?đứt/, `«${ten}» chưa nói trừ ngày kênh đứt`);
    assert.doesNotMatch(m, /21 ngày cho S03, S05, S06/, `«${ten}» còn câu cũ cho cả ba nguồn`);
  }
  assert.match(ngung, /Chỉ S03/, "«Ngừng rao» chưa nói chỉ S03");
}
test("GT22-AC-7 CONTEXT.md: hai mục nói chỉ S03, trừ ngày kênh đứt, không còn câu cho cả ba nguồn", () => {
  const [chao, ngung] = [muc("Trạng thái chào"), muc("Ngừng rao")];
  kiemContext(chao, ngung);
  assert.throws(() => kiemContext(chao, `${ngung} N = 21 ngày cho S03, S05, S06.`), /còn câu cũ/);
  assert.throws(() => kiemContext(chao.replace(/ngày kênh S03 đứt/g, "ngày nghỉ"), ngung), /trừ ngày kênh đứt/);
});
