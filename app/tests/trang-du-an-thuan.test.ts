// trang-du-an-thuan.test.ts — hồ sơ _acceptance/trang-du-an-invest, ca thuần (không DB) cho ba hàm chữ của trang dự án: ngày lịch
// của bản chụp danh mục (E4 vòng chấm 1), gộp tên toà trùng kiểu viết, dấu phẩy thập phân trong quy mô. Đáp án viết tay.
// Chạy: cd app && env -u DATABASE_URL node --import tsx --test tests/trang-du-an-thuan.test.ts
import { test } from "node:test"
import assert from "node:assert/strict"

import { gopToaTrung, ngayLich, soThapPhanVn } from "../src/lib/projects-public"

test("DA13-thuan ngayLich giữ ngày lịch, từ chối chữ khác dạng", () => {
  assert.equal(ngayLich("2026-12-01"), "2026-12-01")
  assert.equal(ngayLich(" 2026-12-01 "), "2026-12-01")
  assert.equal(ngayLich("2026-12-01T00:00:00Z"), null)
  assert.equal(ngayLich(null), null)
  assert.equal(ngayLich(""), null)
})

test("DA13-thuan gopToaTrung: bản có dấu thắng, thứ tự giữ, khác chữ không gộp", () => {
  assert.deepEqual(gopToaTrung(["TOA A1", "Toà A1", "Toà B2", "TOA B2", "Toà C"]), ["Toà A1", "Toà B2", "Toà C"])
  assert.deepEqual(gopToaTrung(["Đông", "DONG"]), ["Đông"])
  assert.deepEqual(gopToaTrung(["A1", "A2"]), ["A1", "A2"])
  assert.deepEqual(gopToaTrung(["S1", "S1"]), ["S1"])
})

test("DA13-thuan soThapPhanVn đổi dấu chấm thập phân trước ha, m² — không đụng nghìn", () => {
  assert.equal(soThapPhanVn("423.6 ha"), "423,6 ha")
  assert.equal(soThapPhanVn("Diện tích 12.75ha, 1.200 căn"), "Diện tích 12,75ha, 1.200 căn")
  assert.equal(soThapPhanVn("5.000 m²"), "5.000 m²")
  assert.equal(soThapPhanVn(null), null)
})
