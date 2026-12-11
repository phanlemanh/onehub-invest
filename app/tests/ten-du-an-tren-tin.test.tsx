// ten-du-an-tren-tin.test.tsx — hồ sơ ten-du-an-tren-tin (VT0). Mỗi ca mang tiền tố «VT0-AC-<n> ».
// Chạy trên lược đồ tạm của DB riêng lượt (db/db-thu.sh oneinvest_suite_vt0 --chay): bảng dựng bằng LIKE từ lược đồ thật, tin và
// khu nạp qua bảng thật rồi đọc bằng loader thật (offers-public.ts) và dựng HTML thật. Danh sách kỳ vọng viết tay từ fixture, không
// chép từ đầu ra của mã. Đột biến: bản sao tệp nguồn ghi ra app/tests/_vt0-mut/ (ngoài app/src — bài học CG7b). Tên, số đều giả.
import assert from "node:assert/strict"
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs"
import { join, relative } from "node:path"
import { after, before, test } from "node:test"
import pg from "pg"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime"

import { OFFER_BLOCK_LABEL, marketShortName, parseOfferFilters } from "../src/lib/offers-filters"
import { KIND, PROPERTY_TYPE } from "../src/lib/vocab.generated"

const GOC = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const S = `vt0_${process.pid}`
const urlOf = (sc: string) => {
  const u = new URL(GOC)
  u.searchParams.set("options", `-c search_path=${sc}`)
  return u.toString()
}
process.env.DATABASE_URL = urlOf(S)

const admin = new pg.Client({ connectionString: GOC })
let offers: typeof import("../src/lib/offers-public")
let region: typeof import("../src/components/listing/offers-region")
let body: typeof import("../src/components/listing/offer-body")
let card: typeof import("../src/components/listing/offer-card")
let pool: typeof import("../src/lib/db").pool

// Cây khu viết tay: X (Thành phố) ⊃ P1, P2, D (quận) ⊃ P3; Y (Tỉnh) ⊃ PY; PO mồ côi; X2 (thị trường lồng trong X) ⊃ PX2.
const TT = "vn-vtx"
const TY = "vn-vty"
const P1 = `${TT}-p1`
const P2 = `${TT}-p2`
const D = `${TT}-d`
const P3 = `${TT}-p3`
const PY = `${TY}-p1`
const PO = "vn-vto-p1"
const X2 = `${TT}-x2`
const PX2 = `${TT}-x2-p1`
const DU_AN = "Dự án Thử"
let nutDuAn = ""

before(async () => {
  await admin.connect()
  await admin.query(`CREATE SCHEMA "${S}"`)
  for (const t of ["areas", "sale_offers", "offer_price_rank", "asset_nodes"]) {
    await admin.query(`CREATE TABLE "${S}".${t} (LIKE public.${t} INCLUDING DEFAULTS)`)
  }
  await admin.query(`INSERT INTO "${S}".areas (id, region_type, name, country_code, parent_id) VALUES
    ('${TT}', 'market', 'Thành phố X', 'vn', NULL), ('${P1}', 'submarket', 'Phường Một', 'vn', '${TT}'),
    ('${P2}', 'submarket', 'Phường Hai', 'vn', '${TT}'), ('${D}', 'district', 'Quận Thử', 'vn', '${TT}'),
    ('${P3}', 'submarket', 'Phường Ba', 'vn', '${D}'), ('${TY}', 'market', 'Tỉnh Y', 'vn', NULL),
    ('${PY}', 'submarket', 'Xã Một', 'vn', '${TY}'), ('${PO}', 'submarket', 'Phường Mồ Côi', 'vn', NULL)`)
  nutDuAn = String((await admin.query(`INSERT INTO "${S}".asset_nodes (node_type, name, slug) VALUES ('project', $1, $2) RETURNING id`,
    [DU_AN, `vt0-${process.pid}`])).rows[0].id)
  offers = await import("../src/lib/offers-public")
  region = await import("../src/components/listing/offers-region")
  body = await import("../src/components/listing/offer-body")
  card = await import("../src/components/listing/offer-card")
  pool = (await import("../src/lib/db")).pool
})

