// gia-tot-theo-vi-tri-invest.test.tsx — hồ sơ gia-tot-theo-vi-tri-invest (CG14). Mỗi ca mang tiền tố «CG14-AC-<n> ».
// Phần T1 (tham số `project`) thuần, không chạm DB. Phần loader, trang dựng thật chạy trên lược đồ tạm của DB riêng lượt
// (db/db-thu.sh oneinvest_suite_cg14 --chay). Tên, số, dự án đều giả; không tên nguồn thật.
import assert from "node:assert/strict"
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { after, before, test } from "node:test"
import pg from "pg"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime"

import {
  applyOfferQuery,
  offerFilterKeys,
  paramsFromOfferQuery,
  queryFromOfferFilters,
  toggleDealQuery,
} from "../src/components/listing/offer-filter-query"
import { dealProjectEmptyTitle, OFFER_PROJECT_ALL, OFFER_PROJECT_FALLBACK, parseOfferFilters } from "../src/lib/offers-filters"
import { KIND, PROPERTY_TYPE } from "../src/lib/vocab.generated"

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
  assert.deepEqual({ ...parse("kind=sale&ward=w1&sort=price-asc&project=12"), projects: [] }, parse("kind=sale&ward=w1&sort=price-asc"))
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

// ── T2: loader trên lược đồ tạm (db-thu.sh --chay) ────────────────────────────────────────────────────────────────────────
// Bảng dựng bằng LIKE từ lược đồ thật; dòng hạng chèn thẳng để ghim từng ô của ma trận viết tay (Hỏi-5).

const GOC = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const S = `cg14_${process.pid}`
const urlOf = (sc: string) => {
  const u = new URL(GOC)
  u.searchParams.set("options", `-c search_path=${sc}`)
  return u.toString()
}
// db.ts đọc biến này lúc nạp, nên mọi module chạm DB nạp động trong before().
process.env.DATABASE_URL = urlOf(S)

const admin = new pg.Client({ connectionString: GOC })
let offers: typeof import("../src/lib/offers-public")
let region: typeof import("../src/components/listing/offers-region")
let pool: typeof import("../src/lib/db").pool

const TT = "vn-cgy"
const P1 = `${TT}-p1`
const P2 = `${TT}-p2`
const TT2 = "vn-cgz"
const Q1 = `${TT2}-q1`
const TEN = { A: "Dự án An", B: "Dự án Bình", C: "Dự án Cầu", D: "Dự án Đông" }
const NUT: Record<"A" | "B" | "C" | "D" | "Z", string> = { A: "", B: "", C: "", D: "", Z: "" }
/** Nút toà có tên: URL `project=<mã toà>` không được dò ra tên (getProjectNames chỉ nút dự án). */
let NUT_TOA = ""

before(async () => {
  await admin.connect()
  await admin.query(`CREATE SCHEMA "${S}"`)
  for (const t of ["areas", "sale_offers", "offer_price_rank", "asset_nodes"]) {
    await admin.query(`CREATE TABLE "${S}".${t} (LIKE public.${t} INCLUDING DEFAULTS)`)
  }
  await admin.query(`INSERT INTO "${S}".areas (id, region_type, name, country_code, parent_id) VALUES
    ('${TT}', 'market', 'Thành phố Y', 'vn', NULL), ('${P1}', 'submarket', 'Phường Một', 'vn', '${TT}'),
    ('${P2}', 'submarket', 'Phường Hai', 'vn', '${TT}'), ('${TT2}', 'market', 'Thành phố Z', 'vn', NULL),
    ('${Q1}', 'submarket', 'Phường Ba', 'vn', '${TT2}')`)
  const nut = async (name: string) =>
    String((await admin.query(`INSERT INTO "${S}".asset_nodes (node_type, name, slug) VALUES ('project', $1, $2) RETURNING id`,
      [name, `cg14-${process.pid}-${Math.random().toString(36).slice(2, 8)}`])).rows[0].id)
  // Chèn B trước A: sắp theo tên, không theo mã.
  NUT.B = await nut(TEN.B)
  NUT.A = await nut(TEN.A)
  NUT.C = await nut(TEN.C)
  NUT.D = await nut(TEN.D)
  NUT.Z = await nut("  ")
  NUT_TOA = String((await admin.query(`INSERT INTO "${S}".asset_nodes (node_type, name, slug) VALUES ('building', 'Toà Thử', $1) RETURNING id`,
    [`cg14-${process.pid}-toa`])).rows[0].id)
  offers = await import("../src/lib/offers-public")
  region = await import("../src/components/listing/offers-region")
  pool = (await import("../src/lib/db")).pool
  await nap(TAP)
})

