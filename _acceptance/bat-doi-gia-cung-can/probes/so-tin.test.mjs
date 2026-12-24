// GT17: luật so hai ảnh chụp tin S03 (so-tin.mjs), hàm thuần, không DB.
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { soSanh } from "./so-tin.mjs";

const tin = (i, x = {}) => [`bai_${i}`, { offer_id: `offer_${i}`, chu: true, loai: "sale", gia: "3000000000", gia_m2: "50000000", dt: "60", khu: "p1", tin_cay: "high",
  pn: 2, du_an: "d1", goc: null, truoc: null, luc: null, tren_man: true, ...x }];
const chup = (n, sua = {}, ls = []) => ({ tin: Array.from({ length: n }, (_, i) => tin(i, sua[i])), ls });
const dong = (x = {}) => ({ id: "1", offer_id: "offer_0", tin: "bai_0", bai: "bai_0", cu: "31", moi: "30", gio: "2026-12-01T00:00:00.000Z", ...x });

test("bằng nhau thì 0 lỗi", () => {
  assert.deepEqual(soSanh(chup(100), chup(100), { khong: ["gia", "gia_m2", "dt"], toiDa: { khu: 10 }, man: 2, lichSu: true }).loi, []);
});

test("một tin khác giá: lỗi ghim offer_id", () => {
  assert.deepEqual(soSanh(chup(100), chup(100, { 7: { gia: "1" } }), { khong: ["gia"] }).loi, ["ĐỎ: khác gia 1 tin: offer_7"]);
});

test("ngưỡng khu=10: 10 tin đạt, 11 tin đỏ", () => {
  const sua = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, { khu: "p2" }]));
  assert.deepEqual(soSanh(chup(100), chup(100, sua(10)), { toiDa: { khu: 10 } }).loi, []);
  const { loi } = soSanh(chup(100), chup(100, sua(11)), { toiDa: { khu: 10 } });
  assert.equal(loi.length, 1);
  assert.match(loi[0], /^ĐỎ: khác khu 11 tin \(tối đa 10\): offer_0/);
});

test("Căn giá tốt 2%: 100 → 98 đạt, 100 → 97 đỏ", () => {
  const bo = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, { tren_man: false }]));
  assert.deepEqual(soSanh(chup(100), chup(100, bo(2)), { man: 2 }).loi, []);
  assert.deepEqual(soSanh(chup(100), chup(100, bo(3)), { man: 2 }).loi, ["ĐỎ: Căn giá tốt 100 → 97 tin, lệch 3.00% (tối đa 2%)"]);
});

test("tập bài mất hay thêm là lỗi, ghim offer_id", () => {
  assert.deepEqual(soSanh(chup(3), chup(4), { khong: [] }).loi, ["ĐỎ: khác tập bài 1 tin (mất 0, thêm 1): offer_3"]);
});

test("lịch sử: cùng số dòng mà khác nội dung vẫn đỏ; dòng 059 so cả id", () => {
  const a = chup(2, {}, [dong()]), b = chup(2, {}, [dong({ moi: "29" })]);
  assert.deepEqual(soSanh(a, b, { lichSu: true }).loi, ["ĐỎ: khác tập dòng price_change 1 → 1 (mất 1, thêm 1): offer_0"]);
  // Dòng có khoá bài dựng lại thì id mới, vẫn là cùng một dòng; dòng của trigger 059 thì phải nguyên id.
  assert.deepEqual(soSanh(a, chup(2, {}, [dong({ id: "9" })]), { lichSu: true }).loi, []);
  const t = (id) => chup(2, {}, [dong({ id, bai: null })]);
  assert.equal(soSanh(t("1"), t("9"), { lichSu: true }).loi.length, 1);
});

test("dòng lịch sử lặp hai lần không bị coi là một", () => {
  assert.deepEqual(soSanh(chup(2, {}, [dong()]), chup(2, {}, [dong(), dong({ id: "2" })]), { lichSu: true }).loi,
    ["ĐỎ: khác tập dòng price_change 1 → 2 (mất 0, thêm 1): offer_0"]);
});

test("giá/m² chỉ được khác khi diện tích khác, và phải có tin như vậy", () => {
  const luat = { giaM2TheoDt: true };
  assert.deepEqual(soSanh(chup(5), chup(5, { 1: { gia_m2: "1", dt: "70" } }), luat).loi, []);
  assert.deepEqual(soSanh(chup(5), chup(5, { 1: { gia_m2: "1", dt: "70" }, 2: { gia_m2: "1" } }), luat).loi, ["ĐỎ: khác gia_m2 mà cùng diện tích 1 tin: offer_2"]);
  assert.deepEqual(soSanh(chup(5), chup(5), luat).loi, ["ĐỎ: không tin nào có thêm diện tích — phép so không có ô dương"]);
  // Quá trần thì được để trống dù cùng diện tích.
  assert.deepEqual(soSanh(chup(5, { 2: { gia_m2: "2799000000" } }), chup(5, { 1: { gia_m2: "1", dt: "70" }, 2: { gia_m2: null } }), luat).loi, []);
});

test("chỉ so tin có chữ khi được bảo", () => {
  const a = chup(3, { 2: { chu: false } }), b = { tin: a.tin.slice(0, 2), ls: [] };
  assert.equal(soSanh(a, b, { khong: [] }).loi.length, 1);
  assert.deepEqual(soSanh(a, b, { khong: [], chiChu: true }).loi, []);
});

test("ảnh chụp rỗng, trường lạ: không được xanh", () => {
  assert.deepEqual(soSanh(chup(0), chup(0), { khong: ["gia"] }).loi, ["ĐỎ: ảnh chụp trước không có tin nào — không có gì để so"]);
  assert.throws(() => soSanh(chup(1), chup(1), { khong: ["giá"] }), /trường lạ: giá/);
});
