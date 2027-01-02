// NB5 chap-thuan-lo-bo-sung-tin, màn «Theo lô» trong trình duyệt giả với phản hồi viết tay: mọi trạng thái của đặc tả UX, phím, lỗi mạng. Đường đi trên route và DB
// thật ở review-batches.test.tsx. Chiều đỏ: bản chép đổi đúng một chỗ.
import assert from "node:assert/strict"
import { afterEach, test } from "node:test"

import type { ChiTietLo, LoDaQuyet } from "../src/lib/ops/review-batches"
import type { ReviewItem } from "../src/lib/ops/review-queue"
import { dungDom, type Dom, type Goi1, type TraLoi } from "./helpers/lo-dom"

let d: Dom | null = null
afterEach(async () => { await d?.go(); d = null })
// Thành phần nạp sau khi có `window`: Base UI chọn cách chạy hiệu ứng ngay lúc nạp.
let CacLo: typeof import("../src/components/ops/review/lo/cac-lo").CacLo, LoPanel: typeof import("../src/components/ops/review/lo/lo-panel").LoPanel
let ReviewQueue: typeof import("../src/components/ops/review/review-queue").ReviewQueue
const dung = async (tra: (g: Goi1) => Promise<TraLoi> | TraLoi) => {
  d = await dungDom(tra)
  ;({ CacLo } = await import("../src/components/ops/review/lo/cac-lo"))
  ;({ LoPanel } = await import("../src/components/ops/review/lo/lo-panel"))
  ;({ ReviewQueue } = await import("../src/components/ops/review/review-queue"))
  return d
}
const ok = (than: unknown): TraLoi => ({ ma: 200, than })
const im = () => {}

const LO = (o: Partial<ChiTietLo> = {}): ChiTietLo => ({
  batchId: "bedrooms-1", field: "bedrooms", status: "pending", round: 1, pages: 2, total: 200, sample: 31, size: 33, sampleOnly: false, reviewedPages: [],
  rows: Array.from({ length: 33 }, (_, i) => ({ n: i + 1, page: i < 30 ? 1 : 2, value: "3", before: `Bài ${i + 1}: bán căn `, quote: "3 ngủ", after: ", sổ lâu dài.", basis: "Bài ghi 3 ngủ.", flagged: false })), ...o,
})
const quyet = (o: Partial<LoDaQuyet>): LoDaQuyet => ({
  batchId: "bathrooms-1", field: "bathrooms", status: "approved", at: "2027-01-02T03:00:00.000Z", by: "ops@local.test", sample: 75, wrong: 1, seeded: 7, caught: 7, written: 199, left: 1, skipped: [], kept: [], ...o,
} as LoDaQuyet)
const DS = (o: object = {}) => ({ open: [], decided: [], outside: [], total: 0, lastReadAt: null, ...o })
const dongTrenMan = () => [...document.querySelectorAll<HTMLElement>("[data-lo-dong]")].map((x) => Number(x.dataset.loDong))

test("NB5-AC-3 màn: đủ mọi dòng của trang, dấu Sai gửi kèm dấu máy chủ đang có, hết trang thì chốt được", async () => {
  const d = await dung((g) => (g.method === "PUT" ? { ma: 204 } : g.duong[1] === "close" ? ok({}) : ok(LO({ rows: LO().rows.map((r) => ({ ...r, flagged: r.n === 2 })) }))))
  await d.ve(<LoPanel batch="bedrooms-1" onTungThe={im} onSo={im} />)
  await d.cho(() => d.q("[data-lo-soat]"), "màn soát")
  assert.deepEqual(dongTrenMan(), Array.from({ length: 30 }, (_, i) => i + 1), "màn thiếu dòng")
  assert.equal(d.q('[data-lo-sai="2"]')!.getAttribute("aria-pressed"), "true", "dấu đã lưu phải còn khi mở lại")
  await d.bam(d.q('[data-lo-sai="2"]')); await d.bam(d.q('[data-lo-sai="11"]')); await d.bam(d.q('[data-lo-sai="30"]'))
  assert.equal(d.q("[data-lo-chot]"), null, "chưa soát hết thì chưa chốt được")
  await d.bam("Soát xong trang này")
  assert.deepEqual(d.goi.at(-1), { method: "PUT", duong: ["bedrooms-1", "pages", "1"], than: { round: 1, flagged: [11, 30], seen: [2] } })
  assert.deepEqual(dongTrenMan(), [31, 32, 33], "xong trang một thì sang trang hai")
  await d.bam("Soát xong trang này")
  assert.match(d.q("[data-lo-dem]")!.textContent!, /Đã soát 33\/33 · đánh sai 2/)
  await d.bam(d.q("[data-lo-chot]"))
  assert.deepEqual(d.goi.at(-2), { method: "POST", duong: ["bedrooms-1", "close"], than: { round: 1 } })
})

