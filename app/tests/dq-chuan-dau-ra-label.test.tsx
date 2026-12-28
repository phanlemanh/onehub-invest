// dq-chuan-dau-ra-label.test.tsx — C2 (chuan-dau-ra-moi-dem): dòng `scorecard:chuan-dau-ra` trên bảng «Kiểm chất lượng» của /ops/quality đọc được.
// Dòng mẫu do chính bên ghi sinh ra: luật xét (scripts/chuan-dau-ra/xet.mjs) rồi khuôn dòng (dong-ngay.mjs), từ số đo cho trước. Không cần DB.
import { test } from "node:test"
import assert from "node:assert/strict"
import { JSDOM } from "jsdom"

import { dungDong as dungDongGoc } from "../../scripts/chuan-dau-ra/dong-ngay.mjs"
import * as xet from "../../scripts/chuan-dau-ra/xet.mjs"
import { dqCheckName, dqDetail, dqEntityLabel } from "../src/lib/dq-labels"

const KIEM = "scorecard:chuan-dau-ra"
type Cell = { verdict: string; measures: unknown[]; reasons: string[]; note: string }
type Nguon = { code: string; cells: Record<string, Cell>; volume: unknown }
const X = xet as unknown as {
  xetKhuon(x: { results: { verdict: string; reasons: string[] }[] }): Cell
  xetTuoi(hang: object[], ts?: { hanQuay?: number }): Cell
  xetDu(khoi: object, soDo: object[]): Cell
  xetNhip(code: string, khoi: object, kenh: object): Cell
}
const dungDong = dungDongGoc as unknown as (j: { now: string; sources: Nguon[] }, ma: string[]) => { entity: string; status: string; detail: unknown }[]

const NGAY = Array.from({ length: 7 }, (_, i) => ({ day: `2026-12-${20 + i}`, runs: 1, items: 5, snapshots: 1 }))
const tuoi = (code: string, city: string | null, ageHours: number | null, sloHours: number, them = {}) =>
  ({ code, city, last: null, ageHours, sloHours, status: ageHours === null ? "none" : ageHours > sloHours ? "stale" : "fresh", ...them })
const muc = (measure: string, min: number) => ({ completeness: [{ measure, kind: "floor", min, approved: "x" }] })
const nhip = (code: string, stops = 0, lastOkMin = 4) => code === "S03"
  ? X.xetNhip(code, { pacing: [{ channel: "watchdog", max_emergency_stops_7d: 0, approved: "x" }] }, { watchdog: { stops, lastOkMin, unknown: 0 } })
  : X.xetNhip(code, { pacing: (code === "S06" ? ["scan", "tail", "seller"] : ["scan"]).map((channel) => ({ channel, max_items_per_day: 9, approved: "x" })) }, { scan: { days: NGAY }, tail: { days: NGAY }, seller: { days: NGAY } })
const dat = (code: string): Record<string, Cell> => ({
  shape: X.xetKhuon({ results: [{ verdict: "dat", reasons: [] }] }), freshness: X.xetTuoi([tuoi(code, "hanoi", 5, 36)]),
  completeness: X.xetDu(muc("regions_36h", 2), [{ measure: "regions_36h", value: 2 }]), pacing: nhip(code) })
const mau = (code: string, doi: Record<string, Cell> = {}): Nguon => ({ code, cells: { ...dat(code), ...doi }, volume: { day: "2026-12-25", channels: [{ channel: "scan" }] } })