after(async () => {
  await pool?.end().catch(() => {})
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`)
  await admin.end()
})

type Tin = { id: string; area?: string; duAn?: boolean; giaTot?: boolean; over?: Record<string, unknown> }
const HOM_QUA = () => new Date(Date.now() - 86_400_000).toISOString()
async function nap(tins: Tin[]) {
  await admin.query(`DELETE FROM "${S}".sale_offers`)
  await admin.query(`DELETE FROM "${S}".offer_price_rank`)
  for (const [i, t] of tins.entries()) {
    const r: Record<string, unknown> = {
      offer_id: t.id, kind: KIND.sale, property_type: PROPERTY_TYPE.apartment, price_vnd: 2_000_000_000, area_m2: 50,
      price_perm2: 40_000_000, bedrooms: 2, area_id: t.area ?? P1, source: "S06", first_seen: HOM_QUA(),
      last_seen: new Date(Date.now() - 3_600_000 - i * 60_000).toISOString(), ...t.over,
    }
    const k = Object.keys(r)
    await admin.query(`INSERT INTO "${S}".sale_offers (${k.map((c) => `"${c}"`).join(",")}) VALUES (${k.map((_, j) => `$${j + 1}`).join(",")})`,
      k.map((c) => r[c]))
    if (!t.duAn && !t.giaTot) continue
    await admin.query(
      `INSERT INTO "${S}".offer_price_rank (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, n, trung_vi, p20,
         hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, run_id)
       VALUES ($1, $2, 'apartment', 2, 'gia-m2', 1, 'du_an', $3, 14, 45000000, 40000000, 10, $4, $5, false, 'vt0-thu')`,
      [t.id, r.kind, nutDuAn, t.giaTot ? 12 : 3, t.giaTot ? "gia-tot" : null])
  }
}

const ROUTER = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} }
const ve = (el: unknown, qs = "", tt = TT) => renderToString(createElement(AppRouterContext.Provider, { value: ROUTER as never },
  createElement(PathnameContext.Provider, { value: `/vn/${tt}/listings/sale` },
    createElement(SearchParamsContext.Provider, { value: new URLSearchParams(qs) as never }, el as never))))
async function trang(qs: string, tt = TT, mod: typeof region = region) {
  const el = await mod.OffersRegion({
    marketId: tt, marketName: tt === TT ? "Thành phố X" : "Tỉnh Y", marketPath: `/vn/${tt}`, kind: KIND.sale,
    filters: parseOfferFilters(new URLSearchParams(qs)),
  })
  return ve(el, qs, tt)
}
async function trangTin(id: string, mod: typeof body = body) {
  const d = await offers.getPublicOffer(id)
  assert.ok(d, `không đọc được Trang tin ${id}`)
  return ve(createElement(mod.OfferBody, { offer: d! }))
}
const chu = (html: string) => html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()
/** Đoạn HTML của một thẻ: từ mốc data-listing-id của nó tới thẻ kế. */
function the(html: string, id: string): string {
  const dau = html.indexOf(`data-listing-id="${id}"`)
  if (dau < 0) return ""
  const ke = html.indexOf("data-listing-id=", dau + 20)
  return html.slice(dau, ke < 0 ? undefined : ke)
}
/** Chữ của dòng vị trí (đoạn <p class="line-clamp-2"> đầu tiên của thẻ). */
function viTri(html: string, id: string): string {
  const m = the(html, id).match(/<p class="line-clamp-2">([\s\S]*?)<\/p>/)
  return m ? chu(m[1]) : `(không thấy dòng vị trí của ${id})`
}
const maThe = (html: string) => [...html.matchAll(/data-listing-id="([^"]+)"/g)].map((m) => m[1])
/** Các cặp nhãn → giá trị của lưới Thông số. */
function thongSo(html: string): [string, string][] {
  return [...html.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [chu(m[1]), chu(m[2])])
}

// ---- bản sao đột biến: ra app/tests/_vt0-mut, import tương đối → đường tuyệt đối về tệp gốc ----
const DIR_SRC = join(import.meta.dirname, "../src")
const DIR_MUT = join(import.meta.dirname, "_vt0-mut")
let soBanSao = 0
function banSao(ten: string, noiDung: string, dirGoc: string): string {
  mkdirSync(DIR_MUT, { recursive: true })
  const tep = join(DIR_MUT, `${process.pid}-${++soBanSao}-${ten}`)
  writeFileSync(tep, noiDung.replace(/(from\s+)(["'])(\.{1,2}\/[^"']+)\2/g, (_m, f: string, _q: string, rel: string) => `${f}${JSON.stringify(join(dirGoc, rel))}`))
  return tep
}
async function napBanSao<T>(tepGoc: string, sua: (s: string) => string, thayImport: Record<string, string> = {}): Promise<{ mod: T; tep: string }> {
  const goc = readFileSync(join(DIR_SRC, tepGoc), "utf8")
  let moi = sua(goc)
  for (const [tu, den] of Object.entries(thayImport)) {
    const truoc = moi
    moi = moi.replaceAll(`"${tu}"`, JSON.stringify(den))
    assert.notEqual(moi, truoc, `${tepGoc} không import ${tu}`)
  }
  assert.notEqual(moi, goc, `đột biến không áp được vào ${tepGoc}`)
  const tep = banSao(tepGoc.split("/").pop()!, moi, join(DIR_SRC, tepGoc, ".."))
  return { mod: (await import(tep)) as T, tep }
}

// ---- AC-1: nhãn toà ----
const TAP_AC1 = [
  { id: "offer_toa_s205", over: { block_raw: "S2.05" }, toa: "S2.05" },
  { id: "offer_toa_trang", over: { block_raw: "  T1  " }, toa: "T1" },
  { id: "offer_toa_rong", over: { block_raw: "" }, toa: null },
  { id: "offer_toa_null", over: { block_raw: null }, toa: null },
]
test("VT0-AC-1 Trang tin: «Toà · theo tin đăng» đúng nguyên văn ở tin có chữ toà, không dòng toà ở tin rỗng; không còn «Block»", async () => {
  await nap(TAP_AC1)
  for (const t of TAP_AC1) {
    const ts = thongSo(await trangTin(t.id))
    const toa = ts.filter(([k]) => k === OFFER_BLOCK_LABEL).map(([, v]) => v)
    assert.deepEqual(toa, t.toa === null ? [] : [t.toa], `${t.id}: dòng toà ${JSON.stringify(toa)}`)
    assert.ok(!ts.some(([k]) => k === "Block"), `${t.id}: còn nhãn «Block»`)
  }
  for (const html of [await trang("kind=sale"), await trang("kind=sale&deal=1"), await trangTin("offer_toa_s205")]) {
    assert.ok(!/>Block</.test(html), "HTML còn nhãn «Block»")
  }
})

test("VT0-AC-1 mã nguồn giao diện Invest không còn chuỗi nhãn «Block»", () => {
  const out: string[] = []
  const quet = (d: string) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n)
      if (statSync(p).isDirectory()) { if (n !== "ops") quet(p); continue }
      if (/\.tsx?$/.test(n) && /["'`>]Block["'`<]/.test(readFileSync(p, "utf8"))) out.push(relative(DIR_SRC, p))
    }
  }
  quet(join(DIR_SRC, "app/(app)"))
  quet(join(DIR_SRC, "components"))
  assert.deepEqual(out, [], `còn chuỗi nhãn «Block»: ${out.join(", ")}`)
})

