// can-gia-tot-invest.test.tsx — hồ sơ can-gia-tot-tren-invest (CG7). Mỗi ca mang tiền tố «CG7-AC-<n> ».
// Chạy trên lược đồ tạm của DB riêng lượt (db/db-thu.sh oneinvest_suite_cg7 --chay): bảng dựng bằng LIKE từ lược đồ thật
// (khuôn bảng hạng là khuôn bên ghi CG10 đã áp, không chép tay); dòng hạng chèn thẳng để ghim từng ô ma trận. Đường bên ghi thật
// → loader đo ở E10/E18 trên bản chép máy thu. Tên, số, dự án đều giả; không tên nguồn thật.
import assert from "node:assert/strict"
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { after, before, test } from "node:test"
import pg from "pg"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime"

import { toggleDealQuery } from "../src/components/listing/offer-filter-query"
import { parseOfferFilters, type PublicOffer } from "../src/lib/offers-filters"
import { KIND, PROPERTY_TYPE } from "../src/lib/vocab.generated"

const GOC = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const S = `cg7_${process.pid}`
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
let body: typeof import("../src/components/listing/offer-body")
let pool: typeof import("../src/lib/db").pool

const TT = "vn-cgx"
const P1 = `${TT}-p1`
const P2 = `${TT}-p2`
const DU_AN = "Dự án Thử"
let nutDuAn = ""
let nutKhongTen = ""
let nutDuAn2 = ""

before(async () => {
  await admin.connect()
  await admin.query(`CREATE SCHEMA "${S}"`)
  for (const t of ["areas", "sale_offers", "offer_price_rank", "asset_nodes"]) {
    await admin.query(`CREATE TABLE "${S}".${t} (LIKE public.${t} INCLUDING DEFAULTS)`)
  }
  await admin.query(`INSERT INTO "${S}".areas (id, region_type, name, country_code, parent_id) VALUES
    ('${TT}', 'market', 'Thành phố X', 'vn', NULL), ('${P1}', 'submarket', 'Phường Một', 'vn', '${TT}'),
    ('${P2}', 'submarket', 'Phường Hai', 'vn', '${TT}')`)
  const nut = async (name: string) =>
    String((await admin.query(`INSERT INTO "${S}".asset_nodes (node_type, name, slug) VALUES ('project', $1, $2) RETURNING id`,
      [name, `cg7-${process.pid}-${Math.random().toString(36).slice(2, 8)}`])).rows[0].id)
  nutDuAn = await nut(DU_AN)
  nutKhongTen = await nut("  ")
  nutDuAn2 = await nut("Dự án Hai")
  offers = await import("../src/lib/offers-public")
  region = await import("../src/components/listing/offers-region")
  body = await import("../src/components/listing/offer-body")
  pool = (await import("../src/lib/db")).pool
})

