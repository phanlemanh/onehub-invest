// doi-chieu-dung-luot.test.mjs — ZC43: phần chạy bóng (BT7) đọc dòng dừng lượt của bộ thu S06, cả nhật ký cũ (không có số tin) lẫn mới (có số tin đã nhận).
// Hàm thuần, không DB, không mạng; nhật ký kiểu cũ dựng bằng tệp mẫu của BT7. Chạy lẻ: node --test pipeline/scripts/doi-chieu-dung-luot.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

import { CHUOI } from "../hang-viec/chuoi.mjs";
import { tachDoan } from "../hang-viec/doi-chieu.mjs";
import { chuLuot } from "./hang-viec-bong-mau.mjs";

const DUOI = " — DỪNG CẢ LƯỢT\n";
/** Nhật ký một lượt bị chặn ở `trang`, sau các mục đã xong `muc` (số tin từng mục); `so`: số tin bộ thu mới in, vắng = nhật ký cũ. */
const chan = (trang, muc, so) => {
  const cu = chuLuot({ snap: [], chan: ["hanoi", trang, muc] });
  assert.ok(cu.includes(DUOI), "tệp mẫu còn dòng dừng lượt");
  return tachDoan(Buffer.from(so === undefined ? cu : cu.replace(DUOI, ` · đã nhận ${so} tin${DUOI}`)), CHUOI)[0].chan;
};

test("dòng dừng lượt của nhật ký cũ, không có số tin: đọc như trước", () => {
  assert.deepEqual(chan(1, []), { vung: "hanoi", xong: 0, coTin: false });
  assert.deepEqual(chan(3, []), { vung: "hanoi", xong: 0, coTin: true });
  assert.deepEqual(chan(1, [20, 0]), { vung: "hanoi", xong: 2, coTin: true });
  assert.deepEqual(chan(1, [0, 0]), { vung: "hanoi", xong: 2, coTin: false });
});

test("dòng dừng lượt có số tin đã nhận: có bản thu dở, kể cả khi bị chặn ở trang 1 của mục đầu", () => {
  assert.deepEqual(chan(1, [], 25), { vung: "hanoi", xong: 0, coTin: true });
  assert.deepEqual(chan(1, [0], 1), { vung: "hanoi", xong: 1, coTin: true });
  assert.deepEqual(chan(3, [20], 120), { vung: "hanoi", xong: 1, coTin: true });
});