/** Bảy nguồn: [nguồn như lệnh chuẩn đầu ra trả, câu phải hiện]. */
const MAU: [Nguon, string][] = [
  [mau("S01"), "Đạt cả bốn chuẩn: đúng khuôn, tươi, đủ, nhịp và trần"],
  [mau("S02", { freshness: X.xetTuoi([tuoi("S02", "vn", 1300.5, 192, { newestAgeHours: 5, oldestAgeHours: 1300.5, cadenceHours: 24 })], { hanQuay: 192 }),
    completeness: X.xetDu(muc("markets_updated_8d", 36), [{ measure: "markets_updated_8d", value: 21 }]) }),
    "Ô «tươi» lệch: phần cũ nhất 1300,5 giờ, hạn 192 giờ · Ô «đủ» lệch: 21 thị trường cập nhật trong 8 ngày, mức từ 36"],
  [mau("S03", { pacing: nhip("S03", 0, 44.2) }), "Ô «nhịp và trần» không đo được: bộ canh im 45 phút, mức 30 phút"],
  [mau("S06", { freshness: X.xetTuoi([tuoi("S06", "hanoi", 40, 36), tuoi("S06", "hcmc", 52, 36)]) }), "Ô «tươi» lệch: lần thu mới nhất 52 giờ, hạn 36 giờ"],
  [mau("S08", { shape: X.xetKhuon({ results: Array.from({ length: 9 }, (_, i) => (i < 2 ? { verdict: "hong", reasons: ["payload.priceText: thiếu"] } : { verdict: "dat", reasons: [] })) }) }),
    "Ô «đúng khuôn» lệch: 2 trên 9 bản lệch khuôn, mức 0 (bản mới nhất mỗi loại và mọi bản trong 24 giờ)"],
  [mau("S09", { freshness: X.xetTuoi([tuoi("S09", null, null, 192)]) }), "Ô «tươi» không đo được: lần thu mới nhất chưa có số, hạn 192 giờ"],
  [mau("S10", { completeness: X.xetDu({}, [{ measure: "projects_per_run", value: 7 }]) }), "Ô «đủ» chưa khai chuẩn: số đo: 7 dự án có hàng ở lượt mới nhất; mức: chưa duyệt"],
]
const DONG = dungDong({ now: "2026-12-26T04:00:00.000Z", sources: MAU.map(([n]) => n) }, MAU.map(([n]) => n.code))
/** [mã, dòng, câu phải hiện, trạng thái]. */
const BAY = MAU.map(([n, cau], i) => [n.code, JSON.stringify(DONG[i].detail), cau, DONG[i].status] as const)
/** Dòng hỏng thì bên ghi không bao giờ sinh; sửa từ dòng thật. */
const dongLa = (o: string, verdict: string) => { const d = JSON.parse(BAY[0][1]); d.cells[o].verdict = verdict; return JSON.stringify(d) }
const LA = /[{}"]|[a-z]+_[a-z]|verdict|measure|cells|khong-do|chua-khai|\blech\b|\bdat\b|payload|SLO/

test("C2-AC-9 tên kiểm, nhãn nguồn, câu chi tiết", () => {
  assert.deepEqual(dqCheckName(KIEM), { text: "Chuẩn đầu ra của nguồn", known: true })
  for (const [ma, d, muon] of BAY) {
    assert.deepEqual(dqEntityLabel(ma, new Map()), { text: `Nguồn ${ma}`, known: true })
    assert.deepEqual(dqDetail(KIEM, d), { text: muon, known: true }, ma)
    assert.doesNotMatch(muon, LA)
  }
  for (const la of ["S1", "S100", "S0X", "s10"]) assert.equal(dqEntityLabel(la, new Map()).known, false, la)
})
test("C2-AC-9 không đo được không thành số 0", () => {
  const t = dqDetail(KIEM, BAY.find(([ma]) => ma === "S09")![1]).text
  assert.match(t, /không đo được/)
  assert.doesNotMatch(t, /\b0\b/)
})
test("C2-AC-9 JSON hỏng, thiếu ô, kết luận lạ → «chưa diễn giải»", () => {
  for (const d of ["{ vỡ", "{}", "x", JSON.stringify({ cells: { shape: MAU[0][0].cells.shape } }), dongLa("shape", "la")]) assert.equal(dqDetail(KIEM, String(d)).known, false, String(d))
})

const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3456/ops/quality" })
Object.assign(globalThis, { window: dom.window, self: dom.window, getComputedStyle: dom.window.getComputedStyle.bind(dom.window), document: dom.window.document, HTMLElement: dom.window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true })
Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true })
Object.assign(dom.window.Element.prototype, { getAnimations: () => [] })
for (const [k, v] of Object.entries({ matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), ResizeObserver: class { observe() {} unobserve() {} disconnect() {} } })) {
  Object.assign(globalThis, { [k]: v })
  Object.assign(dom.window, { [k]: v })
}
test("C2-AC-9 bảng Kiểm chất lượng vẽ đủ bảy nguồn, dòng hỏng không làm vỡ", async () => {
  const React = await import("react")
  Object.assign(globalThis, { React })
  const { createRoot } = await import("react-dom/client")
  const { DqChecksTable } = await import("../src/components/ops/quality/dq-checks-table")
  const root = createRoot(document.getElementById("root")!)
  const rows = [...BAY.map(([ma, d, , st]) => [ma, d, st] as const), ["S11", "{ vỡ", "fail"] as const].map(([entity, detail, status]) => ({
    check_name: KIEM, entity, detail, status, checked_at: "2026-12-26T04:00:00Z" }))
  await React.act(async () => { root.render(<DqChecksTable rows={rows} />) })
  const hang = [...document.querySelectorAll("#root tr")].map((x) => x.textContent ?? "")
  for (const [ma, , muon] of BAY) {
    const h = hang.find((x) => x.includes(`Nguồn ${ma}`))
    assert.ok(h?.includes("Chuẩn đầu ra của nguồn") && h.includes(muon), `${ma}: ${h}`)
    assert.doesNotMatch(h ?? "", LA, ma)
  }
  assert.ok(hang.find((x) => x.includes("Nguồn S11"))?.includes("chưa diễn giải"))
  await React.act(async () => { root.unmount() })
})
