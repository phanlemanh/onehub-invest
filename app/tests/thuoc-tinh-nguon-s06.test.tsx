// thuoc-tinh-nguon-s06.test.tsx — E4 của TS1 (thuoc-tinh-nguon-s06), AC-8: bốn dòng Thông số kèm nhãn «· theo tin đăng».
// Không DB: dòng `sale_offers` giả đi qua bộ đổi mã thật (offerAttrs) rồi offerFacts thật. Bảng mã → chữ hiện đọc từ «Giá trị viết
// trước» của contract.md qua bộ đọc chung; ca nối lấy mã do bộ đọc E1 (pipeline/lib/dac-trung-s06.mjs) sinh từ dòng thô thật đã che.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { test } from "node:test"

import { offerFacts } from "../src/components/listing/offer-body"
import {
  OFFER_ATTR_TEXT,
  OFFER_DIRECTION_LABEL,
  OFFER_DOCUMENTS_LABEL,
  OFFER_FLOOR_LABEL,
  OFFER_FURNISHED_LABEL,
  offerAttrs,
  type PublicOfferDetail,
} from "../src/lib/offers-public"
import { bangGiaTri } from "../../_acceptance/thuoc-tinh-nguon-s06/probes/bang-gia-tri.mjs"
import { docDacTrungS06 } from "../../pipeline/lib/dac-trung-s06.mjs"

type Muc = { chu: string; ma: string; hien: string }
type Dong = { nhan: string; category: number; payload: Record<string, unknown> }
type PhatBieu = { field: string; value: string }

const BANG = bangGiaTri() as { huong: Muc[]; phapLy: Muc[]; noiThat: Muc[] }
const FIX: Dong[] = JSON.parse(readFileSync(join(import.meta.dirname, "../../pipeline/lib/fixtures/s06-thuoc-tinh.json"), "utf8")).dong
const HAU_TO = " · theo tin đăng"
const BON_NHAN = [OFFER_FLOOR_LABEL, OFFER_DIRECTION_LABEL, OFFER_FURNISHED_LABEL, OFFER_DOCUMENTS_LABEL]

const mau = (o: Partial<PublicOfferDetail> = {}): PublicOfferDetail => ({
  offerId: "offer_ts1abc",
  kind: "sale",
  propertyType: "apartment",
  priceVnd: 3_000_000_000,
  areaM2: 75,
  pricePerm2: 40_000_000,
  bedrooms: 2,
  bathrooms: 2,
  stories: null,
  frontageLength: null,
  ward: { id: "vn-hanoi-p1", name: "Phường Một" },
  street: "Đường Láng",
  sellerName: "Chị Lan",
  sellerManyNames: false,
  hasPhone: true,
  phoneInferred: false,
  unverified: false,
  updatedAt: "2026-12-05",
  firstSeenDays: 2,
  block: null,
  floor: null,
  market: { id: "vn-hanoi", name: "Hà Nội", path: "/vn/hanoi" },
  atMarketLevel: false,
  ...o,
})

const giaTri = (o: PublicOfferDetail, nhan: string) => offerFacts(o).find((f) => f.label === nhan)?.value

/** Ba trục của bảng: cột DB, khoá bảng nhãn, nhãn dòng, danh sách mục. */
const TRUC = [
  { cot: "direction_faces", khoa: "direction", nhan: OFFER_DIRECTION_LABEL, ds: BANG.huong },
  { cot: "furnished", khoa: "furnished", nhan: OFFER_FURNISHED_LABEL, ds: BANG.noiThat },
  { cot: "documents_available", khoa: "documents", nhan: OFFER_DOCUMENTS_LABEL, ds: BANG.phapLy },
] as const

/** Lặp toàn bảng qua offerAttrs → offerFacts với bảng nhãn `bang`; trả danh sách ô lệch, mỗi ô gọi tên dòng và mã. */
function soBang(bang: Parameters<typeof offerAttrs>[2]) {
  const lech: string[] = []
  for (const t of TRUC) {
    for (const m of t.ds) {
      const v = giaTri(mau(offerAttrs({ [t.cot]: m.ma }, null, bang)), t.nhan)
      if (v !== m.hien) lech.push(`${t.nhan} ${m.ma}: hiện ${v === undefined ? "(không dòng)" : `«${v}»`}, đúng «${m.hien}»`)
    }
  }
  return lech
}

/** Bốn dòng của một tin đủ trường phải mang đúng bốn nhãn có hậu tố nguồn; trả các nhãn thiếu. */
function soNhan(facts: { label: string }[]) {
  const nhan = facts.map((f) => f.label)
  return ["Tầng", "Hướng", "Nội thất", "Pháp lý"].map((g) => `${g}${HAU_TO}`).filter((n) => !nhan.includes(n))
}

const DU = () => mau({ floor: "12", ...offerAttrs({ direction_faces: "southeast", furnished: "noi_that_day_du", documents_available: "so_hong_rieng" }, null) })

test("bảng «Giá trị viết trước» đủ 8 hướng, 5 nội thất, 9 pháp lý", () => {
  assert.deepEqual([BANG.huong.length, BANG.noiThat.length, BANG.phapLy.length], [8, 5, 9])
})

test("mọi mã của bảng đi qua offerFacts ra đúng chữ cột «Hiện»", () => {
  assert.deepEqual(soBang(OFFER_ATTR_TEXT), [])
})