test("VT0-AC-1 đột biến: offerFacts giữ nhãn «Block» thì ca đỏ, nêu mã tin", async () => {
  await nap(TAP_AC1)
  const { mod } = await napBanSao<typeof body>("components/listing/offer-body.tsx", (s) => s.replace("[OFFER_BLOCK_LABEL, o.block ?? o.blockPost ?? null]", '["Block", o.block ?? o.blockPost ?? null]'))
  const ts = thongSo(await trangTin("offer_toa_s205", mod))
  const toa = ts.filter(([k]) => k === OFFER_BLOCK_LABEL)
  assert.equal(toa.length, 0, "bản đột biến vẫn có dòng toà mới — thước không thấy đột biến")
  assert.throws(() => assert.deepEqual(toa.map(([, v]) => v), ["S2.05"], "offer_toa_s205: dòng toà []"), /offer_toa_s205/)
})

// ---- AC-2: dòng vị trí của thẻ ----
// Ma trận viết tay: {dự án, không} × {đường, không} ở Thành phố X; một tin ở Tỉnh Y; hai ô cây khu (quận trung gian, mồ côi).
const TAP_AC2 = [
  { id: "offer_x_da_duong", area: P1, duAn: true, giaTot: true, over: { street_raw: "Đường Một" }, viTri: "Dự án Thử · Phường Một, X · Đường Một" },
  { id: "offer_x_da", area: P1, duAn: true, giaTot: true, viTri: "Dự án Thử · Phường Một, X" },
  { id: "offer_x_duong", area: P1, over: { street_raw: "Đường Hai" }, viTri: "Phường Một, X · Đường Hai" },
  { id: "offer_x", area: P1, viTri: "Phường Một, X" },
  { id: "offer_x_quan", area: P3, viTri: "Phường Ba, X" },
  { id: "offer_mo_coi", area: PO, viTri: "Phường Mồ Côi" },
]
test("VT0-AC-2 dòng vị trí của thẻ = «{dự án} · {phường}, {thị trường ngắn} · {đường}» ở chế độ thường và deal=1", async () => {
  await nap(TAP_AC2)
  const thuong = await trang("kind=sale")
  for (const t of TAP_AC2.filter((x) => x.area === P1)) assert.equal(viTri(thuong, t.id), t.viTri, `${t.id} (chế độ thường)`)
  const deal = await trang("kind=sale&deal=1")
  for (const t of TAP_AC2.filter((x) => x.giaTot)) assert.equal(viTri(deal, t.id), t.viTri, `${t.id} (deal=1)`)
  // Hai ô cây khu (quận trung gian, mồ côi) không lên trang thị trường (bộ lọc thị trường chỉ nhận khu trực thuộc): đọc loader
  // không lọc thị trường rồi dựng thẻ thật.
  const { rows } = await offers.getPublicOffers(null, parseOfferFilters(new URLSearchParams("kind=sale")), true)
  for (const t of TAP_AC2.filter((x) => x.area === P3 || x.area === PO)) {
    const r = rows.find((x) => x.offerId === t.id)
    assert.ok(r, `loader không trả ${t.id}`)
    assert.equal(viTri(ve(createElement(card.OfferCard, { offer: r!, wardHref: null })), t.id), t.viTri, `${t.id} (cây khu)`)
  }
  assert.ok(/href="\/vn\/vn-vtx\/phuong-mot"/.test(the(thuong, "offer_x")), "offer_x: phường không còn là liên kết")
})

