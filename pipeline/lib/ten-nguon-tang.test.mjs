// Ca của ten-nguon-tang.mjs: tên giả, không chạm DB.
import assert from "node:assert/strict";
import { test } from "node:test";

import { tenNguonTang } from "./ten-nguon-tang.mjs";

const A = "zz-nguon-gia-mot", B = "zz-nguon-gia-hai";
const E = [{ code: "S98", realName: A, wholeOnly: true }, { code: "S98", realName: B, wholeOnly: true }];

test("chép lại: dòng viết lại giữ đúng số lần tên → 0", () => {
  assert.deepEqual(tenNguonTang({ "sinh.html": { truoc: `tiến độ 4 ${A} ${A}`, sau: `tiến độ 5 ${A} ${A}` } }, E), []);
});
test("thêm một lần → đỏ, nêu tệp và mã, không nêu tên", () => {
  const kq = tenNguonTang({ "sinh.html": { truoc: `${A} ${A}`, sau: `${A} ${A} ${A}` } }, E);
  assert.deepEqual(kq, [{ path: "sinh.html", code: "S98", them: 1 }]);
  assert.ok(!JSON.stringify(kq).includes("zz-nguon"));
});
test("đổi tên này lấy tên khác cùng mã → đỏ", () => {
  assert.equal(tenNguonTang({ f: { truoc: A, sau: B } }, E).length, 1);
});
test("bớt ở tệp này không bù cho thêm ở tệp kia", () => {
  assert.deepEqual(tenNguonTang({ f: { truoc: A, sau: "" }, g: { truoc: "", sau: A } }, E).map((x) => x.path), ["g"]);
});
test("tệp mới (trước rỗng) có tên → đỏ; chữ hoa vẫn bị bắt", () => {
  assert.equal(tenNguonTang({ moi: { truoc: "", sau: `từ ${A.toUpperCase()}` } }, E).length, 1);
});
test("chữ gõ tổ hợp trước và sau khác dạng nhưng cùng tên → 0", () => {
  const V = [{ code: "S97", realName: "nguồn giả lập", wholeOnly: true }];
  assert.deepEqual(tenNguonTang({ f: { truoc: "nguồn giả lập".normalize("NFD"), sau: "nguồn giả lập".normalize("NFC") } }, V), []);
});
test("thiếu chữ trước hay sau thì ném", () => {
  assert.throws(() => tenNguonTang({ f: { sau: "x" } }, E), /thiếu chữ/);
});