test("NB5-AC-3 màn: mất mạng lúc lưu thì dấu còn, có Thử lại; người khác vừa sửa thì mời tải lại", async () => {
  let hong: TraLoi | "mang" | null = "mang"
  const d = await dung((g) => {
    if (g.method !== "PUT") return ok(LO())
    if (hong === "mang") throw new TypeError("Failed to fetch")
    return hong ?? { ma: 204 }
  })
  await d.ve(<LoPanel batch="bedrooms-1" onTungThe={im} onSo={im} />)
  await d.cho(() => d.q("[data-lo-soat]"), "màn soát")
  await d.bam(d.q('[data-lo-sai="5"]')); await d.bam("Soát xong trang này")
  assert.match(d.q("[data-lo-loi=luu]")!.textContent!, /Chưa lưu được trang này.*Các dấu đã đánh vẫn còn/)
  assert.equal(d.q('[data-lo-sai="5"]')!.getAttribute("aria-pressed"), "true")
  hong = { ma: 409, than: { error: "Người khác vừa đổi dấu ở trang này.", reason: "da-doi" } }
  await d.bam("Thử lại")
  assert.match(d.q("[data-lo-loi=luu]")!.textContent!, /Người khác vừa đổi dấu ở trang này\.Tải lại$/)
  await d.bam("Tải lại")
  assert.equal(d.q("[data-lo-loi]"), null)
  hong = null
  await d.bam("Soát xong trang này")
  assert.deepEqual(dongTrenMan(), [31, 32, 33])
})

test("NB5-AC-10 bàn phím: J, K đổi dòng, S đánh Sai, Enter xong trang; Enter trên nút là của nút", async () => {
  const d = await dung((g) => (g.method === "PUT" ? { ma: 204 } : ok(LO())))
  await d.ve(<LoPanel batch="bedrooms-1" onTungThe={im} onSo={im} />)
  await d.cho(() => d.q("[data-lo-soat]"), "màn soát")
  const dung1 = () => (document.activeElement as HTMLElement).dataset.loDong
  await d.phim("s")
  assert.equal(document.querySelectorAll("[data-lo-sai][aria-pressed=true]").length, 0, "chưa đứng dòng nào thì S không làm gì")
  await d.phim("j"); assert.equal(dung1(), "1")
  await d.phim("j"); await d.phim("j"); await d.phim("k"); assert.equal(dung1(), "2")
  await d.phim("s")
  assert.equal(d.q('[data-lo-sai="2"]')!.getAttribute("aria-pressed"), "true")
  assert.equal(dung1(), "2", "đánh dấu xong vẫn đứng ở dòng ấy")
  await d.act(() => d.q('[data-lo-sai="4"]')!.focus())
  await d.phim("Enter"); assert.equal(d.goi.filter((g) => g.method === "PUT").length, 0, "Enter trên nút không được xong trang")
  await d.phim("j"); assert.equal(dung1(), "5", "đứng ở nút của dòng 4 thì J sang dòng 5")
  await d.phim("Enter")
  assert.deepEqual(d.goi.filter((g) => g.method === "PUT").map((g) => g.than), [{ round: 1, flagged: [2], seen: [] }])
})

test("NB5-AC-4 màn: bài gốc hiện chữ bài, không hiện giá trị đang xét; lỗi thì thử lại được", async () => {
  let hong = true
  const d = await dung((g) => (g.duong[1] === "rows" ? (hong ? { ma: 500, than: { error: "Chưa đọc được bài." } } : ok({ text: "Trọn bài gốc ở đây", images: [] })) : ok(LO({ rows: LO().rows.map((r) => ({ ...r, value: "7" })) }))))
  await d.ve(<LoPanel batch="bedrooms-1" onTungThe={im} onSo={im} />)
  await d.cho(() => d.q("[data-lo-soat]"), "màn soát")
  await d.act(() => [...document.querySelectorAll("button")].find((b) => b.textContent === "Mở bài gốc")!.click())
  const s = () => d.q("[data-lo-bai-goc]")!
  await d.cho(() => s()?.textContent?.includes("Chưa đọc được bài."), "lỗi tải bài")
  hong = false
  await d.bam("Thử lại")
  await d.cho(() => s().textContent!.includes("Trọn bài gốc ở đây"), "chữ bài")
  assert.doesNotMatch(s().textContent!, /7/, "lộ giá trị của thẻ")
})