after(async () => {
  await pool?.end().catch(() => {})
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`)
  await admin.end()
})

type Tin = { id: string; nut?: keyof typeof NUT; pct?: number; nhan?: string | null; n?: number; over?: Record<string, unknown> }
const SDT = "+84900000001"
/** Giá trị dò của AC-7: dài, riêng, nên quét theo giá trị không trùng nhầm chữ khác của trang. */
const REF = "ref-cg14-a1x7"
const HASH_Y = "hash-cg14-y7q"
const HASH_X = "hash-cg14-x7q"
const NGUON_THAT = "NguonThatGiaCg14"
/**
 * Ma trận dữ liệu (tin bán, thị trường TT trừ khi ghi khác). Mặc định: căn hộ, 2 tỷ, 50 m², 2 PN, Phường Một, không số.
 * y1/y2 cùng người bán, cùng nhóm gom ở A; xa/xb cùng người bán ở hai dự án A, B; a3 «Cần xác minh» (40% > 35%).
 */
const TAP: Tin[] = [
  { id: "offer_a1", nut: "A", pct: 30, over: { seller_phone: SDT, seller_ref: REF } },
  { id: "offer_a2", nut: "A", pct: 20, over: { area_id: P2, seller_phone: SDT } },
  { id: "offer_a3", nut: "A", pct: 40, over: { seller_phone: SDT } },
  { id: "offer_a4", nut: "A", pct: 15, over: { property_type: PROPERTY_TYPE.house, price_vnd: 3_000_000_000, area_m2: 60, price_perm2: 50_000_000 } },
  { id: "offer_a5", nut: "A", pct: 25, over: { price_vnd: 5_000_000_000, area_m2: 90, bedrooms: 3, price_perm2: 55_500_000 } },
  { id: "offer_y1", nut: "A", pct: 12, over: { seller_phone: SDT, seller_phone_hash: HASH_Y } },
  { id: "offer_y2", nut: "A", pct: 11, over: { seller_phone: SDT, seller_phone_hash: HASH_Y } },
  { id: "offer_xa", nut: "A", pct: 10, over: { seller_phone_hash: HASH_X } },
  { id: "offer_xb", nut: "B", pct: 10, over: { seller_phone_hash: HASH_X } },
  { id: "offer_b1", nut: "B", pct: 22 },
  { id: "offer_b2", nut: "B", pct: 18, over: { seller_phone: SDT } },
  { id: "offer_z1", nut: "Z", pct: 26 },
  { id: "offer_a6", nut: "A", pct: 3, nhan: null },
  { id: "offer_d1", nut: "D", pct: 21, over: { area_id: Q1 } },
  { id: "offer_r1", nut: "A", pct: 13, over: { kind: KIND.rent_lt, price_vnd: 15_000_000, price_perm2: 300_000 } },
  { id: "offer_n1" },
  // Thành phố Z có tin thuê nhưng không tin thuê nào giá tốt: ô «thị trường không có căn giá tốt» (AC-5) cần trang có tin, không
  // rơi vào trống «Đang thu thập».
  { id: "offer_q2", over: { area_id: Q1, kind: KIND.rent_lt, price_vnd: 12_000_000, price_perm2: 240_000 } },
]

const HOM_QUA = () => new Date(Date.now() - 86_400_000).toISOString()
async function nap(tins: Tin[]) {
  await admin.query(`DELETE FROM "${S}".sale_offers`)
  await admin.query(`DELETE FROM "${S}".offer_price_rank`)
  for (const [i, t] of tins.entries()) {
    const r: Record<string, unknown> = {
      offer_id: t.id, kind: KIND.sale, property_type: PROPERTY_TYPE.apartment, price_vnd: 2_000_000_000, area_m2: 50,
      price_perm2: 40_000_000, bedrooms: 2, area_id: P1, source: "S06", first_seen: HOM_QUA(),
      // last_seen giảm dần theo thứ tự chèn: «Mới nhất» giữ đúng thứ tự viết tay.
      last_seen: new Date(Date.now() - 3_600_000 - i * 60_000).toISOString(), ...t.over,
    }
    const k = Object.keys(r)
    await admin.query(`INSERT INTO "${S}".sale_offers (${k.map((c) => `"${c}"`).join(",")}) VALUES (${k.map((_, j) => `$${j + 1}`).join(",")})`,
      k.map((c) => r[c]))
    if (!t.nut) continue
    const pct = t.pct ?? 12
    await admin.query(
      `INSERT INTO "${S}".offer_price_rank (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, n, trung_vi, p20,
         hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, run_id)
       VALUES ($1, $2, 'apartment', 2, 'gia-m2', 1, 'du_an', $3, $7, 45000000, 40000000, 10, $4, $5, $6, 'cg14-thu')`,
      [t.id, r.kind, NUT[t.nut], pct, t.nhan === undefined ? "gia-tot" : t.nhan, pct > 35, t.n ?? 14])
  }
}

const ROUTER = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} }
const ve = (el: unknown, qs = "") => renderToString(createElement(AppRouterContext.Provider, { value: ROUTER as never },
  createElement(PathnameContext.Provider, { value: `/vn/${TT}/listings/sale` },
    createElement(SearchParamsContext.Provider, { value: new URLSearchParams(qs) as never }, el as never))))
/** Phần tử vùng tin rao (chế độ theo query): props của nó là dữ liệu gửi xuống trình duyệt. */
async function vung(qs: string, tt = TT) {
  return region.OffersRegion({
    marketId: tt, marketName: tt === TT ? "Thành phố Y" : "Thành phố Z", marketPath: `/vn/${tt}`,
    kind: qs.includes("kind=rent_lt") ? KIND.rent_lt : KIND.sale, filters: parseOfferFilters(new URLSearchParams(qs)),
  })
}
/** HTML dựng thật của vùng tin rao (chế độ theo query). */
async function trang(qs: string, tt = TT) {
  const el = await region.OffersRegion({
    marketId: tt, marketName: tt === TT ? "Thành phố Y" : "Thành phố Z", marketPath: `/vn/${tt}`,
    kind: qs.includes("kind=rent_lt") ? KIND.rent_lt : KIND.sale, filters: parseOfferFilters(new URLSearchParams(qs)),
  })
  return ve(el, qs)
}
const maThe = (html: string) => [...html.matchAll(/data-listing-id="([^"]+)"/g)].map((m) => m[1])
/** `project=` viết bằng nhãn A, B…; đổi sang mã nút thật của lượt. */
const qsDuAn = (qs: string) => qs.replace(/project=([A-Z,]+)/, (_m, l: string) => `project=${l.split(",").map((x) => NUT[x as keyof typeof NUT]).join(",")}`)
type Lib = typeof import("../src/lib/offers-public")
async function danhSach(qs: string, lib: Lib = offers) {
  const f = parseOfferFilters(new URLSearchParams(qsDuAn(qs)))
  const kq = await lib.getPublicOffers(TT, f, true)
  return { ids: kq.rows.map((r) => r.offerId), total: kq.total, dem: await lib.countDealOffers(TT, f), rows: kq.rows }
}
const ma = (...xs: string[]) => xs.map((x) => `offer_${x}`)

test("CG14-AC-1 danh sách lựa chọn: đúng nút có tin giá tốt của thị trường × loại tin, n trước gom, sắp theo tên", async () => {
  const ban = await offers.getOfferDealProjects(TT, KIND.sale)
  assert.deepEqual(ban, [{ id: NUT.A, name: TEN.A, n: 8 }, { id: NUT.B, name: TEN.B, n: 3 }])
  // Nút không tên (Z), nút không có tin giá tốt (C), nút chỉ có tin ở thị trường khác (D) không vào danh sách.
  assert.deepEqual(await offers.getOfferDealProjects(TT, KIND.rent_lt), [{ id: NUT.A, name: TEN.A, n: 1 }])
  assert.deepEqual(await offers.getOfferDealProjects(TT2, KIND.sale), [{ id: NUT.D, name: TEN.D, n: 1 }])
  assert.deepEqual(await offers.getOfferDealProjects(TT2, KIND.rent_lt), [])
  // AC-7: mỗi lựa chọn chỉ mang mã nút, tên, số.
  for (const p of ban) assert.deepEqual(Object.keys(p).sort(), ["id", "n", "name"])
})

test("CG14-AC-1 nút không tên không vào danh sách (ô chặn hồi quy)", async () => {
  const ids = (await offers.getOfferDealProjects(TT, KIND.sale)).map((p) => p.id)
  assert.ok(!ids.includes(NUT.Z))
  // Nút Z vẫn có tin giá tốt: tin đó có trong danh sách không lọc dự án.
  assert.ok((await danhSach("kind=sale&deal=1")).ids.includes("offer_z1"))
})

test("CG14-AC-2 chọn một, nhiều, mã lạ, mã không tin, mã thị trường khác; số công tắc = tổng = số dòng", async () => {
  const ca: [string, string[]][] = [
    ["kind=sale&deal=1&project=A", ma("a1", "a5", "a2", "a4", "y1", "xa", "a3")],
    ["kind=sale&deal=1&project=B", ma("b1", "b2", "xb")],
    ["kind=sale&deal=1&project=A,B", ma("a1", "a5", "b1", "a2", "b2", "a4", "y1", "xa", "xb", "a3")],
    ["kind=sale&deal=1&project=B,A,B", ma("a1", "a5", "b1", "a2", "b2", "a4", "y1", "xa", "xb", "a3")],
    ["kind=sale&deal=1&project=C", []],
    ["kind=sale&deal=1&project=D", []],
    ["kind=sale&deal=1&project=999999999", []],
    // Mã không phải số nguyên dương bị bỏ qua: như không lọc.
    ["kind=sale&deal=1&project=abc,-3,1.5", ma("a1", "z1", "a5", "b1", "a2", "b2", "a4", "y1", "xa", "xb", "a3")],
    ["kind=sale&deal=1", ma("a1", "z1", "a5", "b1", "a2", "b2", "a4", "y1", "xa", "xb", "a3")],
    ["kind=rent_lt&deal=1&project=A", ma("r1")],
    ["kind=rent_lt&deal=1&project=B", []],
  ]
  for (const [qs, mong] of ca) {
    const d = await danhSach(qs)
    assert.deepEqual(d.ids, mong, qs)
    assert.equal(d.total, mong.length, `${qs}: tổng`)
    assert.equal(d.dem, mong.length, `${qs}: số trên công tắc`)
  }
})

test("CG14-AC-2 bảy bộ lọc kết hợp với dự án, thêm ô giá + diện tích + hai dự án", async () => {
  const ca: [string, string[]][] = [
    [`kind=sale&deal=1&project=A&ward=${P2}`, ma("a2")],
    [`kind=sale&deal=1&project=A&type=${PROPERTY_TYPE.house}`, ma("a4")],
    ["kind=sale&deal=1&project=A&price_min=4000000000", ma("a5")],
    ["kind=sale&deal=1&project=A&area_min=80", ma("a5")],
    ["kind=sale&deal=1&project=A&bedrooms=3", ma("a5")],
    ["kind=sale&deal=1&project=A&has_phone=1", ma("a1", "a2", "y1", "a3")],
    ["kind=sale&deal=1&project=A&hide_suspect=1", ma("a1", "a5", "a2", "a4", "y1", "xa")],
    ["kind=sale&deal=1&project=A,B&price_max=3000000000&area_max=60", ma("a1", "b1", "a2", "b2", "a4", "y1", "xa", "xb", "a3")],
    [`kind=sale&deal=1&project=B&ward=${P2}`, []],
  ]
  for (const [qs, mong] of ca) {
    const d = await danhSach(qs)
    assert.deepEqual(d.ids, mong, qs)
    assert.equal(d.total, mong.length, `${qs}: tổng`)
    assert.equal(d.dem, mong.length, `${qs}: số trên công tắc`)
  }
})

test("CG14-AC-2 gom: người bán có tin ở hai dự án thì mỗi dự án thấy tin của chính nó; nhóm trong dự án vẫn gom", async () => {
  const a = await danhSach("kind=sale&deal=1&project=A")
  assert.ok(a.ids.includes("offer_xa") && !a.ids.includes("offer_xb"))
  const b = await danhSach("kind=sale&deal=1&project=B")
  assert.ok(b.ids.includes("offer_xb") && !b.ids.includes("offer_xa"))
  const y1 = a.rows.find((r) => r.offerId === "offer_y1")
  assert.equal(y1?.deal?.similarCount, 1)
  assert.deepEqual(y1?.deal?.similar.map((s) => s.offerId), ["offer_y2"])
  assert.equal(a.rows.find((r) => r.offerId === "offer_xa")?.deal?.similarCount, 0)
})

test("CG14-AC-3 thứ tự trong tập đã lọc: «Giá tốt nhất» và từng kiểu sắp khác", async () => {
  const ca: [string, string[]][] = [
    ["", ma("a1", "a5", "a2", "a4", "y1", "xa", "a3")],
    ["&sort=best-deal", ma("a1", "a5", "a2", "a4", "y1", "xa", "a3")],
    ["&sort=newest", ma("a1", "a2", "a4", "a5", "y1", "xa", "a3")],
    ["&sort=price-asc", ma("a1", "a2", "xa", "y1", "a4", "a5", "a3")],
    ["&sort=price-desc", ma("a5", "a4", "a1", "a2", "xa", "y1", "a3")],
    ["&sort=perm2-asc", ma("a1", "a2", "xa", "y1", "a4", "a5", "a3")],
  ]
  for (const [s, mong] of ca) assert.deepEqual((await danhSach(`kind=sale&deal=1&project=A${s}`)).ids, mong, s || "mặc định")
})

test("CG14-AC-4 chế độ thường có project bằng y hệt không có: thứ tự, tổng, HTML vùng tin", async () => {
  // Viết tay từ tập TAP (không chụp từ mã): tin bán của Thành phố Y theo «Mới nhất», 14 tin; 11 dòng giá tốt sau gom (y1/y2 một
  // nhóm); Badge «Giá tốt» trên 11 tin có tên dự án (z1 nút tên trắng, a6 không nhãn: không); «Cần xác minh» chỉ a3.
  const MOI = ma("a1", "a2", "a3", "a4", "a5", "y1", "y2", "xa", "xb", "b1", "b2", "z1", "a6", "n1")
  const GIA_TOT = ma("a1", "a2", "a3", "a4", "a5", "y1", "y2", "xa", "xb", "b1", "b2")
  for (const qs of ["kind=sale", qsDuAn("kind=sale&project=A,B")]) {
    const d = await danhSach(qs)
    assert.deepEqual(d.ids, MOI, `${qs}: thứ tự`)
    assert.equal(d.total, 14, `${qs}: tổng`)
    assert.equal(d.dem, 11, `${qs}: số công tắc`)
    const html = await trang(qs)
    assert.ok(/Chỉ căn giá tốt \((<!-- -->)?11(<!-- -->)?\)/.test(html), `${qs}: chữ công tắc`)
    for (const id of MOI) {
      assert.equal(the(html, id).includes(">Giá tốt<"), GIA_TOT.includes(id), `${qs}: Badge Giá tốt của ${id}`)
      assert.equal(the(html, id).includes(">Cần xác minh<"), id === "offer_a3", `${qs}: Badge Cần xác minh của ${id}`)
    }
  }
  for (const s of ["", "&sort=price-asc", `&ward=${P1}`]) {
    const co = await danhSach(`kind=sale&project=A${s}`)
    const khong = await danhSach(`kind=sale${s}`)
    assert.deepEqual(co.ids, khong.ids, s)
    assert.equal(co.total, khong.total, s)
  }
  const a = qsDuAn("kind=sale&project=A,B")
  const bo = (html: string) => html.replaceAll(/project=[0-9%C,]+/g, "")
  assert.equal(bo(await trang(a)), bo(await trang("kind=sale")))
  assert.deepEqual(maThe(await trang(a)), maThe(await trang("kind=sale")))
})

test("CG14-AC-5 tên nút cho mã ngoài danh sách: nút có tên trả tên, nút không tên hay không có thì không trả", async () => {
  const ten = await offers.getProjectNames([NUT.C, NUT.Z, NUT.D, NUT_TOA, "999999999", "12345678901234567890"])
  assert.deepEqual(ten, { [NUT.C]: TEN.C, [NUT.D]: TEN.D })
  assert.deepEqual(await offers.getProjectNames([]), {})
})

// ── T2: đột biến trên bản sao loader (app/tests/_cg14-mut/, tự xoá sau mỗi ca) ──────────────────────────────────────────

const DIR_SRC = join(import.meta.dirname, "../src")
const DIR_MUT = join(import.meta.dirname, "_cg14-mut")
let soBanSao = 0
/** Chép offers-public.ts, sửa một chỗ rồi nạp: import tương đối đổi sang đường tuyệt đối nên bản sao dùng chung pool. */
async function libBanSao(sua: (src: string) => string): Promise<Lib> {
  const goc = readFileSync(join(DIR_SRC, "lib/offers-public.ts"), "utf8")
  const moi = sua(goc)
  assert.notEqual(moi, goc, "đột biến không áp được")
  mkdirSync(DIR_MUT, { recursive: true })
  const tep = join(DIR_MUT, `cg14-mut-${process.pid}-${++soBanSao}.ts`)
  writeFileSync(tep, moi.replace(/(from\s+)(["'])(\.{1,2}\/[^"']+)\2/g, (_m, f: string, _q: string, rel: string) => `${f}${JSON.stringify(join(DIR_SRC, "lib", rel))}`))
  try {
    return (await import(tep)) as Lib
  } finally {
    unlinkSync(tep)
  }
}

test("CG14-AC-2 đột biến: bỏ điều kiện dự án thì danh sách lọc A lẫn tin B", async () => {
  const lib = await libBanSao((s) => s.replace("if (deal && f.projects.length) add(", "if (false && f.projects.length) add("))
  const d = await danhSach("kind=sale&deal=1&project=A", lib)
  assert.ok(d.ids.includes("offer_b1"), "đột biến bỏ điều kiện không làm ca lệch")
})

// Đặt điều kiện «sau bước gom» là đột biến tương đương ở đây: khoá gom (DEAL_GROUP) đã chứa h.nut nên nhóm không vắt qua hai dự
// án. Lỗi vị trí còn lộ ra được là câu đếm công tắc không mang điều kiện — ca này phá đúng chỗ đó.
test("CG14-AC-2 đột biến: câu đếm công tắc không mang điều kiện dự án thì số công tắc lệch tổng", async () => {
  const lib = await libBanSao((s) => s.replace("whereOf(marketId, f, true)", "whereOf(marketId, f)"))
  const d = await danhSach("kind=sale&deal=1&project=A", lib)
  assert.notEqual(d.dem, d.total, "đột biến câu đếm không làm số công tắc lệch")
})

test("CG14-AC-4 đột biến: áp điều kiện dự án ở chế độ thường thì trang thường hỏng", async () => {
  const lib = await libBanSao((s) => s.replace("if (deal && f.projects.length) add(", "if (f.projects.length) add("))
  await assert.rejects(danhSach("kind=sale&project=A", lib), /missing FROM-clause entry for table "h"/)
})

// ── T4: vùng tin rao dựng thật ───────────────────────────────────────────────────────────────────────────────────────────

test("CG14-AC-5 tiêu đề trống: một dự án ghi tên, nhiều dự án «các dự án đã chọn», không tên «dự án đã chọn»", () => {
  assert.equal(dealProjectEmptyTitle(["1"], { "1": "Dự án An" }), "Chưa có căn giá tốt ở Dự án An")
  assert.equal(dealProjectEmptyTitle(["1", "2"], { "1": "Dự án An" }), "Chưa có căn giá tốt ở các dự án đã chọn")
  assert.equal(dealProjectEmptyTitle(["1"], {}), `Chưa có căn giá tốt ở ${OFFER_PROJECT_FALLBACK}`)
  assert.equal(dealProjectEmptyTitle(["1"], { "1": "  " }), `Chưa có căn giá tốt ở ${OFFER_PROJECT_FALLBACK}`)
})

/** Chip «Dự án» của thanh lọc: nhãn trường đứng thành một nút chữ riêng. */
const coChipDuAn = (html: string) => />Dự án</.test(html)

test("CG14-AC-1 chế độ giá tốt có chip «Dự án» mang tên dự án; chế độ thường không có trường «Dự án»", async () => {
  const co = await trang(qsDuAn("kind=sale&deal=1&project=A"))
  assert.ok(coChipDuAn(co), "thiếu chip Dự án")
  assert.deepEqual(maThe(co), ma("a1", "a5", "a2", "a4", "y1", "xa", "a3"))
  assert.ok(co.includes("Chỉ căn giá tốt (<!-- -->7<!-- -->)") || co.includes("Chỉ căn giá tốt (7)"), "số công tắc theo dự án")
  assert.ok(!coChipDuAn(await trang(qsDuAn("kind=sale&project=A"))), "chế độ thường không được có chip Dự án")
})

test("CG14-AC-5 dự án rỗng sau lọc: tên dự án, nhiều dự án, mã lạ, nút không tên; nút «Xem mọi dự án»", async () => {
  const ca: [string, string][] = [
    ["kind=sale&deal=1&project=C", `Chưa có căn giá tốt ở ${TEN.C}`],
    ["kind=sale&deal=1&project=A&price_min=9000000000", `Chưa có căn giá tốt ở ${TEN.A}`],
    ["kind=sale&deal=1&project=A,B&price_min=9000000000", "Chưa có căn giá tốt ở các dự án đã chọn"],
    ["kind=sale&deal=1&project=999999999", `Chưa có căn giá tốt ở ${OFFER_PROJECT_FALLBACK}`],
    // Nút Z (không tên) vẫn có tin giá tốt z1 — chọn Z thì thấy z1 (AC-2); ô trống của nút không tên cần bộ lọc làm rỗng.
    ["kind=sale&deal=1&project=Z&price_min=9000000000", `Chưa có căn giá tốt ở ${OFFER_PROJECT_FALLBACK}`],
    ["kind=sale&deal=1&project=D", `Chưa có căn giá tốt ở ${TEN.D}`],
  ]
  for (const [qs, tieuDe] of ca) {
    const html = await trang(qsDuAn(qs))
    assert.ok(html.includes(tieuDe), `${qs}: thiếu «${tieuDe}»`)
    assert.ok(html.includes(OFFER_PROJECT_ALL), `${qs}: thiếu nút ${OFFER_PROJECT_ALL}`)
    assert.ok(!/undefined|ở\s*<\//.test(html), `${qs}: chữ trống hỏng`)
    assert.deepEqual(maThe(html), [], qs)
  }
})

test("CG14-AC-5 thị trường không có căn giá tốt: giữ trống CG7, không có «Dự án»", async () => {
  const html = await trang(qsDuAn("kind=rent_lt&deal=1&project=A"), TT2)
  // React SSR chèn <!-- --> giữa chữ tĩnh và {marketName}: bỏ dấu ngắt trước khi so nguyên câu.
  assert.ok(html.replace(/<!-- -->/g, "").includes("Chưa có căn giá tốt ở Thành phố Z"), "thiếu trống CG7")
  assert.ok(!html.includes(OFFER_PROJECT_ALL))
  assert.ok(!coChipDuAn(html))
})

test("CG14-AC-7 HTML chế độ giá tốt có lọc dự án không lộ số, khoá người bán, mã nguồn, run_id", async () => {
  for (const qs of ["kind=sale&deal=1&project=A,B", "kind=sale&deal=1&project=C", "kind=sale&project=A"]) {
    const html = await trang(qsDuAn(qs))
    for (const cam of [SDT, "seller_phone_hash", "seller_ref", "S06", "cg14-thu", "run_id", "thước"]) {
      assert.ok(!html.includes(cam), `${qs}: lộ «${cam}»`)
    }
  }
})

// ── T3: độ tin cậy trên dòng lý do (AC-6) ────────────────────────────────────────────────────────────────────────────────

type Deal = typeof import("../src/components/listing/offer-deal")
/** Ma trận viết tay n → mức (Hỏi-2: ngưỡng 20 và 50; dưới 10 không có nhãn giá tốt nên không có mức). */
const MUC: [number, string | null][] = [
  [0, null], [9, null], [10, "thấp"], [19, "thấp"], [20, "trung bình"], [49, "trung bình"], [50, "cao"], [312, "cao"],
]
/** Ô lệch của một hàm mức so với ma trận, mỗi ô nêu n. */
const lechMuc = (f: (n: number) => string | null) =>
  MUC.filter(([n, m]) => f(n) !== m).map(([n, m]) => `n=${n}: mong ${m}, ra ${f(n)}`)

test("CG14-AC-6 mức độ tin cậy theo n: biên 9/10/19/20/49/50", async () => {
  const deal: Deal = await import("../src/components/listing/offer-deal")
  assert.deepEqual(lechMuc(deal.dealConfidence), [])
  assert.equal(deal.dealConfidence(Number.NaN), null)
  const d = { n: 9, projectName: TEN.A, belowMedianPct: 12, suspect: false, median: 1, metric: "gia-m2" as const, similar: [], similarCount: 0 }
  assert.ok(!deal.dealReason(d).includes("độ tin cậy"), "n = 9 không được có vế độ tin cậy")
})

/** Bản sao offer-deal.tsx đổi một chỗ, ghi vào _cg14-mut và nạp; tự xoá. */
async function dealBanSao(sua: (s: string) => string): Promise<Deal> {
  const goc = readFileSync(join(DIR_SRC, "components/listing/offer-deal.tsx"), "utf8")
  const moi = sua(goc)
  assert.notEqual(moi, goc, "đột biến không áp được")
  mkdirSync(DIR_MUT, { recursive: true })
  const tep = join(DIR_MUT, `cg14-mut-${process.pid}-${++soBanSao}.tsx`)
  writeFileSync(tep, moi.replace(/(from\s+)(["'])(\.{1,2}\/[^"']+)\2/g, (_m, f: string, _q: string, rel: string) => `${f}${JSON.stringify(join(DIR_SRC, "components/listing", rel))}`))
  try {
    return (await import(tep)) as Deal
  } finally {
    unlinkSync(tep)
  }
}

test("CG14-AC-6 đột biến: dời ngưỡng «cao» 50 → 51 thì ô n = 50 đỏ", async () => {
  const lib = await dealBanSao((s) => s.replace("n >= m.min", "n >= (m.min === 50 ? 51 : m.min)"))
  const lech = lechMuc(lib.dealConfidence)
  assert.deepEqual(lech, ["n=50: mong cao, ra trung bình"])
})

/** Đoạn HTML của một thẻ: từ mốc data-listing-id của nó tới thẻ kế. */
function the(html: string, id: string): string {
  const dau = html.indexOf(`data-listing-id="${id}"`)
  if (dau < 0) return ""
  const ke = html.indexOf("data-listing-id=", dau + 20)
  return html.slice(dau, ke < 0 ? undefined : ke)
}

test("CG14-AC-6 thẻ và Trang tin: dòng lý do mang vế độ tin cậy đúng n, chữ trung tính; tin không giá tốt không có vế", async () => {
  // Mỗi tin một giá, một người bán riêng: không gom vào nhau.
  const tap: Tin[] = [
    ...[10, 19, 20, 49, 50, 312].map((n, i): Tin => ({
      id: `offer_m${n}`, nut: "A", pct: 12 + i, n,
      over: { price_vnd: 2_000_000_000 + i * 100_000_000, seller_phone_hash: `hm${n}` },
    })),
    { id: "offer_mk", nut: "A", pct: 8, n: 60, nhan: null },
    { id: "offer_n1" },
  ]
  const body = await import("../src/components/listing/offer-body")
  try {
    await nap(tap)
    // Viết tay: «So với {n} căn ở {dự án} · thấp hơn trung vị {X}% · độ tin cậy {mức}».
    const mong: Record<string, string> = {
      offer_m10: `So với 10 căn ở ${TEN.A} · thấp hơn trung vị 12,0% · độ tin cậy thấp`,
      offer_m19: `So với 19 căn ở ${TEN.A} · thấp hơn trung vị 13,0% · độ tin cậy thấp`,
      offer_m20: `So với 20 căn ở ${TEN.A} · thấp hơn trung vị 14,0% · độ tin cậy trung bình`,
      offer_m49: `So với 49 căn ở ${TEN.A} · thấp hơn trung vị 15,0% · độ tin cậy trung bình`,
      offer_m50: `So với 50 căn ở ${TEN.A} · thấp hơn trung vị 16,0% · độ tin cậy cao`,
      offer_m312: `So với 312 căn ở ${TEN.A} · thấp hơn trung vị 17,0% · độ tin cậy cao`,
    }
    const ds = await trang("kind=sale&deal=1")
    const thuong = await trang("kind=sale")
    for (const [id, cau] of Object.entries(mong)) {
      const dong = `<p class="text-muted-foreground text-sm">${cau}</p>`
      assert.ok(the(ds, id).includes(dong), `${id}: thẻ giá tốt thiếu «${cau}»`)
      assert.ok(the(thuong, id).includes(dong), `${id}: thẻ chế độ thường thiếu «${cau}»`)
      const d = await offers.getPublicOffer(id)
      assert.ok(d, id)
      assert.ok(ve(createElement(body.OfferBody, { offer: d! })).includes(dong), `${id}: Trang tin thiếu «${cau}»`)
      // Chữ trung tính: không Badge, không lớp màu trạng thái trên phần tử mang vế.
      for (const html of [the(ds, id)]) {
        const p = html.slice(html.lastIndexOf("<", html.indexOf(cau)), html.indexOf(cau))
        assert.ok(!/badge|success|warning|destructive/.test(p), `${id}: vế độ tin cậy nằm trong phần tử có màu trạng thái: ${p}`)
      }
    }
    for (const id of ["offer_mk", "offer_n1"]) {
      assert.ok(!the(thuong, id).includes("độ tin cậy"), `${id}: thẻ tin không giá tốt có vế độ tin cậy`)
      const d = await offers.getPublicOffer(id)
      assert.ok(!ve(createElement(body.OfferBody, { offer: d! })).includes("độ tin cậy"), `${id}: Trang tin không giá tốt có vế độ tin cậy`)
    }
  } finally {
    await nap(TAP)
  }
})

test("CG14-AC-6 lời giải thích «Giá tốt» và Phương pháp #gia-tot nói độ tin cậy theo số căn đem so", async () => {
  const { OFFER_LABEL_HELP } = await import("../src/components/listing/offer-label-help")
  const { OFFER_LABELS } = await import("../src/components/marketing/methodology-definitions")
  const cau = /Độ tin cậy theo số căn đem so|“độ tin cậy” theo số căn đem so/
  assert.match(OFFER_LABEL_HELP.deal.body, cau)
  for (const s of ["20 căn", "50 căn", "thấp", "trung bình", "cao"]) assert.ok(OFFER_LABEL_HELP.deal.body.includes(s), s)
  const muc = OFFER_LABELS.find((d) => d.id === "gia-tot")
  assert.ok(muc && cau.test(String(muc.answer)), "Phương pháp #gia-tot thiếu câu độ tin cậy")
  for (const s of ["20 căn", "50 căn", "ba mức"]) assert.ok(String(muc!.answer).includes(s), s)
})

// ── Bù phép đo sau lượt tự soát (CG14 S3) ──────────────────────────────────────────────────────────────────────────────────

test("CG14-AC-1 lựa chọn «Dự án» gửi xuống trình duyệt: hai dự án, «{N} căn giá tốt»; chế độ thường không có trường", async () => {
  const { offerFields } = await import("../src/components/listing/offers-explorer")
  const { offerProjectCountText } = await import("../src/lib/offers-filters")
  assert.equal(offerProjectCountText(8), "8 căn giá tốt")
  const el = (await vung("kind=sale&deal=1")) as { props: { projects: unknown[] } }
  assert.deepEqual(el.props.projects, [{ id: NUT.A, name: TEN.A, n: 8 }, { id: NUT.B, name: TEN.B, n: 3 }])
  const truong = offerFields([], KIND.sale, el.props.projects as never).find((f) => f.id === "project")
  assert.deepEqual((truong as { options?: unknown[] } | undefined)?.options,
    [{ value: NUT.A, label: TEN.A, description: "8 căn giá tốt" }, { value: NUT.B, label: TEN.B, description: "3 căn giá tốt" }])
  // Chế độ thường: vùng không gửi lựa chọn nào, thanh lọc không có trường «Dự án».
  const thuong = (await vung(qsDuAn("kind=sale&project=A"))) as { props: { projects: unknown[] } }
  assert.deepEqual(thuong.props.projects, [])
  assert.equal(offerFields([], KIND.sale, []).some((f) => f.id === "project"), false)
})

test("CG14-AC-1 đột biến: bỏ điều kiện tên nút thì nút không tên vào danh sách", async () => {
  const lib = await libBanSao((s) => s.replace("AND NULLIF(btrim(pn.name), '') IS NOT NULL\n", "\n"))
  const ids = (await lib.getOfferDealProjects(TT, KIND.sale)).map((p) => p.id)
  assert.ok(ids.includes(NUT.Z), `đột biến bỏ điều kiện tên mà nút không tên ${NUT.Z} vẫn vắng: ${ids.join(",")}`)
})

test("CG14-AC-2 đột biến: lệch chỉ số tham số dự án thì ô giá + diện tích + hai dự án hỏng", async () => {
  const lib = await libBanSao((s) => s.replace("`h.nut = ANY($${n}::text[])`", "`h.nut = ANY($${n - 1}::text[])`"))
  const qs = "kind=sale&deal=1&project=A,B&price_max=3000000000&area_max=60"
  const kq = await danhSach(qs, lib).then((d) => d.ids.join(","), (e: Error) => `lỗi: ${e.message}`)
  assert.notEqual(kq, ma("a1", "b1", "a2", "b2", "a4", "y1", "xa", "xb", "a3").join(","), `đột biến lệch tham số mà ô ${qs} vẫn đúng`)
})

/** Tập riêng của AC-3 (dự án A): k1, k2 cùng mức 20% (k2 mới hơn, mã lớn hơn); k3 giá thấp nhất mà giá/m² cao nhất; k4 cần xác minh. */
const TAP_SAP: Tin[] = [
  { id: "offer_k2", nut: "A", pct: 20, over: { seller_phone_hash: "hash-cg14-k2" } },
  { id: "offer_k1", nut: "A", pct: 20, over: { seller_phone_hash: "hash-cg14-k1" } },
  { id: "offer_k3", nut: "A", pct: 25, over: { seller_phone_hash: "hash-cg14-k3", price_vnd: 1_500_000_000, area_m2: 20, price_perm2: 75_000_000 } },
  { id: "offer_k5", nut: "A", pct: 30, over: { seller_phone_hash: "hash-cg14-k5", price_vnd: 3_000_000_000, area_m2: 100, price_perm2: 30_000_000 } },
  { id: "offer_k4", nut: "A", pct: 40, over: { seller_phone_hash: "hash-cg14-k4" } },
]
const SAP: [string, string[]][] = [
  ["", ma("k5", "k3", "k1", "k2", "k4")],
  ["&sort=best-deal", ma("k5", "k3", "k1", "k2", "k4")],
  ["&sort=newest", ma("k2", "k1", "k3", "k5", "k4")],
  ["&sort=price-asc", ma("k3", "k1", "k2", "k5", "k4")],
  ["&sort=price-desc", ma("k5", "k1", "k2", "k3", "k4")],
  ["&sort=perm2-asc", ma("k5", "k1", "k2", "k3", "k4")],
]
const lechSap = async (lib: Lib = offers) => {
  const lech: string[] = []
  for (const [s, mong] of SAP) {
    const ids = (await danhSach(`kind=sale&deal=1&project=A${s}`, lib)).ids
    if (ids.join() !== mong.join()) lech.push(`${s || "mặc định"}: ${ids.join(",")}`)
  }
  return lech
}

test("CG14-AC-3 cùng mức thì mã tăng dần; giá và giá/m² sắp khác nhau; đột biến đảo chiều mức thì «Giá tốt nhất» đỏ", async () => {
  try {
    await nap(TAP_SAP)
    assert.deepEqual(await lechSap(), [])
    const dao = await libBanSao((s) => s.replace('"best-deal": "o.duoi_trung_vi_pct DESC, o.offer_id"', '"best-deal": "o.duoi_trung_vi_pct ASC, o.offer_id"'))
    const lech = await lechSap(dao)
    assert.ok(lech.some((x) => x.startsWith("mặc định")) && lech.some((x) => x.startsWith("&sort=best-deal")), `đột biến đảo chiều mức không làm ô đỏ: ${lech.join(" | ")}`)
  } finally {
    await nap(TAP)
  }
})

/** Câu dò chuỗi hỏng của trạng thái trống AC-5 — một chỗ cho ca thật và đối chứng. */
const CHU_HONG = /undefined|ở\s*<\//
test("CG14-AC-5 đối chứng: câu dò bắt chuỗi hỏng; dự án có tin không có chữ trống; nút «Xem mọi dự án» bỏ project", async () => {
  assert.ok(CHU_HONG.test("Chưa có căn giá tốt ở </div>") && CHU_HONG.test("ở undefined"), "câu dò chuỗi hỏng mù")
  const co = await trang(qsDuAn("kind=sale&deal=1&project=A"))
  assert.ok(!co.includes("Chưa có căn giá tốt ở"), "dự án có tin mà hiện chữ trống")
  // Nút gọi queryFromOfferFilters({ ...filters, projects: [] }) (allProjects, offers-explorer.tsx): cây chip sau bấm không có project.
  const f = parseOfferFilters(new URLSearchParams(qsDuAn("kind=sale&deal=1&project=A,B&ward=w1")))
  const p = paramsFromOfferQuery(queryFromOfferFilters({ ...f, projects: [] }), f.kind)
  assert.equal(p.project, undefined)
  assert.equal(p.ward, "w1")
})

test("CG14-AC-7 Bán, Cho thuê, Trang tin và dữ liệu gửi xuống không lộ SĐT, băm, tài khoản, tên nguồn, run_id; chữ không có «thước»", async () => {
  await admin.query(`CREATE TABLE IF NOT EXISTS "${S}".source_registry (LIKE public.source_registry INCLUDING DEFAULTS)`)
  await admin.query(`DELETE FROM "${S}".source_registry`)
  await admin.query(`INSERT INTO "${S}".source_registry (code, real_name, label_vi) VALUES ('S06', $1, 'nguồn thử')`, [NGUON_THAT])
  const { OFFER_LABEL_HELP } = await import("../src/components/listing/offer-label-help")
  const { OFFER_LABELS } = await import("../src/components/marketing/methodology-definitions")
  const body = await import("../src/components/listing/offer-body")
  try {
    await admin.query(`UPDATE "${S}".sale_offers SET seller_name = $1, street_raw = $2 WHERE offer_id = 'offer_a1'`, [NGUON_THAT, `12 Phố ${NGUON_THAT}`])
    // Đối chứng dương: mọi giá trị dò có trong DB lượt.
    const { rows } = await admin.query(`SELECT
        (SELECT count(*) FROM "${S}".sale_offers WHERE seller_phone = $1)::int AS sdt,
        (SELECT count(*) FROM "${S}".sale_offers WHERE seller_ref = $2)::int AS ref,
        (SELECT count(*) FROM "${S}".sale_offers WHERE seller_phone_hash IN ($3, $4))::int AS bam,
        (SELECT count(*) FROM "${S}".sale_offers WHERE seller_name = $5)::int AS ten`, [SDT, REF, HASH_Y, HASH_X, NGUON_THAT])
    assert.deepEqual(rows[0], { sdt: 6, ref: 1, bam: 4, ten: 1 }, "đối chứng dương: giá trị dò phải có trong DB")
    const man: [string, string][] = []
    for (const qs of ["kind=sale", "kind=sale&deal=1", "kind=sale&deal=1&project=A,B", "kind=sale&deal=1&project=C", "kind=sale&project=A",
      "kind=rent_lt", "kind=rent_lt&deal=1", "kind=rent_lt&deal=1&project=A"]) {
      const q = qsDuAn(qs)
      man.push([q, await trang(q)])
      man.push([`${q} (props)`, JSON.stringify((await vung(q) as { props: unknown }).props)])
    }
    for (const id of ["offer_a1", "offer_y1", "offer_r1"]) {
      const d = await offers.getPublicOffer(id)
      man.push([`Trang tin ${id}`, ve(createElement(body.OfferBody, { offer: d! }))])
      man.push([`Trang tin ${id} (dữ liệu)`, JSON.stringify(d)])
    }
    const so = SDT.replace("+84", "0")
    for (const [ten, h] of man) {
      for (const [k, v] of [["SĐT", SDT], ["SĐT nội địa", so], ["băm", HASH_Y], ["băm", HASH_X], ["tài khoản", REF], ["run_id", "cg14-thu"], ["tên nguồn", NGUON_THAT]]) {
        assert.ok(!h.includes(v), `${ten}: lộ ${k}`)
      }
      assert.ok(!/\bS0\d\b/.test(h), `${ten}: lộ mã nguồn`)
      assert.ok(!h.includes("thước"), `${ten}: chữ «thước»`)
    }
    for (const chu of [JSON.stringify(OFFER_LABEL_HELP), JSON.stringify(OFFER_LABELS)]) assert.ok(!chu.includes("thước"), "lời giải thích có chữ «thước»")
  } finally {
    await admin.query(`DROP TABLE IF EXISTS "${S}".source_registry`)
    await nap(TAP)
  }
})