after(async () => {
  await pool?.end().catch(() => {})
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`)
  await admin.end()
})

type Hang = { cap?: "du_an" | "phuong"; nhan?: string | null; pct?: number; n?: number; nut?: string; suspect?: boolean }
type Tin = { id: string; over?: Record<string, unknown>; hang?: Hang | null }

const HOM_QUA = () => new Date(Date.now() - 86_400_000).toISOString()
async function nap(tins: Tin[]) {
  await admin.query(`DELETE FROM "${S}".sale_offers`)
  await admin.query(`DELETE FROM "${S}".offer_price_rank`)
  for (const [i, t] of tins.entries()) {
    const r: Record<string, unknown> = {
      offer_id: t.id, kind: KIND.sale, property_type: PROPERTY_TYPE.apartment, price_vnd: 2_000_000_000, area_m2: 50,
      price_perm2: 40_000_000, bedrooms: 2, area_id: P1, source: "S06", first_seen: HOM_QUA(),
      // last_seen giảm dần theo thứ tự chèn: chế độ thường (mới nhất) giữ đúng thứ tự viết tay.
      last_seen: new Date(Date.now() - 3_600_000 - i * 60_000).toISOString(), ...t.over,
    }
    const k = Object.keys(r)
    await admin.query(`INSERT INTO "${S}".sale_offers (${k.map((c) => `"${c}"`).join(",")}) VALUES (${k.map((_, j) => `$${j + 1}`).join(",")})`,
      k.map((c) => r[c]))
    if (!t.hang) continue
    const h = t.hang
    const pct = h.pct ?? 12
    await admin.query(
      `INSERT INTO "${S}".offer_price_rank (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, n, trung_vi, p20,
         hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, run_id)
       VALUES ($1, $2, 'apartment', 2, 'gia-m2', 1, $3, $4, $5, 45000000, 40000000, 10, $6, $7, $8, 'cg7-thu')`,
      [t.id, r.kind, h.cap ?? "du_an", h.nut === "@du_an" ? nutDuAn : h.nut === "@du_an2" ? nutDuAn2 : h.nut ?? (h.cap === "phuong" ? P1 : nutDuAn), h.n ?? 14, pct,
        h.nhan === undefined ? (h.cap === "phuong" ? "re-trong-phuong" : "gia-tot") : h.nhan, h.suspect ?? pct > 35])
  }
}

const ROUTER = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} }
const ve = (el: unknown, qs = "") => renderToString(createElement(AppRouterContext.Provider, { value: ROUTER as never },
  createElement(PathnameContext.Provider, { value: `/vn/${TT}/listings/sale` },
    createElement(SearchParamsContext.Provider, { value: new URLSearchParams(qs) as never }, el as never))))
/** HTML dựng thật của vùng tin rao (chế độ theo query). */
async function trang(qs: string, mod: typeof region = region) {
  const el = await mod.OffersRegion({
    marketId: TT, marketName: "Thành phố X", marketPath: `/vn/${TT}`, kind: qs.includes("kind=rent_lt") ? KIND.rent_lt : KIND.sale,
    filters: parseOfferFilters(new URLSearchParams(qs)),
  })
  return ve(el, qs)
}
/** Đoạn HTML của một thẻ: từ mốc data-listing-id của nó tới thẻ kế. */
function the(html: string, id: string): string {
  const dau = html.indexOf(`data-listing-id="${id}"`)
  if (dau < 0) return ""
  const ke = html.indexOf("data-listing-id=", dau + 20)
  return html.slice(dau, ke < 0 ? undefined : ke)
}
const maThe = (html: string) => [...html.matchAll(/data-listing-id="([^"]+)"/g)].map((m) => m[1])
const lyDo = (n: number, pct: string) => `So với ${n} căn ở ${DU_AN} · thấp hơn trung vị ${pct}`

/**
 * Bản đột biến ghi ra app/tests/_cg7-mut/ (NGOÀI app/src — CG7b: ghi vào app/src làm test khác đang quét cây gặp ENOENT).
 * Import tương đối của bản gốc viết lại thành đường tuyệt đối về đúng tệp gốc, nên bản sao dùng chung module (db, pool) với
 * mã thật như khi nằm cạnh nó.
 */
const DIR_SRC = join(import.meta.dirname, "../src")
const DIR_MUT = join(import.meta.dirname, "_cg7-mut")
function banSao(ten: string, noiDung: string, dirGoc: string): string {
  mkdirSync(DIR_MUT, { recursive: true })
  const tep = join(DIR_MUT, ten)
  writeFileSync(tep, noiDung.replace(/(from\s+)(["'])(\.{1,2}\/[^"']+)\2/g, (_m, f: string, _q: string, rel: string) => `${f}${JSON.stringify(join(dirGoc, rel))}`))
  return tep
}

/** Chép offers-public.ts, sửa một chỗ rồi nạp cùng vùng: phá vật thật trong bản sao, không đụng mã thật. */
let soBanSao = 0
async function vungBanSao(sua: (src: string) => string): Promise<typeof region> {
  const goc = readFileSync(join(DIR_SRC, "lib/offers-public.ts"), "utf8")
  const moi = sua(goc)
  assert.notEqual(moi, goc, "đột biến không áp được")
  const n = `${process.pid}-${++soBanSao}`
  const tepLib = banSao(`cg7-mut-${n}-lib.ts`, moi, join(DIR_SRC, "lib"))
  const vung = readFileSync(join(DIR_SRC, "components/listing/offers-region.tsx"), "utf8")
  const vungMoi = vung.replace(/(["'])@\/lib\/offers-public\1/g, JSON.stringify(tepLib))
  assert.notEqual(vungMoi, vung, "vùng không import offers-public")
  const tepVung = banSao(`cg7-mut-${n}-vung.tsx`, vungMoi, join(DIR_SRC, "components/listing"))
  try {
    return (await import(tepVung)) as typeof region
  } finally {
    unlinkSync(tepLib)
    unlinkSync(tepVung)
  }
}

// ---- AC-1: nhãn theo ô ----
const TAP_AC1: Tin[] = [
  { id: "offer_gt12", hang: { pct: 12 } },
  { id: "offer_gt40", hang: { pct: 40 } },
  { id: "offer_gt55", hang: { pct: 55 } },
  { id: "offer_da_khong_nhan", hang: { nhan: null, pct: 3 } },
  { id: "offer_phuong_re", hang: { cap: "phuong", pct: 20 } },
  { id: "offer_phuong_khong", hang: { cap: "phuong", nhan: null, pct: 2 } },
  // Dòng cấp phường mang nhãn gia-tot và nút có tên: chỉ điều kiện cap giữ nó ngoài tập (ô ghim cho đột biến bỏ cap).
  { id: "offer_phuong_gt", hang: { cap: "phuong", nhan: "gia-tot", pct: 12, nut: "@du_an" } },
  { id: "offer_khong_hang" },
  { id: "offer_s03_gt", over: { source: "S03" }, hang: { pct: 12 } },
  { id: "offer_thue_gt", over: { kind: KIND.rent_lt, price_vnd: 15_000_000, price_perm2: 300_000 }, hang: { pct: 12 } },
]
const THU_TU_THUONG = TAP_AC1.filter((t) => !t.over?.kind).map((t) => t.id)

test("CG7-AC-1 nhãn Giá tốt và dòng lý do đúng ô; chế độ thường giữ thứ tự, tổng", async () => {
  await nap(TAP_AC1)
  const html = await trang("kind=sale") + await trang("kind=rent_lt")
  const dat = { offer_gt12: "12,0%", offer_gt40: "40,0%", offer_s03_gt: "12,0%", offer_thue_gt: "12,0%" } as Record<string, string>
  for (const t of TAP_AC1) {
    const h = the(html, t.id)
    assert.ok(h, `${t.id}: không có thẻ`)
    if (dat[t.id]) {
      assert.ok(h.includes(">Giá tốt<"), `${t.id}: thiếu Badge Giá tốt`)
      assert.ok(h.includes(lyDo(14, dat[t.id])), `${t.id}: thiếu dòng lý do`)
      assert.ok(h.includes(">Chưa xác minh<"), `${t.id}: thiếu Chưa xác minh`)
    } else {
      assert.ok(!h.includes(">Giá tốt<"), `${t.id}: không được có Badge Giá tốt`)
      assert.ok(!h.includes("thấp hơn trung vị"), `${t.id}: không được có dòng lý do`)
    }
  }
  const thuong = await trang("kind=sale")
  assert.deepEqual(maThe(thuong), THU_TU_THUONG, "thứ tự chế độ thường lệch")
  const { total } = await offers.getPublicOffers(TT, parseOfferFilters(new URLSearchParams("kind=sale")), true)
  assert.equal(total, THU_TU_THUONG.length)
})

test("CG7-AC-1 đột biến: bỏ cap = 'du_an' hay bỏ trần 50% thì ca đỏ, nêu mã tin lệch", async () => {
  await nap(TAP_AC1)
  const boCap = await vungBanSao((s) => s.replace("ON h.offer_id = o.offer_id AND h.cap = 'du_an' AND", "ON h.offer_id = o.offer_id AND"))
  assert.ok(the(await trang("kind=sale", boCap), "offer_phuong_gt").includes(">Giá tốt<"), "đột biến bỏ cap không làm offer_phuong_gt lệch")
  const boTran = await vungBanSao((s) => s.replace("AND h.duoi_trung_vi_pct <= ${OFFER_DEAL_MAX_PCT}", ""))
  assert.ok(the(await trang("kind=sale", boTran), "offer_gt55").includes(">Giá tốt<"), "đột biến bỏ trần không làm offer_gt55 lệch")
})

// ---- AC-11: tên dự án ----
const TAP_AC11: Tin[] = [
  { id: "offer_ten_gt", hang: { pct: 12 } },
  { id: "offer_ten_khong_nhan", hang: { nhan: null, pct: 2 } },
  { id: "offer_ten_nut_rong", hang: { nhan: null, pct: 2, nut: "" } },
  { id: "offer_ten_phuong", hang: { cap: "phuong", pct: 20 } },
  { id: "offer_ten_khong_hang" },
  { id: "offer_ten_s03", over: { source: "S03" }, hang: { nhan: null, pct: 1 } },
]
const CO_TEN = new Set(["offer_ten_gt", "offer_ten_khong_nhan", "offer_ten_s03"])

test("CG7-AC-11 tên dự án đứng trước phường ở thẻ (thường, deal) và Trang tin; không đoán", async () => {
  TAP_AC11[2].hang!.nut = nutKhongTen
  await nap(TAP_AC11)
  const thuong = await trang("kind=sale")
  const deal = await trang("kind=sale&deal=1")
  for (const t of TAP_AC11) {
    const h = the(thuong, t.id)
    const coTen = h.includes(`${DU_AN} · `)
    assert.equal(coTen, CO_TEN.has(t.id), `${t.id}: tên dự án trên thẻ thường ${coTen ? "thừa" : "thiếu"}`)
    if (CO_TEN.has(t.id)) assert.ok(h.indexOf(`${DU_AN} · `) < h.indexOf("Phường Một"), `${t.id}: tên dự án phải đứng trước phường`)
    const d = await offers.getPublicOffer(t.id)
    assert.ok(d, `${t.id}: Trang tin không dựng`)
    const html = ve(createElement(body.OfferBody, { offer: d! }))
    assert.equal(html.includes(`>${DU_AN}<`), CO_TEN.has(t.id), `${t.id}: tên dự án trên Trang tin lệch`)
  }
  assert.ok(the(deal, "offer_ten_gt").includes(`${DU_AN} · `), "offer_ten_gt: chế độ deal thiếu tên dự án")
  assert.deepEqual(maThe(thuong), TAP_AC11.map((t) => t.id), "thứ tự chế độ thường lệch")
})

test("CG7-AC-11 API danh sách không mang tên dự án, nhãn giá tốt (trường của TR1 giữ nguyên)", async () => {
  await nap(TAP_AC11.slice(0, 1))
  const { rows } = await offers.getPublicOffers(TT, parseOfferFilters(new URLSearchParams("kind=sale")))
  const r = rows[0] as PublicOffer
  assert.ok(!("projectName" in r) && !("deal" in r), `trường thừa: ${Object.keys(r).join(",")}`)
})

test("CG7-AC-11 đột biến: bỏ cap = 'du_an' khỏi phép nối tên thì tin chỉ có dòng phường mang tên, ca đỏ", async () => {
  await nap([{ id: "offer_ten_phuong", hang: { cap: "phuong", pct: 20, nut: nutDuAn } }])
  const mut = await vungBanSao((s) => s.replace("hp.offer_id = o.offer_id AND hp.cap = 'du_an'", "hp.offer_id = o.offer_id"))
  assert.ok(the(await trang("kind=sale", mut), "offer_ten_phuong").includes(`${DU_AN} · `), "đột biến không làm offer_ten_phuong lệch")
  assert.ok(!the(await trang("kind=sale"), "offer_ten_phuong").includes(`${DU_AN} · `), "bản thật: offer_ten_phuong không được mang tên")
})

// ---- AC-2, AC-3, AC-4: chế độ giá tốt ----
const ds = async (qs: string) => (await offers.getPublicOffers(TT, parseOfferFilters(new URLSearchParams(qs)), true))
const ma = async (qs: string) => (await ds(qs)).rows.map((r) => r.offerId)
const soCongTac = (html: string) => {
  const m = html.match(/Chỉ căn giá tốt \((?:<!-- -->)?([\d.]+)(?:<!-- -->)?\)/)
  return m ? Number(m[1].replace(/\./g, "")) : null
}
const VAO = { area_id: P2, property_type: PROPERTY_TYPE.house, price_vnd: 3_000_000_000, area_m2: 80, bedrooms: 3, seller_phone: "+84912000009" }
const LOAI = { area_id: P1, property_type: PROPERTY_TYPE.apartment, price_vnd: 1_000_000_000, area_m2: 30, bedrooms: 1 }
const TAP_AC2: Tin[] = [
  { id: "offer_d_vao", over: VAO, hang: { pct: 20 } },
  { id: "offer_d_loai", over: LOAI, hang: { pct: 10 } },
  { id: "offer_t_vao", over: VAO },
  { id: "offer_t_loai", over: LOAI },
]
const LOC: [string, string][] = [
  ["", "không lọc"], [`ward=${P2}`, "phường"], [`type=${PROPERTY_TYPE.house}`, "loại hình"], ["price_min=2000000000", "giá"],
  ["area_min=60", "diện tích"], ["bedrooms=2", "phòng ngủ"], ["has_phone=1", "có SĐT"],
]

test("CG7-AC-2 ma trận deal × bộ lọc: tập mã và số trên công tắc mỗi ô", async () => {
  await nap(TAP_AC2)
  let o = 0
  for (const [loc, ten] of LOC) {
    const kyVongDeal = loc ? ["offer_d_vao"] : ["offer_d_vao", "offer_d_loai"]
    const kyVongThuong = (loc ? ["offer_d_vao", "offer_t_vao"] : TAP_AC2.map((t) => t.id))
    for (const deal of ["deal=1", "deal=0", "deal=true", "deal="]) {
      const qs = `kind=sale&${deal}${loc ? `&${loc}` : ""}`
      const html = await trang(qs)
      assert.equal(soCongTac(html), kyVongDeal.length, `${ten} × ${deal}: số trên công tắc lệch`)
      if (deal === "deal=1") {
        assert.deepEqual(await ma(qs), kyVongDeal, `${ten} × ${deal}: tập mã lệch`)
        assert.equal((await ds(qs)).total, kyVongDeal.length, `${ten} × ${deal}: tổng lệch`)
      } else {
        assert.deepEqual((await ma(qs)).sort(), [...kyVongThuong].sort(), `${ten} × ${deal}: giá trị khác 1 phải là chế độ thường`)
      }
      o++
    }
  }
  assert.equal(o, 28)
})

test("CG7-AC-2 bật, tắt về trang 1; tắt bỏ ẩn tin và kiểu sắp Giá tốt nhất, giữ kiểu sắp khác", () => {
  const q = (s: string) => new URLSearchParams(s)
  assert.equal(toggleDealQuery(q("kind=sale&page=3"), "deal", true).toString(), "kind=sale&deal=1")
  assert.equal(toggleDealQuery(q("deal=1&hide_suspect=1&sort=best-deal&page=2"), "deal", false).toString(), "")
  assert.equal(toggleDealQuery(q("deal=1&sort=price-asc&page=2"), "deal", false).toString(), "sort=price-asc")
  assert.equal(toggleDealQuery(q("deal=1&page=4"), "hide_suspect", true).toString(), "deal=1&hide_suspect=1")
  assert.equal(toggleDealQuery(q("deal=1&hide_suspect=1&page=4"), "hide_suspect", false).toString(), "deal=1")
})

test("CG7-AC-2 số trên công tắc đếm toàn tập, không riêng trang; đột biến đếm trong trang đỏ", async () => {
  await nap(Array.from({ length: 30 }, (_, i) => ({ id: `offer_n${String(i).padStart(2, "0")}`, hang: { pct: 10 + (i % 20) } })))
  assert.equal(soCongTac(await trang("kind=sale&deal=1")), 30)
  const r = await ds("kind=sale&deal=1")
  assert.equal(r.rows.length, 24)
  assert.equal(r.total, 30)
  const mut = await vungBanSao((s) => s.replace("SELECT count(*)::int AS n FROM nhom WHERE rn = 1", "SELECT count(*)::int AS n FROM (SELECT 1 FROM nhom WHERE rn = 1 LIMIT ${f.limit}) x"))
  assert.equal(soCongTac(await trang("kind=sale&deal=1", mut)), 24, "đột biến đếm trong trang không làm số lệch")
})

// 5 tin dưới 35% (hai tin cùng 20%), 3 tin Cần xác minh; giá khác nhau để mọi kiểu sắp có nghĩa.
const TAP_AC3: Tin[] = [
  ["offer_a30", 30, 1.2], ["offer_c20", 20, 2.5], ["offer_b20", 20, 1.8], ["offer_d10", 10, 3.1], ["offer_e06", 6, 0.9],
  ["offer_x45", 45, 0.6], ["offer_y40", 40, 2.9], ["offer_z36", 36, 1.4],
].map(([id, pct, ty]) => ({ id: id as string, over: { price_vnd: (ty as number) * 1e9, price_perm2: (ty as number) * 2e7 }, hang: { pct: pct as number } }))
const NGHI = new Set(["offer_x45", "offer_y40", "offer_z36"])

test("CG7-AC-3 tin Cần xác minh đứng sau mọi tin khác ở mọi kiểu sắp; mặc định mức giảm dần, cùng mức mã tăng", async () => {
  await nap(TAP_AC3)
  assert.deepEqual(await ma("kind=sale&deal=1"),
    ["offer_a30", "offer_b20", "offer_c20", "offer_d10", "offer_e06", "offer_x45", "offer_y40", "offer_z36"], "thứ tự mặc định lệch")
  for (const sort of ["newest", "price-asc", "price-desc", "perm2-asc"]) {
    const m = await ma(`kind=sale&deal=1&sort=${sort}`)
    const dauNghi = m.findIndex((x) => NGHI.has(x))
    assert.ok(dauNghi === 5 && m.slice(5).every((x) => NGHI.has(x)), `${sort}: tin Cần xác minh lẫn vào trước: ${m.join(",")}`)
  }
  const html = await trang("kind=sale&deal=1")
  for (const t of TAP_AC3) {
    assert.equal(the(html, t.id).includes(">Cần xác minh<"), NGHI.has(t.id), `${t.id}: Badge Cần xác minh lệch`)
  }
})

test("CG7-AC-3 đột biến đảo ưu tiên Cần xác minh thì thứ tự đỏ, nêu mã đầu lệch", async () => {
  await nap(TAP_AC3)
  const mut = await vungBanSao((s) => s.replace("ORDER BY o.can_xac_minh, ${ORDER[f.sort]}", "ORDER BY NOT o.can_xac_minh, ${ORDER[f.sort]}")
    .replace("? `h.can_xac_minh, ${ORDER", "? `NOT h.can_xac_minh, ${ORDER"))
  const html = await trang("kind=sale&deal=1", mut)
  assert.equal(maThe(html)[0], "offer_x45", "đột biến không đưa tin Cần xác minh lên đầu")
})

test("CG7-AC-4 Ẩn tin cần xác minh: bớt đúng 3 tin, số trên công tắc giảm; không deal thì không tác dụng", async () => {
  await nap(TAP_AC3)
  assert.deepEqual(await ma("kind=sale&deal=1&hide_suspect=1"), ["offer_a30", "offer_b20", "offer_c20", "offer_d10", "offer_e06"])
  assert.equal(soCongTac(await trang("kind=sale&deal=1&hide_suspect=1")), 5)
  assert.equal(soCongTac(await trang("kind=sale&deal=1")), 8)
  assert.deepEqual((await ma("kind=sale&deal=1")).slice(-3), ["offer_x45", "offer_y40", "offer_z36"])
  assert.equal((await ma("kind=sale&hide_suspect=1")).length, 8, "hide_suspect không deal phải là chế độ thường")
  assert.ok(!(await trang("kind=sale&hide_suspect=1")).includes("Ẩn tin cần xác minh"), "công tắc ẩn chỉ có khi deal bật")
  const mut = await vungBanSao((s) => s.replace('${hideSuspect ? " AND NOT h.can_xac_minh" : ""}', ""))
  assert.equal(maThe(await trang("kind=sale&deal=1&hide_suspect=1", mut)).length, 8, "đột biến bỏ điều kiện ẩn không làm tập lệch")
})

// ---- AC-5: gom «+N tin tương tự» ----
const nguoi = (hash: string | null, ref: string | null = null) => ({ seller_phone_hash: hash, seller_ref: ref })
const cong = (html: string, id: string) => {
  const m = the(html, id).match(/\+(?:<!-- -->)?(\d+)(?:<!-- -->)? tin tương tự/)
  return m ? Number(m[1]) : 0
}

test("CG7-AC-5 đủ năm khoá thì gom; lệch đúng một khoá thì tách; khoá người bán rơi về seller_ref, không có thì đứng riêng", async () => {
  await nap([
    { id: "offer_g1", over: nguoi("h1"), hang: { pct: 15 } },
    { id: "offer_g2", over: nguoi("h1"), hang: { pct: 25 } },
    { id: "offer_g3", over: { ...nguoi("h1"), area_m2: 50.4 }, hang: { pct: 10 } },
    // năm cặp, mỗi cặp lệch đúng một khoá với offer_kX_a
    { id: "offer_kn_a", over: nguoi("h2a"), hang: { pct: 12 } }, { id: "offer_kn_b", over: nguoi("h2b"), hang: { pct: 12 } },
    { id: "offer_kd_a", over: nguoi("h3"), hang: { pct: 12 } }, { id: "offer_kd_b", over: nguoi("h3"), hang: { pct: 12, nut: "@du_an2" } },
    { id: "offer_kl_a", over: nguoi("h4"), hang: { pct: 12 } },
    { id: "offer_kl_b", over: { ...nguoi("h4"), kind: KIND.rent_lt, price_vnd: 15_000_000, price_perm2: 300_000 }, hang: { pct: 12 } },
    { id: "offer_kp_a", over: nguoi("h5"), hang: { pct: 12 } }, { id: "offer_kp_b", over: { ...nguoi("h5"), bedrooms: 3 }, hang: { pct: 12 } },
    { id: "offer_km_a", over: nguoi("h6"), hang: { pct: 12 } }, { id: "offer_km_b", over: { ...nguoi("h6"), area_m2: 52 }, hang: { pct: 12 } },
    { id: "offer_ref_a", over: nguoi(null, "tk-1"), hang: { pct: 12 } }, { id: "offer_ref_b", over: nguoi(null, "tk-1"), hang: { pct: 12 } },
    { id: "offer_tron_a", over: nguoi(null), hang: { pct: 12 } }, { id: "offer_tron_b", over: nguoi(null), hang: { pct: 12 } },
  ])
  const html = await trang("kind=sale&deal=1")
  const ids = maThe(html)
  assert.ok(ids.includes("offer_g2") && !ids.includes("offer_g1") && !ids.includes("offer_g3"), `đại diện nhóm phải là offer_g2: ${ids.join(",")}`)
  assert.equal(cong(html, "offer_g2"), 2, "offer_g2: phải ghi +2 tin tương tự")
  for (const k of ["kn", "kd", "kp", "km"]) {
    assert.ok(ids.includes(`offer_${k}_a`) && ids.includes(`offer_${k}_b`), `cặp ${k} lệch một khoá mà bị gom`)
    assert.equal(cong(html, `offer_${k}_a`) + cong(html, `offer_${k}_b`), 0, `cặp ${k}: không được có +N`)
  }
  assert.ok(ids.includes("offer_kl_a") && cong(html, "offer_kl_a") === 0, "cặp loại tin: tin bán không được gom với tin thuê")
  assert.ok(maThe(await trang("kind=rent_lt&deal=1")).includes("offer_kl_b"), "cặp loại tin: tin thuê phải ở trang thuê")
  assert.equal(ids.filter((x) => x.startsWith("offer_ref_")).length, 1, "seller_ref cùng tài khoản phải gom")
  assert.equal(ids.filter((x) => x.startsWith("offer_tron_")).length, 2, "tin không khoá người bán không được gom")
  const g = (await ds("kind=sale&deal=1")).rows.find((r) => r.offerId === "offer_g2")!
  assert.deepEqual(g.deal!.similar.map((x) => x.offerId), ["offer_g1", "offer_g3"])
})

test("CG7-AC-5 nhóm lẫn hai mức: đại diện là tin hợp lệ, đứng trước tin Cần xác minh; ẩn thì còn tin hợp lệ, không +0", async () => {
  await nap([
    { id: "offer_m12", over: nguoi("hm"), hang: { pct: 12 } },
    { id: "offer_m40", over: nguoi("hm"), hang: { pct: 40 } },
    { id: "offer_nghi", over: nguoi("hk"), hang: { pct: 45 } },
  ])
  const html = await trang("kind=sale&deal=1")
  assert.deepEqual(maThe(html), ["offer_m12", "offer_nghi"])
  assert.equal(cong(html, "offer_m12"), 1)
  const an = await trang("kind=sale&deal=1&hide_suspect=1")
  assert.deepEqual(maThe(an), ["offer_m12"])
  assert.ok(!the(an, "offer_m12").includes("tin tương tự"), "ẩn tin cần xác minh: không được hiện +0")
})

test("CG7-AC-5 nhóm 12 tin: danh sách 10 dòng, phần còn lại «và 1 tin khác»", async () => {
  await nap(Array.from({ length: 12 }, (_, i) => ({ id: `offer_l${String(i).padStart(2, "0")}`, over: nguoi("hl"), hang: { pct: 30 - i } })))
  const r = (await ds("kind=sale&deal=1")).rows
  assert.equal(r.length, 1)
  assert.equal(r[0].deal!.similarCount, 11)
  assert.equal(r[0].deal!.similar.length, 10)
  assert.equal(cong(await trang("kind=sale&deal=1"), "offer_l00"), 11)
  // Nội dung Popover chỉ dựng khi mở (E11 chụp nó trên bản chạy); ở đây đo dữ liệu nó đọc: 10 dòng, còn lại 1.
  assert.equal(r[0].deal!.similarCount - r[0].deal!.similar.length, 1)
})

test("CG7-AC-5 đi hết các trang: đại diện + tin trong nhóm bằng tập trước gom, không trùng, không sót", async () => {
  const tins: Tin[] = []
  for (let i = 0; i < 20; i++) tins.push({ id: `offer_s${String(i).padStart(2, "0")}`, over: nguoi(`hs${i}`), hang: { pct: 10 + i } })
  for (let i = 0; i < 10; i++) {
    tins.push({ id: `offer_p${i}a`, over: nguoi(`hp${i}`), hang: { pct: 5 + i } }, { id: `offer_p${i}b`, over: nguoi(`hp${i}`), hang: { pct: 6 + i } })
  }
  await nap(tins)
  const thay: string[] = []
  let tong = 0
  for (const page of [1, 2]) {
    const r = await ds(`kind=sale&deal=1&page=${page}`)
    tong = r.total
    for (const o of r.rows) thay.push(o.offerId, ...o.deal!.similar.map((x) => x.offerId))
  }
  assert.equal(tong, 30)
  assert.equal(new Set(thay).size, thay.length, "có tin trùng giữa các trang")
  assert.deepEqual([...thay].sort(), tins.map((t) => t.id).sort(), "hợp các trang lệch tập trước gom")
})

test("CG7-AC-5 đột biến: bỏ m² khỏi khoá gom, hay bỏ ưu tiên tin hợp lệ khi chọn đại diện, đều đỏ", async () => {
  await nap([
    { id: "offer_km_a", over: nguoi("h6"), hang: { pct: 12 } }, { id: "offer_km_b", over: { ...nguoi("h6"), area_m2: 52 }, hang: { pct: 12 } },
    { id: "offer_m12", over: nguoi("hm"), hang: { pct: 12 } }, { id: "offer_m40", over: nguoi("hm"), hang: { pct: 40 } },
  ])
  const boM2 = await vungBanSao((s) => s.replace(" || '|' || coalesce(round(o.area_m2)::text, 'dai:' || o.offer_id)", ""))
  assert.ok(maThe(await trang("kind=sale&deal=1", boM2)).filter((x) => x.startsWith("offer_km_")).length === 1, "đột biến bỏ m² không gom nhầm cặp km")
  const boUuTien = await vungBanSao((s) => s.replace("ORDER BY h.can_xac_minh, h.duoi_trung_vi_pct DESC, o.last_seen DESC", "ORDER BY h.duoi_trung_vi_pct DESC, o.last_seen DESC"))
  assert.ok(maThe(await trang("kind=sale&deal=1", boUuTien)).includes("offer_m40"), "đột biến bỏ ưu tiên không đổi đại diện nhóm hm")
})

// ---- AC-6: Trang tin ----
const veTin = async (id: string) => {
  const d = await offers.getPublicOffer(id)
  assert.ok(d, `${id}: Trang tin không dựng`)
  return ve(createElement(body.OfferBody, { offer: d! }))
}

test("CG7-AC-6 Trang tin của đại diện, tin trong nhóm, tin Cần xác minh có khối giá tốt; tin không giá tốt thì không", async () => {
  await nap([
    { id: "offer_g2", over: nguoi("h1"), hang: { pct: 25 } },
    { id: "offer_g1", over: nguoi("h1"), hang: { pct: 15 } },
    { id: "offer_nghi", over: nguoi("hk"), hang: { pct: 45 } },
    { id: "offer_thuong" },
  ])
  for (const [id, pct] of [["offer_g2", "25,0%"], ["offer_g1", "15,0%"], ["offer_nghi", "45,0%"]] as const) {
    const h = await veTin(id)
    assert.ok(h.includes(">Giá tốt<") && h.includes(lyDo(14, pct)), `${id}: Trang tin thiếu khối giá tốt`)
    assert.equal(h.includes(">Cần xác minh<"), id === "offer_nghi", `${id}: Badge Cần xác minh lệch`)
  }
  const t = await veTin("offer_thuong")
  assert.ok(!t.includes(">Giá tốt<") && !t.includes("thấp hơn trung vị"), "offer_thuong: không được có khối giá tốt")
  // Đối chứng: cùng tin đổi nhãn sang Rẻ trong phường thì khối biến mất.
  await admin.query(`UPDATE "${S}".offer_price_rank SET cap = 'phuong', nhan = 're-trong-phuong' WHERE offer_id = 'offer_g1'`)
  assert.ok(!(await veTin("offer_g1")).includes(">Giá tốt<"), "offer_g1 đổi nhãn mà khối vẫn còn")
})

// ---- AC-7: không lộ ----
const DO = { phone: "+84912000777", hash: "hash-do-777", ref: "tk-do-777", run: "run-do-777", nguon: "NguonGiaDo" }

test("CG7-AC-7 HTML và dữ liệu gửi xuống không mang SĐT, băm, tài khoản, run_id, mã nguồn, tên nguồn; S02, S08 không hiện", async () => {
  await admin.query(`CREATE TABLE IF NOT EXISTS "${S}".source_registry (LIKE public.source_registry INCLUDING DEFAULTS)`)
  await admin.query(`DELETE FROM "${S}".source_registry`)
  await admin.query(`INSERT INTO "${S}".source_registry (code, real_name, label_vi) VALUES ('S06', $1, 'nguồn thử')`, [DO.nguon])
  try {
    const nhom = { seller_phone: DO.phone, seller_phone_hash: DO.hash, seller_ref: DO.ref }
    const tins: Tin[] = [
      { id: "offer_lo_a", over: { ...nhom, seller_name: DO.nguon, street_raw: `12 Phố ${DO.nguon}` }, hang: { pct: 20 } },
      { id: "offer_lo_b", over: nhom, hang: { pct: 10 } },
      { id: "offer_lo_s03", over: { source: "S03", seller_phone: DO.phone }, hang: { pct: 15 } },
      { id: "offer_lo_s02", over: { source: "S02" }, hang: { pct: 30 } },
      { id: "offer_lo_s08", over: { source: "S08" }, hang: { pct: 30 } },
      ...Array.from({ length: 26 }, (_, i) => ({ id: `offer_lo_n${String(i).padStart(2, "0")}`, over: { seller_phone_hash: `${DO.hash}-${i}` }, hang: { pct: 8 } })),
    ]
    await nap(tins)
    await admin.query(`UPDATE "${S}".offer_price_rank SET run_id = $1`, [DO.run])
    const { rows } = await admin.query(`SELECT count(*)::int AS n FROM "${S}".sale_offers WHERE seller_phone = $1 AND seller_ref = $2`, [DO.phone, DO.ref])
    assert.equal(rows[0].n, 2, "đối chứng dương: giá trị dò có trong DB")
    const man: [string, string][] = []
    for (const qs of ["kind=sale", "kind=sale&deal=1", "kind=sale&page=2", "kind=sale&deal=1&page=2"]) {
      man.push([qs, await trang(qs)])
      man.push([`${qs} (dữ liệu)`, JSON.stringify((await ds(qs)).rows)])
    }
    man.push(["Trang tin", await veTin("offer_lo_a")])
    man.push(["Trang tin (dữ liệu)", JSON.stringify(await offers.getPublicOffer("offer_lo_a"))])
    const so = DO.phone.replace("+84", "0")
    for (const [ten, h] of man) {
      for (const [k, v] of [["SĐT", DO.phone], ["SĐT nội địa", so], ["băm", DO.hash], ["tài khoản", DO.ref], ["run_id", DO.run], ["tên nguồn", DO.nguon]]) {
        assert.ok(!h.includes(v), `${ten}: lộ ${k}`)
      }
      assert.ok(!/\bS0\d\b/.test(h), `${ten}: lộ mã nguồn`)
      assert.ok(!h.includes("offer_lo_s02") && !h.includes("offer_lo_s08"), `${ten}: tin S02, S08 hiện`)
    }
    const contact = await import("../src/app/api/v1/listings/[id]/contact/route")
    const res = await contact.GET(new Request("http://local.test/api/v1/listings/offer_lo_a/contact"), { params: Promise.resolve({ id: "offer_lo_a" }) })
    assert.equal(res.status, 200, "đối chứng dương: Xem số vẫn trả số")
    assert.ok(JSON.stringify(await res.json()).includes(DO.phone.slice(-6)), "Xem số không trả đúng số")
  } finally {
    await admin.query(`DROP TABLE IF EXISTS "${S}".source_registry`)
  }
})

test("CG7-AC-7 đột biến: đưa seller_ref vào danh sách tin tương tự thì ca đỏ, nêu trường lộ", async () => {
  await nap([
    { id: "offer_lo_a", over: { seller_phone_hash: DO.hash, seller_ref: DO.ref }, hang: { pct: 20 } },
    { id: "offer_lo_b", over: { seller_phone_hash: DO.hash, seller_ref: DO.ref }, hang: { pct: 10 } },
  ])
  const lib = await (async () => {
    const dir = join(DIR_SRC, "lib")
    const goc = readFileSync(join(dir, "offers-public.ts"), "utf8")
    const moi = goc.replace("json_build_object('offer_id', s.offer_id,", "json_build_object('offer_id', s.offer_id, 'seller_ref', s.seller_ref,")
      .replace("    firstSeenDays: Number(x.first_seen_days),\n  }));", "    firstSeenDays: Number(x.first_seen_days),\n    sellerRef: x.seller_ref,\n  }));")
    assert.notEqual(moi, goc, "đột biến không áp được")
    const tep = banSao(`cg7-mut-${process.pid}-ac7-lib.ts`, moi, dir)
    try { return (await import(tep)) as typeof offers } finally { unlinkSync(tep) }
  })()
  const du = JSON.stringify((await lib.getPublicOffers(TT, parseOfferFilters(new URLSearchParams("kind=sale&deal=1")), true)).rows)
  assert.ok(du.includes(DO.ref), "đột biến không làm seller_ref lộ ra dữ liệu gửi xuống — thước không bắt được")
})

// ---- AC-8: trạng thái vùng ----
test("CG7-AC-8 deal trống có Xem tất cả tin; lọc rỗng có Xoá bộ lọc; có dữ liệu thì không có chữ trống", async () => {
  await nap([{ id: "offer_thuong_a" }, { id: "offer_thuong_b", hang: { nhan: null, pct: 2 } }])
  const trong = await trang("kind=sale&deal=1")
  assert.ok(trong.includes("Chưa có căn giá tốt ở") && trong.includes("Thành phố X") && trong.includes("Xem tất cả tin"), "deal trống thiếu chữ hay nút")
  assert.equal(soCongTac(trong), 0)
  await nap([{ id: "offer_gt", hang: { pct: 12 } }])
  const locRong = await trang("kind=sale&deal=1&price_min=9000000000")
  assert.ok(locRong.includes("Không có căn giá tốt khớp bộ lọc") && locRong.includes("Xoá bộ lọc"), "lọc rỗng thiếu chữ hay nút")
  const co = await trang("kind=sale&deal=1")
  assert.ok(!co.includes("Chưa có căn giá tốt ở") && !co.includes("khớp bộ lọc"), "đối chứng: có dữ liệu mà vẫn hiện trống")
})

test("CG7-AC-8 lược đồ không có bảng hạng: không công tắc, deal=1 cho tập thường; bảng hỏng thì vùng ném lỗi", async () => {
  await nap([{ id: "offer_gt", hang: { pct: 12 } }, { id: "offer_thuong" }])
  await admin.query(`ALTER TABLE "${S}".offer_price_rank RENAME TO offer_price_rank_cat`)
  try {
    const html = await trang("kind=sale&deal=1")
    assert.ok(!html.includes("Chỉ căn giá tốt"), "không có bảng hạng mà vẫn có công tắc")
    assert.deepEqual(maThe(html).sort(), ["offer_gt", "offer_thuong"], "không có bảng hạng: deal=1 phải là tập thường")
    assert.ok(!html.includes(">Giá tốt<"))
    await admin.query(`CREATE TABLE "${S}".offer_price_rank (offer_id text)`)
    await assert.rejects(trang("kind=sale&deal=1"), "bảng hạng hỏng: vùng phải ném lỗi để RegionError hiện Thử lại")
  } finally {
    await admin.query(`DROP TABLE IF EXISTS "${S}".offer_price_rank`)
    await admin.query(`ALTER TABLE "${S}".offer_price_rank_cat RENAME TO offer_price_rank`)
  }
  // Vùng ném lỗi thì RegionError của thân trang hiện «Thử lại»: ranh giới đó đo ở tin-rao-giao-dien.test.tsx E8, E9 (nạp trang
  // đầy đủ kéo CSS bản đồ, không chạy được trong tệp này).
})

// ---- AC-9: chữ ----
test("CG7-AC-9 nhãn khớp CONTEXT.md; lời giải thích trỏ /methodology#gia-tot có mục; một Badge Chưa xác minh mỗi thẻ; không chữ cấm", async () => {
  const ctx = readFileSync(join(import.meta.dirname, "../../CONTEXT.md"), "utf8")
  const thuatNgu = new Set([...ctx.matchAll(/^\*\*([^*]+)\*\*:/gm)].map((m) => m[1]))
  for (const t of ["Căn giá tốt", "Tin cần xác minh", "Chỉ căn giá tốt", "+N tin tương tự", "Chưa xác minh"]) {
    assert.ok(thuatNgu.has(t), `CONTEXT.md thiếu thuật ngữ «${t}»`)
  }
  for (const nhan of ["«Giá tốt»", "«Cần xác minh»", "«Ẩn tin cần xác minh»", "«Giá tốt nhất»"]) assert.ok(ctx.includes(nhan), `CONTEXT.md thiếu nhãn ${nhan}`)
  const { OFFER_LABEL_HELP } = await import("../src/components/listing/offer-label-help")
  const { OFFER_LABELS } = await import("../src/components/marketing/methodology-definitions")
  const { DefinitionGrid } = await import("../src/components/marketing/definition-grid")
  for (const k of ["deal", "dealUnverified", "dealUnverifiedGroup", "suspect"] as const) assert.equal(OFFER_LABEL_HELP[k].anchor, "gia-tot", k)
  assert.ok(ve(createElement(DefinitionGrid, { id: "nhan-tin", title: "Nhãn trên tin", items: OFFER_LABELS })).includes('id="gia-tot"'), "trang Phương pháp thiếu mục gia-tot")

  await nap([
    { id: "offer_s03_gt", over: { source: "S03", seller_phone: null }, hang: { pct: 12 } },
    { id: "offer_s06_gt", hang: { pct: 40, n: 20 } },
    { id: "offer_x", over: { source: "S03" } },
  ])
  const html = await trang("kind=sale") + await trang("kind=sale&deal=1")
  assert.ok(html.includes("Chỉ căn giá tốt") && html.includes("Giá tốt nhất"), "thiếu chữ công tắc hay kiểu sắp")
  const dem = (h: string) => h.split(">Chưa xác minh<").length - 1
  const theS03 = the(await trang("kind=sale&deal=1"), "offer_s03_gt")
  assert.equal(dem(theS03), 1, "thẻ S03 giá tốt phải có đúng một Badge Chưa xác minh")
  assert.equal(dem(theS03.replace(">Chưa xác minh<", ">Chưa xác minh<>Chưa xác minh<")), 2, "đối chứng: thước đếm phải thấy Badge thứ hai")
  assert.ok(!/thước|\bS0\d\b/.test(html), "chữ cấm trên trang (thước, mã nguồn)")
})
