// dq-chuan-dau-ra-label.test.tsx — C2 (chuan-dau-ra-moi-dem): dòng `scorecard:chuan-dau-ra` trên bảng «Kiểm chất lượng» của /ops/quality đọc được.
// Đầu vào viết đúng khuôn bên ghi (scripts/chuan-dau-ra/dong-ngay.mjs). Không cần DB.
import { test } from "node:test"
import assert from "node:assert/strict"
import { JSDOM } from "jsdom"

import { dqCheckName, dqDetail, dqEntityLabel } from "../src/lib/dq-labels"

const KIEM = "scorecard:chuan-dau-ra"
type Do = { measure: string; key?: string | null; value: number | null; limit: number | null; verdict: string }
const o = (verdict: string, measures: Do[] = [], reasons: string[] = []) => ({ verdict, measures, reasons, note: "" })
const DAT = { shape: o("dat"), freshness: o("dat"), completeness: o("dat"), pacing: o("dat") }
const dong = (doi: Partial<Record<keyof typeof DAT, ReturnType<typeof o>>> = {}) =>
  JSON.stringify({ version: 1, day: "2026-12-26", measured_at: "2026-12-26T04:00:00.000Z", cells: { ...DAT, ...doi }, volume: { day: "2026-12-25", channels: [] } })
const cau = (doi?: Parameters<typeof dong>[0]) => dqDetail(KIEM, dong(doi))

/** Dòng mẫu của bảy nguồn: [mã, dòng, câu phải hiện]. */
const BAY: [string, string, string][] = [
  ["S01", dong(), "Đạt cả bốn chuẩn: đúng khuôn, tươi, đủ, nhịp và trần"],
  ["S02", dong({ freshness: o("lech", [{ measure: "newest_age_hours", key: "vn", value: 5, limit: 36, verdict: "dat" }, { measure: "oldest_age_hours", key: "vn", value: 1300.5, limit: 192, verdict: "lech" }], ["S02/vn: quá hạn — 1300.5 giờ (SLO 192 giờ)"]),
    completeness: o("lech", [], ["21 thị trường cập nhật trong 8 ngày (markets_updated_8d), mức từ 36"]) }),
    "Ô «tươi» lệch: phần cũ nhất 1300,5 giờ, hạn 192 giờ · Ô «đủ» lệch: 21 thị trường cập nhật trong 8 ngày, mức từ 36"],
  ["S03", dong({ pacing: o("khong-do-duoc", [], ["bộ canh: im 45 phút, mức 30 phút"]) }), "Ô «nhịp và trần» không đo được: bộ canh: im 45 phút, mức 30 phút"],
  ["S06", dong({ freshness: o("lech", [{ measure: "newest_age_hours", key: "hanoi", value: 40, limit: 36, verdict: "lech" }, { measure: "newest_age_hours", key: "hcmc", value: 52, limit: 36, verdict: "lech" }], ["x", "y"]) }),
    "Ô «tươi» lệch: lần thu mới nhất 52 giờ, hạn 36 giờ"],
  ["S08", dong({ shape: o("lech", [], ["2 trên 9 bản lệch khuôn, mức 0 (bản mới nhất mỗi loại và mọi bản trong 24 giờ)", "payload.priceText: thiếu — 2 bản"]) }),
    "Ô «đúng khuôn» lệch: 2 trên 9 bản lệch khuôn, mức 0 (bản mới nhất mỗi loại và mọi bản trong 24 giờ)"],
  ["S09", dong({ freshness: o("khong-do-duoc", [{ measure: "newest_age_hours", key: null, value: null, limit: 192, verdict: "khong-do-duoc" }], ["x"]) }), "Ô «tươi» không đo được: lần thu mới nhất chưa có số, hạn 192 giờ"],
  ["S10", dong({ completeness: o("chua-khai", [], ["số đo: 7 dự án có hàng ở lượt mới nhất (projects_per_run); mức: chưa duyệt"]) }),
    "Ô «đủ» chưa khai chuẩn: số đo: 7 dự án có hàng ở lượt mới nhất; mức: chưa duyệt"],
]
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
  const t = cau({ freshness: o("khong-do-duoc", [{ measure: "newest_age_hours", value: null, limit: 36, verdict: "khong-do-duoc" }], ["x"]) }).text
  assert.match(t, /không đo được/)
  assert.doesNotMatch(t, /\b0\b/)
})
test("C2-AC-9 JSON hỏng, thiếu ô, kết luận lạ → «chưa diễn giải»", () => {
  for (const d of ["{ vỡ", "{}", "x", JSON.stringify({ cells: { shape: o("dat") } }), dong({ shape: o("la") })]) assert.equal(dqDetail(KIEM, String(d)).known, false, String(d))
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
  const rows = [...BAY.map(([ma, d]) => [ma, d] as const), ["S11", "{ vỡ"] as const].map(([entity, detail]) => ({
    check_name: KIEM, entity, detail, status: detail === dong() ? "pass" : "fail", checked_at: "2026-12-26T04:00:00Z" }))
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
