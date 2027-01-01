// HT107: phép chia lý do ô khác nhau giữa máy thu thử và cloud thử. Tên nguồn trong tệp này là tên giả.
// Chạy: node --test pipeline/scripts/check-cloud-sync-chia.test.mjs (không DB)
import assert from "node:assert/strict";
import { test } from "node:test";
import { dungTen, dungTuDau, taoDoGoi, xetO, xetOHaiVe } from "../lib/check-cloud-sync-chia.mjs";

const ten = dungTen(["Nguồn Giả", "giả.vn", "Abz"]);
const ca = [
  ["a", "a", false, "giong"],
  ["nhà nguồn giả đẹp", "nhà S90 đẹp", false, "che"],
  ["nhà nguồn giả đẹp", "nhà S90 xấu", false, "khac"],
  ["nhà nguồn giả đẹp", null, false, "che"],
  ["nhà đẹp", null, false, "khac"],
  ["nhà đẹp", "nhà S90", false, "khac"],
  ["nhà nguồn giả", "nhà nguồn giá", false, "khac"],
  [null, "x", false, "khac"],
  // đoạn bị thay phải mang tên nguồn, không chỉ «trong ô có tên nguồn»
  ["nhà nguồn giả ở phố Huế", "nhà S90 ở S90 Huế", false, "khac"],
  ["nguồn giả và nguồn giả", "S90 và S90", false, "che"],
  ["nguồn giả và nguồn giả", "S90 và nguồn giả", false, "khac"],
  // chữ S205 có sẵn trong tên toà không phải mã nguồn thay vào
  ["toà S205 nguồn giả", "toà S205 S90", false, "che"],
  ["xem nguồn giả", "xem S90", false, "che"],
  ["xem nguồn giả nhé", "xem S90", false, "khac"],
  // tên ngắn chỉ tính khi đứng riêng một từ
  ["nhà abz đẹp", "nhà S90 đẹp", false, "che"],
  ["nhà abzx đẹp", "nhà S90 đẹp", false, "khac"],
  ["nhà abzx đẹp", null, false, "khac"],
  ['{"a": 1.250, "b": "nguồn-giả"}', '{"a": 1.250, "b": "S90"}', true, "che"],
  ['{"b": "nguồn-giả", "a": 1.250}', '{"a": 1.250, "b": "S90"}', true, "che"],
  ['{"a": 1.250, "b": "nguồn-giả"}', '{"a": 1.25, "b": "S90"}', true, "khac"],
  ['{"u": ["https://gia.vn/1", "ok"]}', '{"u": ["ok"]}', true, "che"],
  ['{"u": ["https://x.vn/1", "ok"]}', '{"u": ["ok"]}', true, "khac"],
  ['{"nguồn giả": 1}', '{"S90": 1}', true, "che"],
  ['{"a": 1, "b": 2}', '{"a": 1}', true, "khac"],
  ['{"a": 1}', '{"a": 1, "b": 2}', true, "khac"],
];
for (const [m, c, j, mong] of ca) test(`${m} → ${c}: ${mong}`, () => assert.equal(xetO(m, c, ten, j), mong));

const tuDau = dungTuDau([{ ten: "Nguồn Giả", ca: false }, { ten: "Kho Hàng", ca: false }, { ten: "Trang Khác", ca: true }]);
test("từ đầu: chỉ tên nhiều từ, không cờ khớp nguyên cụm, từ 4 chữ trở lên", () => assert.deepEqual(tuDau, ["nguon"]));
for (const [m, c, mong] of [["Anh Nguồn", null, "che-tu-dau"], ["Nguồn giả", null, "che"], ["Anh Trang", null, "khac"], ["Anh Nguồn", "Anh Nguon", "khac"], ["Anh Kho", null, "khac"]])
  test(`hai vế: ${m} → ${c}: ${mong}`, () => assert.equal(xetOHaiVe(m, c, ten, tuDau), mong));

test("taoDoGoi: chữ cấm ở gói đầu, giữa, cuối đều thấy; gói sạch thì không", () => {
  const goi = ['INSERT INTO sync_stage.rows a "sg-ghep"', "INSERT INTO sync_stage.rows b", "SELECT 1 cam", "INSERT INTO sync_stage.rows c"];
  const sach = taoDoGoi({ phaiCo: '"sg-ghep"', cam: "cam" });
  for (const g of goi) sach.xem(g);
  assert.deepEqual(sach.ket(), { goi: 3, co: true, lot: false });
  for (const vt of [1, 2, 3]) {
    const d = taoDoGoi({ phaiCo: '"sg-ghep"', cam: "cam", cay: vt });
    for (const g of goi) d.xem(g);
    assert.deepEqual(d.ket(), { goi: 3, co: true, lot: true }, `cấy ở gói ${vt}`);
  }
});