test("NB5-AC-5 màn kết quả: đạt, bắt thiếu không chỉ dòng sót, bị trả; số ghi ở nút và hộp hỏi khớp", async () => {
  let lo: ChiTietLo = LO()
  const d = await dung((g) => (g.duong[1] === "approve" ? ok({ written_fact: 30, written_observed: 169, skipped: [] }) : g.duong[1] === "recheck" ? ok({}) : g.duong.length ? ok(lo) : ok(DS())))
  const ve = async (o: Partial<ChiTietLo>) => {
    lo = LO({ reviewedPages: [1, 2], ...o })
    await d.ve(<LoPanel batch="bedrooms-1" onTungThe={im} onSo={im} />)
    await d.cho(() => d.q("[data-lo-kq]"), "kết quả")
  }
  await ve({ result: { verdict: "again", wrong: 2, caught: 5, seeded: 7 } })
  assert.match(d.q("[data-lo-kq=lai]")!.textContent!, /bắt được 5\/7 thẻ cài lỗi, cần ít nhất 6/)
  assert.deepEqual([dongTrenMan(), d.q("[data-lo-chap-thuan]")], [[], null], "bắt thiếu thì không nêu dòng nào")
  await d.bam(d.q("[data-lo-soat-lai]"))
  assert.deepEqual(d.goi.filter((g) => g.method === "POST").map((g) => g.duong), [["bedrooms-1", "recheck"]])

  await ve({ status: "returned", result: { verdict: "returned", wrong: 4, caught: 7, seeded: 7, rows: [{ n: 3, kind: "wrong" }] } })
  assert.match(d.q("[data-lo-kq=tra]")!.textContent!, /Lô bị trả: 4 dòng sai trong 31, ngưỡng là 3/)
  assert.ok(d.nut("Về các lô"))
  await ve({ status: "returned", result: { verdict: "returned", wrong: 0, caught: 3, seeded: 7, rows: [] } })
  assert.match(d.q("[data-lo-kq=tra]")!.textContent!, /chỉ bắt được 3\/7 thẻ cài lỗi/)

  await ve({ result: { verdict: "pass", wrong: 1, caught: 6, seeded: 7, rows: [{ n: 3, kind: "wrong" }, { n: 8, kind: "caught" }, { n: 12, kind: "missed" }], toWrite: { reviewed: 30, unseen: 169 } } })
  assert.deepEqual(dongTrenMan(), [3, 8, 12])
  assert.match(d.chu(), /Đạt: 1 dòng sai trong 31\. Bắt được 6\/7 thẻ cài lỗi/)
  await d.bam("Chấp thuận 199 đề xuất")
  assert.match(d.q("[role=alertdialog]")!.textContent!, /Ghi số phòng ngủ cho 199 tin\?30 dòng đã soát ghi là người xác nhận\. 169 dòng ngoài mẫu ghi là máy đọc/)
  assert.equal(d.ra.cuonKhung, 0, "mở trang thẳng vào lô thì không tự cuộn")
  await d.bam(d.q("[data-lo-ghi]"))
  await d.cho(() => d.q("[data-lo-ds]"), "về danh sách")
  assert.equal(d.ra.refresh, 1, "ghi xong phải làm mới số thẻ chờ")
  assert.equal(d.ra.cuonKhung, 1, "về danh sách phải đưa đầu khung về tầm mắt")
  assert.equal(new URL(window.location.href).searchParams.get("batch"), null)
})