test("bốn dòng mang nhãn «… · theo tin đăng», đúng thứ tự sau Tầng", () => {
  const facts = offerFacts(DU())
  assert.deepEqual(soNhan(facts), [])
  const i = facts.findIndex((f) => f.label === OFFER_FLOOR_LABEL)
  assert.deepEqual(facts.slice(i, i + 4).map((f) => [f.label, f.value]), [
    [OFFER_FLOOR_LABEL, "12"],
    [OFFER_DIRECTION_LABEL, "Đông Nam"],
    [OFFER_FURNISHED_LABEL, "Nội thất đầy đủ"],
    [OFFER_DOCUMENTS_LABEL, "Sổ hồng riêng"],
  ])
  assert.ok(!facts.some((f) => f.label === "Tầng"), "nhãn trần «Tầng» không còn")
})

test("tin thiếu từng trường bỏ đúng dòng ấy, giữ ba dòng kia", () => {
  const du = DU()
  for (const [nhan, bo] of [
    [OFFER_FLOOR_LABEL, { floor: null }],
    [OFFER_DIRECTION_LABEL, { direction: null }],
    [OFFER_FURNISHED_LABEL, { furnished: null }],
    [OFFER_DOCUMENTS_LABEL, { documents: null }],
  ] as const) {
    const con = offerFacts({ ...du, ...bo }).map((f) => f.label).filter((l) => BON_NHAN.includes(l))
    assert.deepEqual(con, BON_NHAN.filter((l) => l !== nhan), nhan)
  }
  // Cloud chưa có cột: loader không đặt ba trường (undefined) → không dòng nào, không lỗi.
  const khongCot: PublicOfferDetail = { ...du }
  delete khongCot.direction
  delete khongCot.furnished
  delete khongCot.documents
  assert.deepEqual(offerFacts(khongCot).map((f) => f.label).filter((l) => BON_NHAN.includes(l)), [OFFER_FLOOR_LABEL])
})

test("không dòng nào in «chưa có» hay mã thô; mã lạ không thành dòng", () => {
  const maTho = new Set(TRUC.flatMap((t) => t.ds.map((m) => m.ma)))
  for (const t of TRUC) {
    for (const m of t.ds) {
      for (const f of offerFacts(mau(offerAttrs({ [t.cot]: m.ma }, null)))) {
        assert.ok(!maTho.has(f.value), `${f.label} in mã thô ${f.value}`)
        assert.doesNotMatch(f.value, /chưa có|undefined|null/i, f.label)
      }
    }
    for (const rac of ["khac", "3", "", null, 7]) {
      assert.equal(giaTri(mau(offerAttrs({ [t.cot]: rac }, null)), t.nhan), undefined, `${t.nhan} mã lạ ${String(rac)}`)
    }
  }
})

test("ca nối E1 → E4: mã do bộ đọc sinh từ dòng thô thật ra đúng chữ nguồn (nội thất, pháp lý) hay nhãn hướng", () => {
  const COT: Record<string, string> = { direction_faces: "direction_faces", furnished: "furnished", documents_available: "documents_available" }
  const NHAN: Record<string, string> = { direction_faces: OFFER_DIRECTION_LABEL, furnished: OFFER_FURNISHED_LABEL, documents_available: OFFER_DOCUMENTS_LABEL }
  const HIEN_HUONG = new Map(BANG.huong.map((m) => [m.ma, m.hien]))
  let so = 0
  for (const d of FIX) {
    const pb = (docDacTrungS06({ payload: d.payload }, { nhom: d.category }) as PhatBieu[]).filter((x) => COT[x.field])
    for (const x of pb) {
      const v = giaTri(mau(offerAttrs({ [x.field]: x.value }, null)), NHAN[x.field])
      const [, , khoa, ...duoi] = d.nhan.split("·")
      const chu = duoi.join("·")
      // Nội thất, pháp lý hiện nguyên văn chữ nguồn — chỉ so khi nhãn dòng fixture nói đúng khoá của trường ấy (dòng thật còn khoá khác).
      // Hướng hiện nhãn tám mã (ban công đi qua cùng tám mã), so với mọi dòng.
      if (x.field === "furnished" && !/^furnishing_(sell|rent)$/.test(khoa)) continue
      if (x.field === "documents_available" && khoa !== "property_legal_document") continue
      const dung = x.field === "direction_faces" ? HIEN_HUONG.get(x.value) : chu
      assert.equal(v, dung, `${d.nhan}: ${x.field}=${x.value}`)
      so++
    }
  }
  assert.ok(so >= 20, `ca nối đo quá ít dòng (${so})`)
})

test("chiều đỏ: bản phá bỏ hậu tố nhãn nguồn bị gọi tên dòng", () => {
  const pha = offerFacts(DU()).map((f) => ({ ...f, label: f.label.replace(HAU_TO, "") }))
  assert.deepEqual(soNhan(pha), [OFFER_FLOOR_LABEL, OFFER_DIRECTION_LABEL, OFFER_FURNISHED_LABEL, OFFER_DOCUMENTS_LABEL])
})

test("chiều đỏ: bản phá thiếu một mã trong bảng nhãn bị gọi tên mã", () => {
  const thieu = (b: Record<string, string>, ma: string) => Object.fromEntries(Object.entries(b).filter(([k]) => k !== ma))
  const pha = { ...OFFER_ATTR_TEXT, documents: thieu(OFFER_ATTR_TEXT.documents, "so_chung_vi_bang") }
  const lech = soBang(pha)
  assert.equal(lech.length, 1, lech.join(" | "))
  assert.match(lech[0], /so_chung_vi_bang/)
  assert.match(lech[0], /Pháp lý · theo tin đăng/)
})
