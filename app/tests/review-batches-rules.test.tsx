// NB5 chap-thuan-lo-bo-sung-tin: luật thuần của lô (E2, E4, E5). Không DB, không mạng.
import assert from "node:assert/strict"
import { test } from "node:test"

import { cellOpen, LEVEL_2_CELLS, REVIEW_LEVEL_2_CELLS, type ReviewMeasurement } from "../src/lib/autonomy-levels"
import giaoKem from "../src/lib/ops/bathrooms-measurement.json"
import { batchVerdict, seededCount } from "../src/lib/ops/review-batch-rules"
import { seedRow } from "../src/lib/ops/the-cai-loi"

const wc = REVIEW_LEVEL_2_CELLS.find((c) => c.field === "bathrooms")!, pn = REVIEW_LEVEL_2_CELLS.find((c) => c.field === "bedrooms")!
const do_ = (wrong: number, read: number, them: Partial<ReviewMeasurement> = {}): ReviewMeasurement => ({ field: "bathrooms", run_id: "r", prompt_version: "v1", read, wrong, failed: 0, ...them })
const ly = (x: ReturnType<typeof cellOpen>) => (x.open ? "mở" : x.reason)

test("NB5-AC-2 ô mở theo chữ ký và số đo", () => {
  for (const [sai, doc, kv] of [[3, 36, "mở"], [4, 48, "mở"], [4, 36, "do-khong-dat"], [5, 48, "do-khong-dat"], [2, 29, "chua-do"], [0, 30, "mở"], [0, 0, "chua-do"]] as const) {
    assert.equal(ly(cellOpen(wc, do_(sai, doc), "v1", null)), kv, `${sai}/${doc}`)
  }
  assert.equal(ly(cellOpen(wc, null, "v1", null)), "chua-do")
  assert.equal(ly(cellOpen(wc, do_(0, 40, { field: "bedrooms" }), "v1", null)), "chua-do")
  assert.equal(ly(cellOpen(wc, do_(0, 40), "v2", null)), "khac-phien-ban")
  assert.equal(ly(cellOpen(undefined, do_(0, 40), "v1", null)), "chua-ky")
  assert.equal(ly(cellOpen(pn, null, "v1", null)), "mở", "số phòng ngủ không cần số đo")
  const ky = Date.parse(pn.signedAt)
  assert.equal(ly(cellOpen(pn, null, "v1", new Date(ky + 1000))), "rut-do-sai")
  assert.equal(ly(cellOpen({ ...pn, signedAt: new Date(ky + 2000).toISOString() }, null, "v1", new Date(ky + 1000))), "mở", "ký lại sau giờ rút thì mở")
  assert.equal(giaoKem, null, "giao kèm số đo rỗng: lô số WC đóng tới khi đo")
  assert.deepEqual(REVIEW_LEVEL_2_CELLS.map((c) => c.field), ["bathrooms", "bedrooms"])
  assert.equal(LEVEL_2_CELLS.length, 0, "sổ nộp nhãn không đổi")
})

test("NB5-AC-4 số thẻ cài và cách sinh", () => {
  assert.deepEqual([75, 40, 8, 1].map(seededCount), [7, 4, 1, 1])
  const thay = new Set<string>()
  for (let i = 0; i < 200; i++) {
    const r = seedRow({ value: "2", quote: "nhà 2 vệ sinh", basis: "bài ghi 2 vệ sinh, tầng 12" })!
    assert.equal(r.quote, "nhà 2 vệ sinh")
    assert.equal(r.basis, `bài ghi ${r.shownValue} vệ sinh, tầng 12`)
    thay.add(r.shownValue)
  }
  assert.deepEqual([...thay].sort(), ["1", "3"], "phải có cả cộng và trừ")
  for (let i = 0; i < 50; i++) assert.equal(seedRow({ value: "1", quote: "1 wc", basis: "1 wc" })!.shownValue, "2", "không bao giờ xuống 0")
  for (const s of [{ value: "2", quote: "x", basis: "không có số" }, { value: "2", quote: "x", basis: "2 và 2" }, { value: "2", quote: "", basis: "2 wc" }, { value: "apartment", quote: "x", basis: "apartment" }]) {
    assert.equal(seedRow(s), null, JSON.stringify(s))
  }
})

test("NB5-AC-5 ngưỡng của mẫu", () => {
  const kv: Record<number, string[]> = { // số dòng sai → kết quả khi bắt 4, 5, 6, 7 thẻ cài trên 7
    0: ["again", "pass", "pass", "pass"], 1: ["again", "pass", "pass", "pass"], 2: ["again", "again", "pass", "pass"], 3: ["returned", "returned", "returned", "returned"],
  }
  for (const [sai, hang] of Object.entries(kv)) {
    for (const [i, kq] of hang.entries()) {
      const v = { full: false, wrong: Number(sai), seeded: 7, caught: 4 + i }
      assert.equal(batchVerdict({ ...v, round: 1 }), kq, `vòng một, sai ${sai}, bắt ${4 + i}`)
      assert.equal(batchVerdict({ ...v, round: 2 }), kq === "again" ? "returned" : kq, `vòng hai, sai ${sai}, bắt ${4 + i}`)
    }
  }
  const het = (caught: number, seeded: number, wrong = 0) => batchVerdict({ full: true, wrong, seeded, caught, round: 1 })
  assert.deepEqual([het(3, 4), het(2, 4), het(1, 1), het(0, 1), het(5, 7), het(4, 7)], ["pass", "returned", "pass", "returned", "pass", "returned"])
  assert.equal(het(4, 4, 9), "pass", "soát hết thì dòng sai đã bị loại từng cái, không làm trả lô")
})