test("VT0-AC-2 Tỉnh: bỏ tiền tố «Tỉnh », và «Tin cùng tiêu chí» có cùng dòng vị trí", async () => {
  assert.equal(marketShortName("Thành phố X"), "X")
  assert.equal(marketShortName("Tỉnh Y"), "Y")
  await nap([{ id: "offer_y_a", area: PY }, { id: "offer_y_b", area: PY }])
  assert.equal(viTri(await trang("kind=sale", TY), "offer_y_a"), "Xã Một, Y", "offer_y_a (chế độ thường)")
  const d = await offers.getPublicOffer("offer_y_a")
  const comps = ve(await body.OfferComps({ offer: d! }))
  assert.equal(viTri(comps, "offer_y_b"), "Xã Một, Y", "offer_y_b (Tin cùng tiêu chí)")
})

test("VT0-AC-2 đột biến: tên ngắn giữ tiền tố thì ca đỏ, nêu ô lệch", async () => {
  await nap([{ id: "offer_x", area: P1 }])
  const loc = await napBanSao<typeof import("../src/lib/offers-filters")>("lib/offers-filters.ts",
    (s) => s.replace('name.replace(/^(Thành phố|Tỉnh)\\s+/u, "")', "name"))
  const { mod } = await napBanSao<typeof card>("components/listing/offer-card.tsx", (s) => s, { "@/lib/offers-filters": loc.tep })
  const { rows } = await offers.getPublicOffers(TT, parseOfferFilters(new URLSearchParams("kind=sale")), true)
  const v = viTri(ve(createElement(mod.OfferCard, { offer: rows[0], wardHref: null })), "offer_x")
  assert.notEqual(v, "Phường Một, X", "bản đột biến vẫn ra tên ngắn — thước không thấy đột biến")
  assert.throws(() => assert.equal(v, "Phường Một, X", "offer_x (chế độ thường)"), /offer_x/)
})

