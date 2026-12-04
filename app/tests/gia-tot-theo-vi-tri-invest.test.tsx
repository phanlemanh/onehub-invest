// gia-tot-theo-vi-tri-invest.test.tsx — hồ sơ gia-tot-theo-vi-tri-invest (CG14). Mỗi ca mang tiền tố «CG14-AC-<n> ».
// Phần T1 (tham số `project`) thuần, không chạm DB. Phần loader, trang dựng thật chạy trên lược đồ tạm của DB riêng lượt
// (db/db-thu.sh oneinvest_suite_cg14 --chay). Tên, số, dự án đều giả; không tên nguồn thật.
import assert from "node:assert/strict"
import { test } from "node:test"

import {
  applyOfferQuery,
  offerFilterKeys,
  paramsFromOfferQuery,
  queryFromOfferFilters,
  toggleDealQuery,
} from "../src/components/listing/offer-filter-query"
import { parseOfferFilters } from "../src/lib/offers-filters"
import { KIND } from "../src/lib/vocab.generated"

const parse = (qs: string) => parseOfferFilters(new URLSearchParams(qs))

// ── T1: đọc `project` (ma trận viết tay, Hỏi-5) ─────────────────────────────────────────────────────────────────────────

test("CG14-AC-2 đọc project: rỗng, một mã, nhiều mã, mã lạ, trùng", () => {
  const ca: [string, string[]][] = [
    ["kind=sale&deal=1", []],
    ["kind=sale&deal=1&project=", []],
    ["kind=sale&deal=1&project=12", ["12"]],
    ["kind=sale&deal=1&project=12,7,305", ["12", "7", "305"]],
    ["kind=sale&deal=1&project=%2012%20,%207", ["12", "7"]],
    ["kind=sale&deal=1&project=abc", []],
    ["kind=sale&deal=1&project=0", []],
    ["kind=sale&deal=1&project=-3", []],
    ["kind=sale&deal=1&project=1.5", []],
    ["kind=sale&deal=1&project=007", []],
    ["kind=sale&deal=1&project=1e3", []],
    ["kind=sale&deal=1&project=abc,0,-3,1.5,8", ["8"]],
    ["kind=sale&deal=1&project=9,4,9,4,9", ["9", "4"]],
    ["kind=sale&deal=1&project=4,,9", ["4", "9"]],
  ]
  for (const [qs, mong] of ca) assert.deepEqual(parse(qs).projects, mong, qs)
})

test("CG14-AC-4 chế độ thường vẫn đọc project (để bật lại giá tốt thì lọc áp lại)", () => {
  assert.deepEqual(parse("kind=sale&project=12,7").projects, ["12", "7"])
  assert.deepEqual(parse(`kind=${KIND.rent_lt}&project=3`).projects, ["3"])
  // Mọi trường khác của bộ lọc y hệt trang không có project.
  const { projects: _a, ...co } = parse("kind=sale&ward=w1&sort=price-asc&project=12")
  const { projects: _b, ...khong } = parse("kind=sale&ward=w1&sort=price-asc")
  assert.deepEqual(co, khong)
})

// ── T1: cây chip ↔ URL ───────────────────────────────────────────────────────────────────────────────────────────────────

test("CG14-AC-2 chip «Dự án» đi vòng URL → cây → URL như «Phường»", () => {
  const f = parse("kind=sale&deal=1&ward=w1,w2&project=12,7")
  const p = paramsFromOfferQuery(queryFromOfferFilters(f), f.kind)
  assert.equal(p.project, "12,7")
  assert.equal(p.ward, "w1,w2")
})

test("CG14-AC-4 chế độ thường không có chip «Dự án»", () => {
  const f = parse("kind=sale&project=12,7")
  const p = paramsFromOfferQuery(queryFromOfferFilters(f), f.kind)
  assert.equal(p.project, undefined)
  assert.deepEqual(offerFilterKeys(false).includes("project"), false)
  assert.deepEqual(offerFilterKeys(true).includes("project"), true)
})

test("CG14-AC-2 đổi dự án thì về trang 1; không đổi gì thì không đẩy URL", () => {
  const q = new URLSearchParams("kind=sale&deal=1&project=12&page=3&sort=price-asc")
  const f = parseOfferFilters(q)
  assert.equal(applyOfferQuery(q, queryFromOfferFilters(f), f.kind, true), null)
  const doi = queryFromOfferFilters({ ...f, projects: ["12", "7"] })
  const r = applyOfferQuery(q, doi, f.kind, true)
  assert.ok(r)
  assert.equal(r.get("project"), "12,7")
  assert.equal(r.has("page"), false)
  assert.equal(r.get("sort"), "price-asc")
  assert.equal(r.get("deal"), "1")
  const bo = applyOfferQuery(q, queryFromOfferFilters({ ...f, projects: [] }), f.kind, true)
  assert.ok(bo)
  assert.equal(bo.has("project"), false)
  assert.equal(bo.has("page"), false)
})

test("CG14-AC-4 đổi chip khác ở chế độ thường giữ project trên URL", () => {
  const q = new URLSearchParams("kind=sale&project=12&page=2")
  const f = parseOfferFilters(q)
  const r = applyOfferQuery(q, queryFromOfferFilters({ ...f, wards: ["w1"] }), f.kind, false)
  assert.ok(r)
  assert.equal(r.get("ward"), "w1")
  assert.equal(r.get("project"), "12")
  assert.equal(r.has("page"), false)
})

test("CG14-AC-4 tắt rồi bật lại «Chỉ căn giá tốt» giữ project", () => {
  const goc = new URLSearchParams("kind=sale&deal=1&hide_suspect=1&project=12,7&sort=best-deal&page=2")
  const tat = toggleDealQuery(goc, "deal", false)
  assert.equal(tat.get("project"), "12,7")
  assert.equal(tat.has("deal"), false)
  assert.equal(tat.has("hide_suspect"), false)
  assert.equal(tat.has("sort"), false)
  assert.deepEqual(parseOfferFilters(tat).projects, ["12", "7"])
  const bat = toggleDealQuery(tat, "deal", true)
  const f = parseOfferFilters(bat)
  assert.equal(f.deal, true)
  assert.deepEqual(f.projects, ["12", "7"])
})
