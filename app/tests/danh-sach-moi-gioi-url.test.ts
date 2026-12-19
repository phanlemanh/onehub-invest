// danh-sach-moi-gioi-url.test.ts — ca thuần (không DB) của hồ sơ _acceptance/danh-sach-moi-gioi: đọc và dựng tham số URL của
// danh sách môi giới. Chạy riêng được ở mọi máy; bộ chính danh-sach-moi-gioi.test.tsx import tệp này nên lượt chấm chạy cả hai.
import { test } from "node:test"
import assert from "node:assert/strict"

import { LOC_TRONG, hrefLoc, locTheoKhu, parseLocMoiGioi } from "../src/lib/ops/people-loc-url"

const KHOA = `pty_${"0".repeat(25)}1`

test("DSM-AC-2 tham số lặp trên URL (?q=a&q=b) lấy giá trị đầu, không làm sập trang", () => {
  const l = parseLocMoiGioi({ q: [" a ", "b"], source: ["S03", "S05"], area: ["vn-hanoi-x", "vn-hanoi-y"], page: ["2", "9"] })
  assert.equal(l.q, "a", "DSM-AC-2 tham số lặp làm sai chữ tìm")
  assert.equal(l.source, "S03", "DSM-AC-2 tham số lặp làm sai nguồn")
  assert.equal(l.area, "vn-hanoi-x", "DSM-AC-2 tham số lặp làm sai khu")
  assert.equal(l.page, 2, "DSM-AC-2 tham số lặp làm sai trang")
})

test("DSM-URL giá trị lạ bỏ lọc ấy, giá trị đúng giữ", () => {
  assert.deepEqual(parseLocMoiGioi({}), LOC_TRONG, "DSM-URL không tham số phải là lọc trống")
  assert.deepEqual(
    parseLocMoiGioi({ contact: "xyz", brokers: "abc", area: "A B", project: "abc", activity: "yes", empty: "1", page: "0", person: "x", source: "S1" }),
    LOC_TRONG,
    "DSM-URL tham số lạ phải bỏ lọc",
  )
  const l = parseLocMoiGioi({
    contact: "inferred", brokers: "1", area: "vn-hanoi-x", project: "42", activity: "active", empty: "show", page: "3", person: KHOA,
    source: "S06", q: "  lan ",
  })
  assert.deepEqual(l, {
    source: "S06", q: "lan", page: 3, area: "vn-hanoi-x", project: "42", activity: true, contact: "inferred", brokers: true, empty: true,
    person: KHOA,
  })
  assert.equal(parseLocMoiGioi({ area: "unknown" }).area, "unknown")
  // Số trang phi thực tế (vượt số nguyên an toàn, hay quá trần trang) về trang 1 như đường cũ, không lỗi câu đọc.
  for (const p of ["99999999999999999999", "9007199254740993", "100001"]) {
    assert.equal(parseLocMoiGioi({ page: p }).page, 1, `DSM-AC-2 ?page=${p} phải về trang 1`)
  }
  assert.equal(parseLocMoiGioi({ page: "100000" }).page, 100000)
  // Khoá của Object.prototype không phải giá trị lọc liên hệ: bỏ lọc, không mang hàm hay đối tượng vào lọc.
  for (const k of ["constructor", "toString", "__proto__", "hasOwnProperty", "valueOf"]) {
    assert.equal(parseLocMoiGioi({ contact: k }).contact, null, `DSM-AC-2 ?contact=${k} phải bỏ lọc`)
    assert.equal(hrefLoc(parseLocMoiGioi({ contact: k })), "/ops/people", `DSM-AC-2 ?contact=${k} không được lên URL`)
  }
})

test("DSM-URL đổi lọc về trang 1; mở người giữ trang; lọc tắt không lên URL", () => {
  const l = parseLocMoiGioi({ area: "vn-hanoi-x", page: "3" })
  assert.equal(hrefLoc(LOC_TRONG), "/ops/people")
  assert.equal(hrefLoc(l, { contact: "verified" }), "/ops/people?area=vn-hanoi-x&contact=verified")
  assert.equal(hrefLoc(l, { person: KHOA }), `/ops/people?area=vn-hanoi-x&page=3&person=${KHOA}`)
  assert.equal(hrefLoc(l, { page: 2 }), "/ops/people?area=vn-hanoi-x&page=2")
  assert.equal(hrefLoc(l, { area: null }), "/ops/people")
  assert.equal(hrefLoc({ ...LOC_TRONG, brokers: true, empty: true, activity: true }), "/ops/people?activity=active&brokers=1&empty=show")
})

test("DSM-URL «Điểm theo khu» chỉ khi lọc khu có thật hay dự án, không khi chưa biết khu", () => {
  assert.equal(locTheoKhu({ area: "vn-hanoi-x", project: null }), true)
  assert.equal(locTheoKhu({ area: null, project: "7" }), true)
  assert.equal(locTheoKhu({ area: "unknown", project: null }), false)
  assert.equal(locTheoKhu({ area: "unknown", project: "7" }), false, "DSM-AC-5 chưa biết khu cùng dự án không xếp theo khu")
  assert.equal(locTheoKhu({ area: null, project: null }), false)
})
