// hang-gia-tren-trang-tin.test.tsx — hồ sơ hang-gia-tren-trang-tin (HG1). Mỗi ca mang tiền tố «HG1-AC-<n> ».
// Hai nền: (1) lược đồ tạm của DB riêng lượt (db/db-thu.sh oneinvest_suite_hg1 --chay), bảng LIKE lược đồ thật, dòng hạng chèn
// thẳng để ghim từng ô X (ma trận viết tay); (2) ca AC-2 dựng dòng hạng bằng chính câu 422 thật (xepHangGia trên DB thử từ
// migration, bộ dựng gia-tot-du-an-fixture) — round-trip bên ghi → loader → HTML. Đột biến ra app/tests/_hg1-mut/ (ngoài
// app/src — bài học CG7b). Tên, số đều giả; không tên nguồn thật.
import assert from "node:assert/strict"
import { mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { after, before, test } from "node:test"
import { pathToFileURL } from "node:url"
import pg from "pg"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime"

import { parseOfferFilters } from "../src/lib/offers-filters"
import { KIND, PROPERTY_TYPE } from "../src/lib/vocab.generated"

const GOC = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const S = `hg1_${process.pid}`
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
let pool: typeof import("../src/lib/db").pool

const TT = "vn-hgx"
const P1 = `${TT}-p1`
const DU_AN = "Dự án Thử"
let nutDuAn = ""
let nutKhongTen = ""

before(async () => {
  await admin.connect()
  await admin.query(`CREATE SCHEMA "${S}"`)
  for (const t of ["areas", "sale_offers", "offer_price_rank", "asset_nodes"]) {
    await admin.query(`CREATE TABLE "${S}".${t} (LIKE public.${t} INCLUDING DEFAULTS)`)
  }
  await admin.query(`INSERT INTO "${S}".areas (id, region_type, name, country_code, parent_id) VALUES
    ('${TT}', 'market', 'Thành phố X', 'vn', NULL), ('${P1}', 'submarket', 'Phường Một', 'vn', '${TT}')`)
  const nut = async (name: string) =>
    String((await admin.query(`INSERT INTO "${S}".asset_nodes (node_type, name, slug) VALUES ('project', $1, $2) RETURNING id`,
      [name, `hg1-${process.pid}-${Math.random().toString(36).slice(2, 8)}`])).rows[0].id)
  nutDuAn = await nut(DU_AN)
  nutKhongTen = await nut("  ")
  offers = await import("../src/lib/offers-public")
  region = await import("../src/components/listing/offers-region")
  body = await import("../src/components/listing/offer-body")
  pool = (await import("../src/lib/db")).pool
})

after(async () => {
  await pool?.end().catch(() => {})
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`)
  await admin.end()
  try { for (const n of readdirSync(DIR_MUT)) if (n.startsWith(`${process.pid}-`)) unlinkSync(join(DIR_MUT, n)) } catch { /* chưa tạo */ }
})

type Hang = { cap: "du_an" | "phuong"; pct: number | null; n?: number; nhan?: string | null; khongTen?: boolean }
type Tin = { id: string; hang?: Hang }
const HOM_QUA = () => new Date(Date.now() - 86_400_000).toISOString()
async function nap(tins: Tin[]) {
  await admin.query(`DELETE FROM "${S}".sale_offers`)
  await admin.query(`DELETE FROM "${S}".offer_price_rank`)
  for (const [i, t] of tins.entries()) {
    await admin.query(
      `INSERT INTO "${S}".sale_offers (offer_id, kind, property_type, price_vnd, area_m2, price_perm2, bedrooms, area_id, source, first_seen, last_seen)
       VALUES ($1, $2, $3, 2000000000, 50, 40000000, 2, $4, 'S06', $5, $6)`,
      [t.id, KIND.sale, PROPERTY_TYPE.apartment, P1, HOM_QUA(), new Date(Date.now() - 3_600_000 - i * 60_000).toISOString()])
    if (!t.hang) continue
    const h = t.hang
    await admin.query(
      `INSERT INTO "${S}".offer_price_rank (offer_id, kind, property_type, bedrooms, thuoc, gia_tri, cap, nut, n, trung_vi, p20,
         hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, run_id)
       VALUES ($1, 'sale', 'apartment', 2, 'gia-m2', 1, $2, $3, $4, 45000000, 40000000, 10, $5, $6, false, 'hg1-thu')`,
      [t.id, h.cap, h.cap === "phuong" ? P1 : h.khongTen ? nutKhongTen : nutDuAn, h.n ?? 14, h.pct, h.nhan ?? null])
  }
}

const ROUTER = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} }
const ve = (el: unknown, qs = "") => renderToString(createElement(AppRouterContext.Provider, { value: ROUTER as never },
  createElement(PathnameContext.Provider, { value: `/vn/${TT}/listings/sale` },
    createElement(SearchParamsContext.Provider, { value: new URLSearchParams(qs) as never }, el as never))))
const chu = (html: string) => html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()
async function trangTin(id: string, mod: typeof body = body, mo: typeof offers = offers) {
  const d = await mo.getPublicOffer(id)
  assert.ok(d, `không đọc được Trang tin ${id}`)
  return ve(createElement(mod.OfferBody, { offer: d! }))
}
/** Mọi câu «So với …» trong HTML (chữ đã bỏ thẻ), cắt tới hết phần trăm hay «ngang trung vị». */
const cauSoVoi = (html: string) => [...chu(html).matchAll(/So với [^·]+· (?:thấp hơn trung vị [\d,]+ ?%|cao hơn trung vị [\d,]+ ?%|ngang trung vị)/g)].map((m) => m[0].replace(/\s+%/, "%"))

// ---- bản sao đột biến ----
const DIR_SRC = join(import.meta.dirname, "../src")
const DIR_MUT = join(import.meta.dirname, "_hg1-mut")
let soBanSao = 0
async function napBanSao<T>(tepGoc: string, sua: (s: string) => string, thayImport: Record<string, string> = {}): Promise<{ mod: T; tep: string }> {
  const goc = readFileSync(join(DIR_SRC, tepGoc), "utf8")
  let moi = sua(goc)
  for (const [tu, den] of Object.entries(thayImport)) {
    const truoc = moi
    moi = moi.replaceAll(`"${tu}"`, JSON.stringify(den))
    assert.notEqual(moi, truoc, `${tepGoc} không import ${tu}`)
  }
  assert.notEqual(moi, goc, `đột biến không áp được vào ${tepGoc}`)
  mkdirSync(DIR_MUT, { recursive: true })
  const dirGoc = join(DIR_SRC, tepGoc, "..")
  const tep = join(DIR_MUT, `${process.pid}-${++soBanSao}-${tepGoc.split("/").pop()}`)
  writeFileSync(tep, moi.replace(/(from\s+)(["'])(\.{1,2}\/[^"']+)\2/g, (_m, f: string, _q: string, rel: string) => `${f}${JSON.stringify(join(dirGoc, rel))}`))
  return { mod: (await import(tep)) as T, tep }
}

// ---- AC-1: cấp dự án, ba chiều + làm tròn ----
// Ma trận viết tay: X → chuỗi kỳ vọng (dấu phẩy thập phân, một chữ số; so trên X đã làm tròn).
const TAP_AC1: [string, number, string][] = [
  ["offer_da_thap", 12, "So với 14 căn ở Dự án Thử · thấp hơn trung vị 12,0%"],
  ["offer_da_ngang", 0, "So với 14 căn ở Dự án Thử · ngang trung vị"],
  ["offer_da_ngang_tron", 0.03, "So với 14 căn ở Dự án Thử · ngang trung vị"],
  ["offer_da_cao", -8.4, "So với 14 căn ở Dự án Thử · cao hơn trung vị 8,4%"],
  ["offer_da_bien_thap", 50, "So với 14 căn ở Dự án Thử · thấp hơn trung vị 50,0%"],
  ["offer_da_bien_cao", -50, "So với 14 căn ở Dự án Thử · cao hơn trung vị 50,0%"],
]
test("HG1-AC-1 cấp dự án: đúng một câu, ba chiều, làm tròn trước khi so; n bằng dòng hạng", async () => {
  await nap(TAP_AC1.map(([id, pct]) => ({ id, hang: { cap: "du_an", pct } })))
  for (const [id, , cau] of TAP_AC1) assert.deepEqual(cauSoVoi(await trangTin(id)), [cau], id)
})

test("HG1-AC-1 đột biến: hàm câu đảo dấu thì ca đỏ, nêu mã tin", async () => {
  await nap([{ id: "offer_da_thap", hang: { cap: "du_an", pct: 12 } }])
  const de = await napBanSao<typeof import("../src/components/listing/offer-deal")>("components/listing/offer-deal.tsx",
    (s) => s.replace("const chieu = r.pct > 0 ?", "const chieu = r.pct < 0 ?"))
  const { mod } = await napBanSao<typeof body>("components/listing/offer-body.tsx", (s) => s, { "./offer-deal": de.tep })
  const cau = cauSoVoi(await trangTin("offer_da_thap", mod))
  assert.throws(() => assert.deepEqual(cau, [TAP_AC1[0][2]], "offer_da_thap"), /offer_da_thap/)
})

// ---- AC-2: cấp phường, round-trip qua câu 422 thật ----
const ngoai = (rel: string) => import(pathToFileURL(join(import.meta.dirname, rel)).href)
test("HG1-AC-2 round-trip 422: tin cấp phường dùng tên phường, tin cấp dự án dùng tên dự án; n và X bằng dòng 422 ghi", async () => {
  const fx = await ngoai("../../pipeline/scripts/gia-tot-du-an-fixture.itest.mjs")
  const xep = (await ngoai("../../pipeline/xep-hang-gia.mjs")).xepHangGia as (c: pg.Client, o?: object) => Promise<unknown>
  await fx.dungMau()
  const c: pg.Client = await fx.dbCa()
  try {
    const M = 1_000_000
    const d = await fx.duAn(c, { ten: "Khu Hạng Một" })
    for (let i = 0; i < 10; i++) await fx.tin(c, { id: `offer_hg1-da-${i}`, duAn: d, phuong: fx.A("a1"), m2: 50 + i, pn: 2, perm2: (40 + 2 * i) * M })
    for (let i = 0; i < 12; i++) await fx.tin(c, { id: `offer_hg1-ph-${i}`, phuong: fx.A("a3"), m2: 60, perm2: (40 + i) * M })
    await xep(c, { log: () => {} })
    const goc = pool.query
    pool.query = ((...a: unknown[]) => (c.query as (...x: unknown[]) => unknown)(...a)) as typeof pool.query
    let daSo = 0
    try {
      for (const [id, cap, ten] of [["offer_hg1-ph-11", "phuong", fx.A("a3")], ["offer_hg1-da-9", "du_an", "Khu Hạng Một"]] as const) {
        const r = (await c.query(`SELECT cap, n, duoi_trung_vi_pct FROM offer_price_rank WHERE offer_id = $1`, [id])).rows[0]
        assert.equal(r?.cap, cap, `${id}: 422 ghi cấp ${r?.cap}`)
        const x = Math.round(Number(r.duoi_trung_vi_pct) * 10) / 10
        const chieu = x > 0 ? `thấp hơn trung vị ${x.toFixed(1).replace(".", ",")}%` : x < 0 ? `cao hơn trung vị ${(-x).toFixed(1).replace(".", ",")}%` : "ngang trung vị"
        const d2 = await offers.getPublicOffer(id)
        const cau = d2?.deal ? [] : cauSoVoi(ve(createElement(body.OfferBody, { offer: d2! })))
        assert.ok(Math.abs(x) <= 50 && !d2?.deal, `${id}: fixture phải cho tin trong trần, không giá tốt (x=${x})`)
        assert.deepEqual(cau, [`So với ${r.n} căn ở ${ten} · ${chieu}`], id)
        daSo++
      }
      assert.equal(daSo, 2, "round-trip phải so đủ hai tin")
    } finally {
      pool.query = goc
    }
  } finally {
    await fx.donHet()
  }
})

test("HG1-AC-2 đột biến: lấy tên phường cho mọi cấp thì tin cấp dự án đỏ, nêu mã tin", async () => {
  await nap([{ id: "offer_da_cao", hang: { cap: "du_an", pct: -8.4 } }, { id: "offer_ph_cao", hang: { cap: "phuong", pct: -3.1, n: 86 } }])
  assert.deepEqual(cauSoVoi(await trangTin("offer_ph_cao")), ["So với 86 căn ở Phường Một · cao hơn trung vị 3,1%"], "offer_ph_cao")
  const { mod } = await napBanSao<typeof offers>("lib/offers-public.ts",
    (s) => s.replace(`return r.rank_du_an ? { cap: "du_an", n: Number(r.rank_n), groupName: r.rank_du_an, pct } : null;`,
      `return r.rank_du_an ? { cap: "du_an", n: Number(r.rank_n), groupName: r.area_name, pct } : null;`))
  const cau = cauSoVoi(await trangTin("offer_da_cao", body, mod))
  assert.throws(() => assert.deepEqual(cau, ["So với 14 căn ở Dự án Thử · cao hơn trung vị 8,4%"], "offer_da_cao"), /offer_da_cao/)
})

// ---- AC-3: tin giá tốt chỉ một khối ----
test("HG1-AC-3 tin giá tốt: Badge «Giá tốt» và đúng MỘT câu «So với»; đột biến bỏ điều kiện thì ra hai", async () => {
  await nap([{ id: "offer_gt", hang: { cap: "du_an", pct: 12, nhan: "gia-tot" } }])
  const html = await trangTin("offer_gt")
  assert.match(chu(html), /Giá tốt/, "offer_gt: mất Badge Giá tốt")
  assert.equal((chu(html).match(/So với /g) ?? []).length, 1, "offer_gt: số câu So với")
  const { mod } = await napBanSao<typeof body>("components/listing/offer-body.tsx", (s) => s.replace("{!o.deal && o.rank && ", "{o.rank && "))
  assert.equal((chu(await trangTin("offer_gt", mod)).match(/So với /g) ?? []).length, 2, "offer_gt: bản đột biến không ra hai câu — thước không thấy đột biến")
})

// ---- AC-4: không câu ----
const TAP_AC4: [string, Hang | undefined][] = [
  ["offer_khong_hang", undefined],
  ["offer_ph_null", { cap: "phuong", pct: null }],
  ["offer_da_khong_ten", { cap: "du_an", pct: 10, khongTen: true }],
  ["offer_qua_501", { cap: "du_an", pct: 50.1 }],
  ["offer_qua_5006", { cap: "du_an", pct: 50.06 }],
  ["offer_qua_cao", { cap: "du_an", pct: -62 }],
]
test("HG1-AC-4 không hạng, phần trăm rỗng, nút không tên, quá trần (sau làm tròn): không câu, không «chưa có»; biên 50,0 và 50,04 có câu", async () => {
  await nap([...TAP_AC4.map(([id, hang]) => ({ id, hang })), { id: "offer_bien_50", hang: { cap: "du_an", pct: 50 } }, { id: "offer_bien_5004", hang: { cap: "du_an", pct: 50.04 } }])
  for (const [id] of TAP_AC4) {
    const html = await trangTin(id)
    assert.deepEqual(cauSoVoi(html), [], id)
    // Khung giá (trước «Người đăng»): không chữ giữ chỗ cho câu so sánh.
    assert.ok(!/chưa có/i.test(chu(html).split("Người đăng")[0]), `${id}: khung giá có chữ «chưa có»`)
  }
  for (const id of ["offer_bien_50", "offer_bien_5004"]) assert.deepEqual(cauSoVoi(await trangTin(id)), ["So với 14 căn ở Dự án Thử · thấp hơn trung vị 50,0%"], id)
})

test("HG1-AC-4 đột biến: bỏ trần trong hàm câu thì tin −62% đỏ, nêu mã tin", async () => {
  await nap([{ id: "offer_qua_cao", hang: { cap: "du_an", pct: -62 } }])
  const { mod } = await napBanSao<typeof offers>("lib/offers-public.ts", (s) => s.replace("if (Math.abs(pct) > OFFER_RANK_MAX_PCT) return null;", ""))
  const cau = cauSoVoi(await trangTin("offer_qua_cao", body, mod))
  assert.throws(() => assert.deepEqual(cau, [], "offer_qua_cao"), /offer_qua_cao/)
})

// ---- AC-5: chữ trung tính ----
test("HG1-AC-5 câu ở ba chiều là chữ trung tính: không nằm trong Badge, không lớp màu trạng thái", async () => {
  await nap(([["offer_a", 12], ["offer_b", 0], ["offer_c", -8.4]] as const).map(([id, pct]) => ({ id, hang: { cap: "du_an" as const, pct } })))
  for (const id of ["offer_a", "offer_b", "offer_c"]) {
    const html = await trangTin(id)
    const m = html.match(/<p class="([^"]*)">So với /)
    assert.ok(m, `${id}: không thấy phần tử chứa câu`)
    assert.match(m![1], /text-muted-foreground/, `${id}: thiếu text-muted-foreground`)
    assert.doesNotMatch(m![1], /success|warning|destructive|badge/i, `${id}: lớp màu trạng thái`)
  }
})

// ---- AC-6: thẻ không đổi ----
// Danh sách viết tay: thứ tự chế độ thường = thứ tự chèn (last_seen giảm dần); thẻ không mang câu HG1.
// ---- AC-6: thẻ không đổi ở ba chế độ (thường, deal=1, Tin cùng tiêu chí) ----
// Ảnh chụp mỗi thẻ: mã, tập Badge, dòng vị trí, có câu «So với» hay không; kèm thứ tự, tổng, số trên công tắc.
type AnhThe = { id: string; badge: string[]; viTri: string; soVoi: boolean }
function anhThe(html: string): AnhThe[] {
  return html.split(/(?=data-listing-id=")/).slice(1).map((k) => ({
    id: /^data-listing-id="([^"]+)"/.exec(k)![1],
    badge: [...k.matchAll(/data-slot="badge"[^>]*>(.*?)<\/span>/g)].map((m) => chu(m[1])).sort(),
    viTri: chu(/<p class="line-clamp-2">([\s\S]*?)<\/p>/.exec(k)?.[1] ?? ""),
    soVoi: /So với /.test(chu(k)),
  }))
}
const TAP_AC6: Tin[] = [
  { id: "offer_t1", hang: { cap: "du_an", pct: 12, nhan: "gia-tot" } },
  { id: "offer_t2", hang: { cap: "du_an", pct: -8.4 } },
  { id: "offer_t3", hang: { cap: "phuong", pct: 3 } },
  { id: "offer_t4" },
]
// Danh sách viết tay: chụp trên main 90cb43827 (trước HG1) bằng cùng fixture — HG1 không được đổi ô nào.
const KY_VONG_AC6 = {
  thuong: { tong: "4", congTac: "1", the: [
    { id: "offer_t1", badge: ["Chưa có số", "Chưa xác minh", "Giá tốt"], viTri: "Dự án Thử · Phường Một , X", soVoi: true },
    { id: "offer_t2", badge: ["Chưa có số"], viTri: "Dự án Thử · Phường Một , X", soVoi: false },
    { id: "offer_t3", badge: ["Chưa có số"], viTri: "Phường Một , X", soVoi: false },
    { id: "offer_t4", badge: ["Chưa có số"], viTri: "Phường Một , X", soVoi: false },
  ] },
  deal: { tong: "1", congTac: "1", the: [
    { id: "offer_t1", badge: ["Chưa có số", "Chưa xác minh", "Giá tốt"], viTri: "Dự án Thử · Phường Một , X", soVoi: true },
  ] },
  cungTieuChi: { the: [
    { id: "offer_t1", badge: ["Chưa có số"], viTri: "Phường Một , X", soVoi: false },
    { id: "offer_t3", badge: ["Chưa có số"], viTri: "Phường Một , X", soVoi: false },
    { id: "offer_t4", badge: ["Chưa có số"], viTri: "Phường Một , X", soVoi: false },
  ] },
}
async function chupAC6(reg: typeof region = region) {
  const trangVoi = async (qs: string) => {
    const el = await reg.OffersRegion({ marketId: TT, marketName: "Thành phố X", marketPath: `/vn/${TT}`, kind: KIND.sale, filters: parseOfferFilters(new URLSearchParams(qs)) })
    return ve(el, qs)
  }
  const thuong = await trangVoi("kind=sale")
  const deal = await trangVoi("kind=sale&deal=1")
  const d = await offers.getPublicOffer("offer_t2")
  const comps = ve(await body.OfferComps({ offer: d! }))
  const tong = (h: string) => /(\d+) (?:tin bán|căn giá tốt cấp dự án)/.exec(chu(h))?.[1] ?? null
  const congTac = (h: string) => /Chỉ căn giá tốt \((\d+)\)/.exec(chu(h))?.[1] ?? null
  return {
    thuong: { tong: tong(thuong), congTac: congTac(thuong), the: anhThe(thuong) },
    deal: { tong: tong(deal), congTac: congTac(deal), the: anhThe(deal) },
    cungTieuChi: { the: anhThe(comps) },
  }
}
const lechAC6 = (thuc: unknown) => {
  const loi: string[] = []
  const tk = thuc as typeof KY_VONG_AC6, kv = KY_VONG_AC6
  for (const che of ["thuong", "deal", "cungTieuChi"] as const) {
    type Che = { tong?: string | null; congTac?: string | null; the: AnhThe[] }
    const a = (tk as Record<string, Che>)[che], b = (kv as Record<string, Che>)[che]
    for (const k of ["tong", "congTac"] as const) if (k in b && a[k] !== b[k]) loi.push(`${che}: ${k} ${a[k]} ≠ ${b[k]}`)
    const ia = a.the.map((x: AnhThe) => x.id), ib = b.the.map((x: AnhThe) => x.id)
    if (JSON.stringify(ia) !== JSON.stringify(ib)) loi.push(`${che}: thứ tự ${ia} ≠ ${ib}`)
    for (const x of a.the as AnhThe[]) {
      const y = (b.the as AnhThe[]).find((t) => t.id === x.id)
      if (y && JSON.stringify(x) !== JSON.stringify(y)) loi.push(`${che}: thẻ ${x.id} ${JSON.stringify(x)} ≠ ${JSON.stringify(y)}`)
    }
  }
  return loi
}

test("HG1-AC-6 thẻ không đổi ở chế độ thường, deal=1, Tin cùng tiêu chí; dòng danh sách không mang rank", async () => {
  await nap(TAP_AC6)
  const thuc = await chupAC6()
  if (process.env.HG1_IN_AC6) console.log(JSON.stringify(thuc))
  assert.deepEqual(lechAC6(thuc), [], "thẻ đổi so với danh sách viết tay")
  // Khoá dòng danh sách: không có rank; đối chứng dương — cùng phép kiểm thấy rank trên Trang tin.
  for (const [qs, deal] of [["kind=sale", false], ["kind=sale&deal=1", true]] as const) {
    const { rows } = await offers.getPublicOffers(TT, parseOfferFilters(new URLSearchParams(qs)), true)
    assert.ok(rows.length > 0, `${qs}: danh sách rỗng`)
    for (const r of rows) assert.ok(!("rank" in r), `${qs}: ${r.offerId} mang rank (deal=${deal})`)
  }
  const d = await offers.getPublicOffer("offer_t2")
  for (const r of await offers.getOfferComps(d!)) assert.ok(!("rank" in r), `Tin cùng tiêu chí: ${r.offerId} mang rank`)
  assert.ok("rank" in d! && d!.rank, "đối chứng dương: Trang tin offer_t2 phải có rank")
})

test("HG1-AC-6 đối chứng đỏ: thẻ thêm câu HG1 thì phép so nêu mã tin", async () => {
  await nap(TAP_AC6)
  const the = await napBanSao<unknown>("components/listing/offer-card.tsx",
    (s) => s.replace(`<p className="line-clamp-2">`, `<p className="line-clamp-2">{"So với 9 căn ở Phường Một · thấp hơn trung vị 1,0% · "}`))
  const exp = await napBanSao<unknown>("components/listing/offers-explorer.tsx", (s) => s, { "./offer-card": the.tep })
  const reg = await napBanSao<typeof region>("components/listing/offers-region.tsx", (s) => s, { "./offers-explorer": exp.tep })
  const loi = lechAC6(await chupAC6(reg.mod))
  assert.ok(loi.some((l) => /thuong: thẻ offer_t2 /.test(l)), `đột biến không bị bắt: ${loi.join(" | ")}`)
})
