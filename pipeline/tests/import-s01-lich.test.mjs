// import-s01-lich.test.mjs — claudedp-2911-8: bộ nạp đọc tháng lịch không phụ thuộc khoá của nguồn.
// Nấc 1 (29/11) bắt lịch 0/100 vì nguồn đổi tên truy vấn lịch; bộ nạp trước đây đọc cứng
// calendar.data.node.pdpAvailabilityCalendar.calendarMonths. Không cần DB — hàm thuần.
import test from "node:test";
import assert from "node:assert/strict";

import { calendarMonthsOf } from "../lib/s01-lich.mjs";

const thang = (n) => ({ month: n, year: 2026, days: [{ calendarDate: `2026-0${n}-01`, available: true, minNights: 1 }] });

test("calendarMonthsOf: đọc được tháng lịch ở khoá cũ (lượt 22/11)", () => {
  const lich = { data: { node: { __typename: "Query", pdpAvailabilityCalendar: { calendarMonths: [thang(1), thang(2)] } } } };
  assert.equal(calendarMonthsOf(lich).length, 2);
  assert.equal(calendarMonthsOf(lich)[0].days[0].calendarDate, "2026-01-01");
});

test("calendarMonthsOf: vẫn đọc được khi nguồn đặt lịch dưới khoá node khác (tên truy vấn mới)", () => {
  // Hình dạng phản hồi của tên truy vấn mới chưa thấy thật — chỉ biết có «calendarMonths» và 365 «calendarDate»
  // (đo mạng 29/11 13:10). Hàm tìm theo cấu trúc nên khoá tên gì cũng đọc được.
  const lich = { data: { node: { staysPdpAtomicAvailabilityCalendar: { calendarMonths: [thang(3), thang(4), thang(5)] } } } };
  assert.equal(calendarMonthsOf(lich).length, 3);
  assert.equal(calendarMonthsOf(lich)[2].days[0].calendarDate, "2026-05-01");
});

test("calendarMonthsOf: thiếu lịch, lịch rỗng, hay không có mảng ngày thì trả mảng rỗng", () => {
  assert.deepEqual(calendarMonthsOf(undefined), []);
  assert.deepEqual(calendarMonthsOf(null), []);
  assert.deepEqual(calendarMonthsOf({}), []);
  assert.deepEqual(calendarMonthsOf({ data: { node: { x: { calendarMonths: [] } } } }), []);
  assert.deepEqual(calendarMonthsOf({ data: { node: { x: { calendarMonths: "không phải mảng" } } } }), []);
  assert.deepEqual(calendarMonthsOf({ data: { node: { x: { calendarMonths: [{ month: 1 }] } } } }), [], "tháng không có mảng ngày");
});

test("calendarMonthsOf: lấy cụm có nhiều tháng nhất khi payload có nhiều chỗ chứa lịch", () => {
  const lich = { data: { node: { a: { calendarMonths: [thang(1)] }, b: { calendarMonths: [thang(1), thang(2), thang(3)] } } } };
  assert.equal(calendarMonthsOf(lich).length, 3);
});
