import { strict as assert } from "node:assert";
import { test } from "node:test";

import { isCalendarResponseUrl } from "../collectors/airbnb-listing.js";

/**
 * claudedp-2911-8: nấc 1 bắt lịch 0/100 vì nguồn đổi tên truy vấn lịch — trang gọi
 * /api/v3/StaysPdpAtomicAvailabilityCalendarV2Query/… còn bộ thu chỉ chờ URL chứa
 * «PdpAvailabilityCalendar». Đo mạng 29/11 13:10: hai tên cùng tồn tại (căn thứ hai gọi
 * /api/v3/PdpAvailabilityCalendarV2Query/…). Tên miền trong test là .test (RFC 2606).
 */
const GOC = "https://example.test";

test("isCalendarResponseUrl: nhận mọi truy vấn lịch của nguồn, kể cả tên mới", () => {
  assert.equal(isCalendarResponseUrl(`${GOC}/api/v3/PdpAvailabilityCalendarQuery/abc123`), true, "dạng tên cũ");
  assert.equal(isCalendarResponseUrl(`${GOC}/api/v3/PdpAvailabilityCalendarV2Query/4d472488`), true, "V2");
  assert.equal(
    isCalendarResponseUrl(`${GOC}/api/v3/StaysPdpAtomicAvailabilityCalendarV2Query/5243dc1d`),
    true,
    "Atomic — tên làm lượt thử mất lịch",
  );
});

test("isCalendarResponseUrl: không nhận truy vấn khác dù URL có chữ lịch", () => {
  assert.equal(isCalendarResponseUrl(`${GOC}/api/v3/StaysPdpSections/498f4918`), false, "dữ liệu trang");
  assert.equal(isCalendarResponseUrl(`${GOC}/api/v3/StaysPdpBookItQuery/88cfaaf8`), false, "nút đặt");
  assert.equal(isCalendarResponseUrl(`${GOC}/tracking/jitney/logging/messages?name=AvailabilityCalendar`), false, "theo dõi");
  assert.equal(isCalendarResponseUrl(`${GOC}/rooms/123?adults=1`), false, "trang căn");
});