// ---- AC-3: tin cấp thị trường ----
test("VT0-AC-3 tin cấp thị trường: tên thị trường đúng một lần trên thẻ, đúng một dòng «Thị trường» ở Thông số", async () => {
  await nap([{ id: "offer_cap_tt", area: TT }])
  const v = viTri(await trang("kind=sale"), "offer_cap_tt")
  assert.equal(v, "Thành phố X", `offer_cap_tt: dòng vị trí «${v}»`)
  const ts = thongSo(await trangTin("offer_cap_tt"))
  assert.equal(ts.filter(([k]) => k === "Thị trường").length, 1, `offer_cap_tt: ${JSON.stringify(ts)}`)
})

test("VT0-AC-3 đột biến: bỏ điều kiện cấp thị trường thì tên lặp, ca đỏ nêu mã tin", async () => {
  await nap([{ id: "offer_cap_tt", area: TT }])
  const { mod } = await napBanSao<typeof offers>("lib/offers-public.ts",
    (s) => s.replace("CASE WHEN a.region_type = 'market' THEN NULL ELSE (", "CASE WHEN false THEN NULL ELSE (")
      .replace("SELECT x.id, x.parent_id, x.region_type, x.name, 1 FROM areas x WHERE x.id = a.parent_id",
        "SELECT x.id, x.parent_id, x.region_type, x.name, 1 FROM areas x WHERE x.id = coalesce(a.parent_id, a.id)"))
  const { rows } = await mod.getPublicOffers(TT, parseOfferFilters(new URLSearchParams("kind=sale")), true)
  const v = viTri(ve(createElement(card.OfferCard, { offer: rows[0], wardHref: null })), "offer_cap_tt")
  assert.equal(v.split("X").length - 1, 2, `bản đột biến không lặp tên: «${v}» — thước không thấy đột biến`)
})

// ---- AC-4: Thông số có Phường và Thị trường ----
test("VT0-AC-4 Trang tin tin cấp phường: «Phường» là liên kết, «Thị trường» mang tên đầy đủ đúng thị trường cha", async () => {
  await nap([{ id: "offer_x", area: P1 }, { id: "offer_y", area: PY }, { id: "offer_x_quan", area: P3 }])
  for (const [id, tt] of [["offer_x", "Thành phố X"], ["offer_y", "Tỉnh Y"]] as const) {
    const html = await trangTin(id)
    const ts = thongSo(html)
    assert.deepEqual(ts.filter(([k]) => k === "Thị trường").map(([, v]) => v), [tt], `${id}: ${JSON.stringify(ts)}`)
    assert.ok(ts.some(([k]) => k === "Phường"), `${id}: thiếu dòng Phường`)
  }
  assert.ok(/href="\/vn\/vtx\/phuong-mot"/.test(await trangTin("offer_x")), "offer_x: Phường không còn là liên kết")
})

// ---- AC-5: thuật ngữ và hằng ----
test("VT0-AC-5 CONTEXT.md có thuật ngữ «Toà · theo tin đăng» (block_raw, _Avoid_ Block); nhãn chỉ viết ở một hằng", () => {
  const ctx = readFileSync(join(import.meta.dirname, "../../CONTEXT.md"), "utf8")
  const muc = ctx.split(/\n(?=\*\*)/).find((m) => m.startsWith(`**${OFFER_BLOCK_LABEL}**`))
  assert.ok(muc, "CONTEXT.md không có mục «Toà · theo tin đăng»")
  assert.match(muc!, /`block_raw`/, "mục thiếu code block_raw")
  assert.match(muc!, /_Avoid_:.*\bBlock\b/, "mục thiếu _Avoid_ Block")
  const viet: string[] = []
  const quet = (d: string) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n)
      if (statSync(p).isDirectory()) { quet(p); continue }
      if (/\.tsx?$/.test(n) && readFileSync(p, "utf8").includes(OFFER_BLOCK_LABEL)) viet.push(relative(DIR_SRC, p))
    }
  }
  quet(DIR_SRC)
  assert.deepEqual(viet, ["lib/offers-filters.ts"], `chuỗi nhãn viết tay ngoài hằng: ${viet.join(", ")}`)
})

