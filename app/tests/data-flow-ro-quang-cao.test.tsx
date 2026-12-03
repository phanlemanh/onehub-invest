// data-flow-ro-quang-cao.test.tsx — hồ sơ _acceptance/ro-quang-cao-ngoai-so-tin (GT8) AC-6, AC-7 (E7).
// Nạp khối facts do 600 THẬT sinh (tests/fixtures/data-flow-ro-quang-cao.json — itest pipeline/scripts/nhanh-ro-quang-cao.itest.mjs
// ghi và so; không viết tay) qua bộ đọc data-flow-queries, rồi dựng Sankey bằng flow-sankey-data. Không chạm DB.
import { test } from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import path from "node:path"

import { BRANCH_KEYS, normalizeFacts, type FlowFacts, type SourceFlow } from "../src/lib/data-flow-queries"
import { buildFlow } from "../src/components/ops/data-flow/flow-sankey-data"
import { dailySeries } from "../src/components/ops/data-flow/stage-trend-data"

const FIXTURE = path.join(import.meta.dirname, "fixtures/data-flow-ro-quang-cao.json")
const doc = (): FlowFacts => JSON.parse(readFileSync(FIXTURE, "utf8")) as FlowFacts
const ROLES = {} as Parameters<typeof buildFlow>[1]
const s03 = (f: FlowFacts) => (f.sources as SourceFlow[]).filter((s) => s.source === "S03")
const nut = (f: FlowFacts) => buildFlow(s03(f), ROLES).nodes.find((n) => n.id === "basketAd")

test("GT8-AC-6 bộ đọc giữ hai khoá basket, ad (gọi tên khoá)", () => {
  for (const k of ["basket", "ad"] as const) assert.ok((BRANCH_KEYS as readonly string[]).includes(k), `BRANCH_KEYS thiếu khoá «${k}»`)
  const f = normalizeFacts(doc())
  const s = s03(f)[0]
  assert.equal(typeof s.basket, "number", "sources[S03].basket")
  assert.equal(typeof s.ad, "number", "sources[S03].ad")
  const ngay = f.days.filter((d) => d.source === "S03" && d.received > 0)
  assert.ok(ngay.length > 0 && ngay.every((d) => typeof d.basket === "number" && typeof d.ad === "number"), "days[S03] mang basket, ad")
})

test("GT8-AC-7 Sankey có nút «Rổ hàng, quảng cáo» đúng số của khối, rẽ từ «Bài cần đọc»", () => {
  const f = normalizeFacts(doc())
  const s = s03(f)[0]
  const { nodes, links } = buildFlow(s03(f), ROLES)
  const i = nodes.findIndex((n) => n.id === "basketAd")
  assert.ok(i >= 0, "thiếu nút basketAd")
  assert.equal(nodes[i].name, "Rổ hàng, quảng cáo")
  assert.equal(nodes[i].amount, (s.basket ?? 0) + (s.ad ?? 0))
  const tu = nodes.findIndex((n) => n.id === "toRead")
  assert.ok(links.some((l) => l.source === tu && l.target === i), "nút phải rẽ từ «Bài cần đọc»")
})

test("GT8-AC-7 «Đọc được» = tin rao + Yêu cầu, không cộng rổ, quảng cáo", () => {
  const f = normalizeFacts(doc())
  const s = s03(f)[0]
  const { headers } = buildFlow(s03(f), ROLES)
  assert.equal(headers.readable.value.replace(/\D/g, ""), String(s.readable + (s.inquiry ?? 0)))
})

test("GT8-AC-7 số 0 vẫn có nút; khối chưa có khoá (trước GT8) → không nút", () => {
  const f0 = doc()
  for (const s of f0.sources as SourceFlow[]) { s.basket = 0; s.ad = 0 }
  assert.equal(nut(normalizeFacts(f0))?.amount, 0, "nút với số 0")
  const cu = doc()
  for (const s of cu.sources as (SourceFlow & Record<string, unknown>)[]) { delete s.basket; delete s.ad }
  assert.equal(nut(normalizeFacts(cu)), undefined, "khối trước GT8 không có nút")
})

test("GT8-AC-7 số theo ngày: dailySeries mang basketAd của ngày có bài", () => {
  const f = normalizeFacts(doc())
  const ngay = f.days.filter((d) => d.source === "S03" && d.received > 0)
  const ky = ngay.map((d) => Date.parse(`${d.day}T12:00:00+07:00`)).sort((a, b) => b - a)[0]
  const diem = dailySeries(f.days, ky, 30).filter((p) => p.basketAd !== null)
  const tong = ngay.reduce((a, d) => a + (d.basket ?? 0) + (d.ad ?? 0), 0)
  assert.equal(diem.reduce((a, p) => a + (p.basketAd ?? 0), 0), tong)
})