test("NB5-AC-10 lô đạt mà dòng nào cũng bị đánh sai: nút đóng lô bấm được, lời nói rõ không ghi tin nào", async () => {
  const lo = LO({ pages: 1, total: 1, sample: 1, size: 2, reviewedPages: [1], rows: LO().rows.slice(0, 2), result: { verdict: "pass", wrong: 1, caught: 1, seeded: 1, rows: [{ n: 1, kind: "wrong" }, { n: 2, kind: "caught" }], toWrite: { reviewed: 0, unseen: 0 } } })
  const d = await dung((g) => (g.duong[1] === "approve" ? ok({ written_fact: 0, written_observed: 0, skipped: [] }) : g.duong.length ? ok(lo) : ok(DS())))
  await d.ve(<LoPanel batch="bedrooms-1" onTungThe={im} onSo={im} />)
  await d.cho(() => d.q("[data-lo-kq=dat]"), "kết quả")
  const nut = d.q("[data-lo-chap-thuan]") as HTMLButtonElement
  assert.deepEqual([nut.textContent, nut.disabled], ["Đóng lô", false], "lô không còn dòng nào để ghi thì không đóng được")
  await d.bam(nut)
  assert.match(d.q("[role=alertdialog]")!.textContent!, /Đóng lô mà không ghi tin nào\?Dòng nào vừa soát cũng bị đánh sai\. Các đề xuất của lô về duyệt từng thẻ\./)
  await d.bam(d.q("[data-lo-ghi]"))
  await d.cho(() => d.q("[data-lo-ds]"), "về danh sách")
  assert.deepEqual(d.goi.filter((g) => g.method === "POST").map((g) => g.duong), [["bedrooms-1", "approve"]])
})

test("NB5-AC-8 màn lô đã quyết: kê số ghi, số bỏ theo lý do; rút phải chọn loại và ghi lý do", async () => {
  const ds = DS({ decided: [quyet({ skipped: [{ label: "Tin đã có giá trị", count: 3 }] }), quyet({ batchId: "b2", status: "returned", wrong: 4 }), quyet({ batchId: "b3", status: "withdrawn", kept: [{ label: "Đã có người sửa", count: 2 }] }), quyet({ batchId: "b4" })] })
  let hong = true
  const d = await dung((g) => (g.duong[1] === "withdraw" ? (hong ? { ma: 409, than: { error: "Lô vừa được rút." } } : ok({ restored: 199, kept: [] })) : ok(ds)))
  await d.ve(<LoPanel onTungThe={im} onSo={im} />)
  await d.cho(() => d.q("[data-lo-da-quyet]"), "lô đã quyết")
  assert.match(d.q("[data-lo-quyet=approved]")!.textContent!, /ghi 199 giá trị số WC.*1 dòng về duyệt từng thẻ · bỏ qua 3: tin đã có giá trị 3/)
  assert.match(d.q("[data-lo-quyet=withdrawn]")!.textContent!, /Giữ nguyên 2 dòng: đã có người sửa 2/)
  assert.equal(document.querySelectorAll("[data-lo-quyet]").length, 3)
  await d.bam("Xem 1 lô cũ hơn")
  assert.equal(document.querySelectorAll("[data-lo-quyet]").length, 4)
  await d.act(() => d.q("[data-lo-quyet=approved] button")!.click())
  const rut = () => [...d.q("[data-lo-rut]")!.querySelectorAll("button")].find((b) => b.textContent === "Rút cả lô")! as HTMLButtonElement
  assert.ok(rut().disabled, "chưa chọn loại và lý do thì chưa rút được")
  await d.act(() => (d.q("[data-lo-rut] [role=radio]") as HTMLElement).click())
  assert.ok(rut().disabled, "còn thiếu lý do")
  const o = d.q("#rut-note") as HTMLTextAreaElement
  await d.act(() => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!.call(o, "  đọc nhầm phòng tắm chung ")
    o.dispatchEvent(new window.Event("input", { bubbles: true }))
  })
  await d.bam(rut())
  assert.match(d.q("[data-lo-rut]")!.textContent!, /Lô vừa được rút\./)
  assert.equal(o.value, "  đọc nhầm phòng tắm chung ", "lỗi thì giữ chữ đã gõ")
  hong = false
  await d.bam(rut())
  assert.deepEqual(d.goi.filter((g) => g.method === "POST").at(-1), { method: "POST", duong: ["bathrooms-1", "withdraw"], than: { kind: "wrong", note: "đọc nhầm phòng tắm chung" } })
  await d.cho(() => !d.q("[data-lo-rut]"), "hộp rút đóng")
  assert.equal(d.ra.refresh, 1)
})