// ---- AC-6: hồi quy ----
// Danh sách viết tay từ fixture TAP_AC2 (thứ tự last_seen giảm dần theo thứ tự chèn), không chép từ đầu ra của mã.
const THU_TU_THUONG = ["offer_x_da_duong", "offer_x_da", "offer_x_duong", "offer_x"]
test("VT0-AC-6 thứ tự, tổng, công tắc, Badge không đổi; khoá của dòng thêm đúng marketName; không mã nguồn trong HTML", async () => {
  await nap(TAP_AC2)
  const thuong = await trang("kind=sale")
  assert.deepEqual(maThe(thuong), THU_TU_THUONG, "thứ tự chế độ thường")
  assert.match(chu(thuong), /Chỉ căn giá tốt \(2\)/, "số trên công tắc giá tốt")
  const deal = await trang("kind=sale&deal=1")
  // deal=1 sắp «Giá tốt nhất»: cùng mức dưới trung vị (12%) thì mã tin tăng dần (luật CG7 AC-3).
  assert.deepEqual(maThe(deal), ["offer_x_da", "offer_x_da_duong"], "thứ tự deal=1")
  for (const id of ["offer_x_da_duong", "offer_x_da"]) assert.match(chu(the(thuong, id)), /Giá tốt/, `${id}: mất Badge Giá tốt`)
  const { rows, total } = await offers.getPublicOffers(TT, parseOfferFilters(new URLSearchParams("kind=sale")), true)
  assert.equal(total, 4, "tổng chế độ thường")
  const khoaCu = ["offerId", "kind", "propertyType", "priceVnd", "areaM2", "areaBand", "pricePerm2", "bedrooms", "bathrooms", "stories", "frontageLength",
    "ward", "street", "sellerName", "sellerManyNames", "hasPhone", "phoneInferred", "unverified", "updatedAt", "firstSeenDays", "deal", "projectName"]
  for (const r of rows) assert.deepEqual(Object.keys(r).sort(), [...khoaCu, "marketName"].sort(), `${r.offerId}: khoá dòng`)
  const api = await offers.getPublicOffers(TT, parseOfferFilters(new URLSearchParams("kind=sale")))
  for (const r of api.rows) assert.ok(!("marketName" in r), `${r.offerId}: API danh sách mang marketName`)
  for (const html of [thuong, deal, await trangTin("offer_x")]) assert.ok(!/\bS0\d\b/.test(chu(html)), "HTML mang mã nguồn")
})

test("VT0-AC-6 đột biến: bỏ chặn leo cây khu thì khu có hai thị trường tổ tiên làm truy vấn đỏ, nêu mã tin", async () => {
  await admin.query(`INSERT INTO "${S}".areas (id, region_type, name, country_code, parent_id) VALUES
    ('${X2}', 'market', 'Thành phố X Hai', 'vn', '${TT}'), ('${PX2}', 'submarket', 'Phường X Hai', 'vn', '${X2}')
    ON CONFLICT DO NOTHING`)
  await nap([{ id: "offer_hai_tt", area: PX2 }])
  const that = await offers.getPublicOffers(X2, parseOfferFilters(new URLSearchParams("kind=sale")), true)
  assert.equal(that.rows[0]?.marketName, "Thành phố X Hai", "offer_hai_tt: thị trường gần nhất")
  const { mod } = await napBanSao<typeof offers>("lib/offers-public.ts",
    (s) => s.replace("WHERE len.region_type <> 'market' AND len.sau < 8)", "WHERE len.sau < 8)").replace("ORDER BY sau LIMIT 1) END", ") END"))
  await assert.rejects(mod.getPublicOffers(X2, parseOfferFilters(new URLSearchParams("kind=sale")), true), /more than one row/,
    "offer_hai_tt: bản đột biến không đỏ — thước không thấy nhân dòng")
})

after(() => {
  // Dọn bản sao đột biến của lượt này.
  try { for (const n of readdirSync(DIR_MUT)) if (n.startsWith(`${process.pid}-`)) unlinkSync(join(DIR_MUT, n)) } catch { /* chưa tạo */ }
})