test("NB5-AC-10 danh sách lô: đang tải, lỗi kèm Thử lại, trống, thiếu nguồn thẻ cài, số trên màn bằng số máy chủ", async () => {
  let tra: TraLoi | null = null, mo: TraLoi = ok({ batchId: "bedrooms-1" })
  const d = await dung(async (g) => { if (g.method === "POST") return mo; while (!tra) await new Promise((r) => setTimeout(r, 5)); return g.duong.length ? ok(LO()) : tra })
  const so: number[][] = []
  const onSo = (...x: number[]) => void so.push(x), onMo: string[] = []
  await d.ve(<CacLo onMo={(x) => onMo.push(x)} onTungThe={im} onSo={onSo} onDoi={im} />)
  assert.ok(d.q("[data-lo-cho]"), "đang tải")
  tra = { ma: 500, than: { error: "DB bận." } }
  await d.cho(() => d.q("[data-lo-loi]"), "lỗi")
  tra = ok(DS({ outside: [{ field: "block_raw", reason: "o-chua-ky", label: "Ô chưa ký", count: 179 }, { field: "bedrooms", reason: "tin-da-co-gia-tri", label: "Tin đã có giá trị", count: 58 }, { field: "bathrooms", reason: "tin-da-co-gia-tri", label: "Tin đã có giá trị", count: 2 }], total: 239 }))
  await d.bam("Thử lại")
  await d.cho(() => d.q("[data-lo-trong]"), "trống")
  const hang = [...document.querySelectorAll("section[aria-label='Ngoài lô'] tbody tr")].map((r) => r.textContent)
  assert.deepEqual(hang, ["Ô toà chưa duyệt theo lô179Duyệt từng thẻ", "Tin đã có giá trịSố phòng ngủ, số WC60Duyệt từng thẻ"])
  assert.deepEqual(so.at(-1), [239, 0])

  tra = ok(DS({ open: [{ field: "bedrooms", promptVersion: "v1", count: 200 }, { field: "bedrooms", promptVersion: "v2", count: 8, batch: { batchId: "b9", round: 1, pages: 3, reviewedPages: 2 } }], total: 208 }))
  await d.ve(<CacLo onMo={(x) => onMo.push(x)} onTungThe={im} onSo={onSo} onDoi={im} />)
  await d.cho(() => d.nut("Soát tiếp"), "hai lô")
  assert.match(d.chu(), /Soát 75 dòng, sai từ 3 dòng thì trả lô · bản đọc v1.*Đang soát, xong 2\/3 trang · bản đọc v2/)
  mo = { ma: 409, than: { error: "Chưa đủ dòng để trộn thẻ cài lỗi.", reason: "khong-nguon" } }
  await d.bam("Soát lô")
  assert.match(d.q("[data-lo-loi-mo]")!.textContent!, /Không mở được lô.*Chưa đủ dòng để trộn thẻ cài lỗi\..*Duyệt từng thẻ/)
  await d.bam("Soát tiếp")
  mo = ok({ batchId: "bedrooms-1" })
  await d.bam("Soát lô")
  assert.deepEqual(onMo, ["b9", "bedrooms-1"])
})

test("NB5-AC-10 hai tab của hạng mục Bổ sung tin: mặc định Từng thẻ, hạng mục khác không có tab, URL theo tab", async () => {
  const the = (id: number, kind: string): ReviewItem => ({ id, kind, status: "pending", createdAt: "2026-12-30T00:00:00.000Z", payload: {} }) as unknown as ReviewItem
  const d = await dung((g) => ok(g.duong.length ? LO() : DS()))
  await d.ve(<ReviewQueue items={[the(1, "fill")]} media={{}} category="fill" />)
  const tab = () => [...document.querySelectorAll("[role=tab]")].map((t) => [t.textContent, t.getAttribute("aria-selected")])
  if (tab().length) {
    assert.deepEqual(tab(), [["Theo lô", "false"], ["Từng thẻ", "true"]])
    assert.equal(d.goi.length, 0, "chưa mở tab lô thì không gọi máy chủ")
    await d.bam("Theo lô")
    assert.equal(new URL(window.location.href).searchParams.get("view"), "batches")
    await d.cho(() => d.q("[data-lo-ds]"), "danh sách lô")
    await d.act(() => (document.querySelector("[data-lo-trong] button") as HTMLElement).click())
    assert.equal(new URL(window.location.href).searchParams.get("view"), null)
  } else assert.fail("thiếu hai tab ở hạng mục Bổ sung tin")
  await d.ve(<ReviewQueue items={[the(1, "fill")]} media={{}} view="batches" batch="bedrooms-1" />)
  assert.equal(document.querySelectorAll("[role=tab]").length, 0, "hạng mục khác không có tab lô")
  await d.ve(<ReviewQueue items={[the(1, "fill")]} media={{}} category="fill" view="batches" batch="bedrooms-1" />)
  await d.cho(() => d.q("[data-lo-soat]"), "mở thẳng lô theo URL")
})
