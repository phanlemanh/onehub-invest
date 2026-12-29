// trang-du-an-invest.test.tsx — hồ sơ _acceptance/trang-du-an-invest, ca «DA13-En». Mỗi ca dựng lược đồ riêng trong giao dịch
// ROLLBACK (pipeline/lib/luoc-do-rieng.mjs): bảng hồ sơ dựng bằng chính tệp DDL cloud (cùng cột với view 164, E15 giữ hai bên
// khớp), nơi gắn tin dựng bằng view offer_registry_link của 148 trên ba bảng gắn gốc cấy tay. Pool của app đi qua client của ca
// nên bộ nạp chạy câu SQL thật; trang thật dựng trong jsdom. Số, tên, chữ đều bịa.
// Chạy: cd app && bash ../db/db-thu.sh oneinvest_suite_da13 --chay node --import tsx --test --test-concurrency=1 tests/trang-du-an-invest.test.tsx
import { after, before, test } from "node:test"
import assert from "node:assert/strict"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { JSDOM } from "jsdom"
import pg from "pg"
import * as React from "react"
import { cloneElement, isValidElement, Suspense, type ReactElement, type ReactNode } from "react"

import { renderToString } from "react-dom/server"

import { luocDoRieng, neuLaBang } from "../../pipeline/lib/luoc-do-rieng.mjs"
import { pool } from "../src/lib/db"
import { fmtCompact } from "../src/lib/format"
import type { PublicOffer } from "../src/lib/offers-public"

const APP = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const ROOT = resolve(APP, "..")
// CI (GitHub, lệnh chấm M5 trong container) có Postgres riêng dựng từ migration ở :5433, tên `oneinvest`, không đặt DATABASE_URL —
// db-thu.sh --chay chạy thẳng lệnh khi CI=true. Ngoài CI thì DB chung bị từ chối.
const CI = process.env.CI === "true"
const DB_URL = process.env.DATABASE_URL ?? (CI ? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" : "")
// Cùng luật với db/db-thu.sh --chay: chỉ từ chối DB chung (`oneinvest` ở :5433 máy này); DB riêng lượt, Postgres của CI hay bản
// chép M5 do lệnh chấm truyền sẵn đều nhận. Test chỉ ghi vào lược đồ tạm của nó.
const laDbChung = (u: string) => {
  try {
    const x = new URL(u)
    return x.pathname.replace(/^\//, "") === "oneinvest" && ["localhost", "127.0.0.1"].includes(x.hostname) && x.port === "5433"
  } catch {
    return true
  }
}
if (!DB_URL || (!CI && laDbChung(DB_URL))) throw new Error("trang-du-an-invest.test: cần DATABASE_URL trỏ DB riêng lượt (db/db-thu.sh oneinvest_suite_* --chay), không phải DB chung")
const SQL_070 = readFileSync(join(ROOT, "db/migrations/070_nhan_so_ghep.sql"), "utf8")
const SQL_148 = readFileSync(join(ROOT, "db/migrations/148_gan_tin_len_cloud.sql"), "utf8")
const VIEW_GAN = SQL_148.match(/CREATE OR REPLACE VIEW offer_registry_link AS[\s\S]*?\n;/)?.[0]
const CATCHUP = readFileSync(join(ROOT, "docs/ops/cloud-schema-catchup-2026-12-05-trang-du-an.sql"), "utf8")
const BANG = ["sale_offer_records", "areas", "asset_nodes", "source_registry"]
const PAGE = "src/app/(app)/[country]/[market]/projects/[projectSlug]/page.tsx"

// ---- jsdom ----
const dom = new JSDOM("<!doctype html><div id=root></div>", { url: "http://localhost:3456/vn/thu", pretendToBeVisual: true })
const w = dom.window as unknown as Omit<Window & typeof globalThis, "matchMedia"> & { ResizeObserver: unknown; matchMedia: unknown }
class RO { observe() {} unobserve() {} disconnect() {} }
w.ResizeObserver = RO
w.matchMedia = (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
Object.assign(globalThis, {
  window: w, self: w, document: w.document, HTMLElement: w.HTMLElement, Element: w.Element, Node: w.Node, MutationObserver: w.MutationObserver,
  ResizeObserver: RO, getComputedStyle: w.getComputedStyle.bind(w), requestAnimationFrame: w.requestAnimationFrame.bind(w), cancelAnimationFrame: w.cancelAnimationFrame.bind(w),
  IS_REACT_ACT_ENVIRONMENT: true, React,
})
for (const k of Object.getOwnPropertyNames(w)) if (/^HTML\w*Element$|^(KeyboardEvent|MouseEvent|Event|CustomEvent|Text|DocumentFragment|ShadowRoot|SVGElement|getSelection)$/.test(k)) Object.assign(globalThis, { [k]: (w as unknown as Record<string, unknown>)[k] })
Object.defineProperty(globalThis, "navigator", { value: w.navigator, configurable: true })
;(w.Element.prototype as unknown as { scrollIntoView: () => void }).scrollIntoView = () => {}
;(w.Element.prototype as unknown as { getAnimations: () => unknown[] }).getAnimations = () => []

// ---- Dữ liệu bịa ----
const MKT = "vn-thu", XA = "vn-thu-xa-a", MKT_KHAC = "vn-khac"
const TEN_MKT = "Thành phố Thử", TEN_XA = "Phường Thử A"
const TEN_NGUON = "NguonThatDa13"
const SO = "+84912345678"
const SO_DANG = ["+84912345678", "0912345678", "912345678", "0912 345 678"]
const URL_GOC = "https://nguon-goc-da13.example/bai"
const NGAY = "2026-12-01"
const TY = 1_000_000_000

let soTin = 0
/** Một tin hiện công khai (đủ năm trường lõi, mới); `over` ghi đè cột. Trả mã tin. */
async function tin(c: pg.Client, over: Record<string, unknown> = {}): Promise<string> {
  const id = `offer_da13_${++soTin}`
  const kind = (over.kind as string | undefined) ?? "sale"
  const v: Record<string, unknown> = {
    offer_id: id, source: "S03", kind, confidence: "high", first_seen: new Date(Date.now() - 3 * 864e5).toISOString(),
    last_seen: new Date(Date.now() - soTin * 1000).toISOString(), post_ids: [`p-${id}`], price_tier: "P1", property_type: "apartment",
    area_id: XA, area_m2: 60, bedrooms: 2, price_vnd: kind === "sale" ? 2 * TY + soTin * 1_000_000 : 12_000_000, n_reposts: 1, ...over,
  }
  const cot = Object.keys(v)
  await c.query(`INSERT INTO sale_offers (${cot.join(", ")}) VALUES (${cot.map((_, i) => `$${i + 1}`).join(", ")})`, cot.map((k) => v[k]))
  return id
}
type Muc = "du_an" | "phan_khu" | "toa" | "can"
/** Gắn tin vào dự án qua ba bảng gắn gốc; view 148 tự dựng nơi gắn. */
async function gan(c: pg.Client, offer: string, du: number, muc: Muc, ids: Ids) {
  await c.query(`INSERT INTO offer_project (offer_id, project_node_id, status, evidence) VALUES ($1, $2, 'mot_du_an', 'thu')`, [offer, du])
  if (muc === "phan_khu") await c.query(`INSERT INTO offer_building (offer_id, status, muc, subzone_node_id) VALUES ($1, 'gan', 'vung', $2)`, [offer, ids.phanKhu])
  if (muc === "toa") await c.query(`INSERT INTO offer_building (offer_id, status, muc, building_key, upi) VALUES ($1, 'gan', 'toa', 'bld_a1', 'upi-a1')`, [offer])
  if (muc === "can") await c.query(`INSERT INTO offer_unit (offer_id, status, muc, stack_key, floor, unit_key) VALUES ($1, 'gan', 'can', 'st-1', '12', 'u-1')`, [offer])
}
async function nut(c: pg.Client, slug: string, type = "project", parent: number | null = null): Promise<number> {
  return Number((await c.query(`INSERT INTO asset_nodes (node_type, name, slug, parent_id, area_ids) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [type, slug.replace(/-/g, " "), slug, parent, [MKT, XA]])).rows[0].id)
}
async function hoSo(c: pg.Client, id: number, slug: string, ten: string, o: Record<string, unknown> = {}) {
  const v: Record<string, unknown> = { project_node_id: id, slug, name: ten, market_area_id: MKT, ward_area_id: XA, eligibility_basis: ["S08-the-luat"], ...o }
  const cot = Object.keys(v)
  await c.query(`INSERT INTO project_public_profiles (${cot.join(", ")}) VALUES (${cot.map((_, i) => `$${i + 1}`).join(", ")})`, cot.map((k) => v[k]))
}

type Ids = { day: number; thieu: number; chiThue: number; ro: number; khongDat: number; phanKhu: number;
  ban: string[]; thue: string[]; an: string[]; tinRo: string }
const TEN_DAY = "Dự Án Đầy Đủ Da13"

/** Lược đồ ca: bảng gốc chép rỗng, view sale_offers (070), nơi gắn (148), bảng hồ sơ (DDL cloud), toà (bảng như cloud). */
async function dung(c: pg.Client): Promise<Ids> {
  await luocDoRieng(c, [...BANG, ...(await neuLaBang(c, "offer_price_rank"))], { tienTo: "da13a" })
  for (const r of ["anon", "authenticated"]) {
    if (!(await c.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [r])).rowCount) await c.query(`CREATE ROLE ${r} NOLOGIN`)
  }
  await c.query(SQL_070)
  await c.query(`CREATE TABLE offer_project (offer_id text, project_node_id bigint, status text, evidence text)`)
  await c.query(`CREATE TABLE offer_building (offer_id text, status text, muc text, building_key text, upi text, subzone_node_id bigint)`)
  await c.query(`CREATE TABLE offer_unit (offer_id text, status text, muc text, stack_key text, floor text, unit_key text)`)
  await c.query(`CREATE TABLE units (unit_key text, sub_id text)`)
  assert.ok(VIEW_GAN, "không đọc được view offer_registry_link của 148")
  await c.query(VIEW_GAN)
  await c.query(CATCHUP)
  await c.query(`CREATE TABLE registry_buildings (building_key text, region_node_id bigint, building_name text)`)
  await c.query(`INSERT INTO source_registry (code, real_name, label_vi) VALUES ('S07', $1, 'Nguồn thử')`, [TEN_NGUON])
  await c.query(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', $2, 'VN'), ($3, $1, 'submarket', $4, 'VN'),
    ($5, NULL, 'market', 'Thành phố Khác', 'VN')`, [MKT, TEN_MKT, XA, TEN_XA, MKT_KHAC])

  const day = await nut(c, "du-an-day-du")
  const phanKhu = await nut(c, "phan-khu-thu", "subzone", day)
  await c.query(`UPDATE asset_nodes SET name = 'Phân khu Thử' WHERE id = $1`, [phanKhu])
  await hoSo(c, day, "du-an-day-du", TEN_DAY, {
    investor: "CĐT Thử", legal_status: "Sở hữu lâu dài", project_scale: "12 ha", development_status: "Complete", sales_status: "OnSale",
    status_badge: "dang_mo_ban", building_count: 2, subzone_count: 1, cdt_price_min_vnd: 3 * TY, cdt_price_max_vnd: 5 * TY, cdt_price_as_of: NGAY,
    inventory_total: 20, inventory_available: 8, inventory_as_of: NGAY,
  })
  await c.query(`INSERT INTO registry_buildings VALUES ('bld_b2', $1, 'Toà B2'), ('bld_a1', $2, 'Toà A1')`, [phanKhu, day])
  const MUC: Muc[] = ["du_an", "phan_khu", "toa", "can"]
  const ban: string[] = [], thue: string[] = [], an: string[] = []
  for (let i = 0; i < 30; i++) { const o = await tin(c); ban.push(o); await gan(c, o, day, MUC[i % 4], { phanKhu } as Ids) }
  for (let i = 0; i < 3; i++) { const o = await tin(c, { kind: "rent_lt" }); thue.push(o); await gan(c, o, day, MUC[i], { phanKhu } as Ids) }
  for (const src of ["S02", "S02", "S08"]) { const o = await tin(c, { source: src }); an.push(o); await gan(c, o, day, "du_an", { phanKhu } as Ids) }

  const thieu = await nut(c, "du-an-thieu")
  await hoSo(c, thieu, "du-an-thieu", "Dự Án Thiếu Da13")
  const chiThue = await nut(c, "du-an-chi-thue")
  await hoSo(c, chiThue, "du-an-chi-thue", "Dự Án Chỉ Thuê Da13")
  for (let i = 0; i < 2; i++) await gan(c, await tin(c, { kind: "rent_lt" }), chiThue, "du_an", { phanKhu } as Ids)
  const ro = await nut(c, "du-an-ro")
  await hoSo(c, ro, "du-an-ro", "Dự Án Rò Da13", { investor: `Chủ đầu tư ${TEN_NGUON}`, project_scale: "Quy mô theo S08", legal_status: "Sổ hồng" })
  const tinRo = await tin(c, { seller_phone: SO, seller_name: "Người Bán Da13", street_raw: `Đường ${TEN_NGUON}`, listing_url: URL_GOC, price_vnd: 7_770_000_000 })
  await gan(c, tinRo, ro, "du_an", { phanKhu } as Ids)
  const khongDat = await nut(c, "du-an-khong-dat")
  return { day, thieu, chiThue, ro, khongDat, phanKhu, ban, thue, an, tinRo }
}

// ---- Pool của app đi qua client của ca, mỗi câu trong savepoint ----
let conn: pg.Client | null = null
let loiCau: [RegExp, string] | null = null
// offers-public (GC3) ghi lại pool.query LÚC NẠP để nhận ra pool bị thay; nạp nó SAU khi thay thì truyVan tưởng pool thật và, khi DB có
// VIEW offer_area_band (158), mở kết nối riêng ngoài giao dịch của ca → 0 tin cấy (CI #714 @1cbcbd5c). Mọi lần nạp mô-đun app
// trong tệp này đi qua napPoolGoc: pool.query là bản gốc đúng lúc mô-đun chạy thân, rồi trả lại bản giả.
const POOL_GOC = pool.query
async function napPoolGoc<T>(spec: string): Promise<T> {
  const gia = pool.query
  ;(pool as unknown as { query: unknown }).query = POOL_GOC
  try {
    return (await import(spec)) as T
  } finally {
    ;(pool as unknown as { query: unknown }).query = gia
  }
}
;(pool as unknown as { query: unknown }).query = async (sql: string, vals?: unknown[]) => {
  if (loiCau?.[0].test(sql)) throw Object.assign(new Error("lỗi thử"), { code: loiCau[1] })
  // Câu trễ của vùng Suspense (tin cùng tiêu chí ở Trang tin) chạy sau khi ca đã ROLLBACK: trả rỗng, không làm hỏng ca sau.
  if (!conn) return { rows: [], rowCount: 0 }
  await conn!.query("SAVEPOINT da13_q")
  try {
    const r = await conn!.query(sql, vals)
    await conn!.query("RELEASE SAVEPOINT da13_q")
    return r
  } catch (e) {
    await conn!.query("ROLLBACK TO SAVEPOINT da13_q")
    throw e
  }
}
// Nạp bản thật một lần ngay đây: mô-đun nào khác (not-found, thẻ tin) kéo offers-public trước thì vẫn dùng đúng bản này.
before(() => napPoolGoc("../src/lib/offers-public"))
async function withTx<T>(fn: (c: pg.Client, ids: Ids) => Promise<T>): Promise<T> {
  const c = new pg.Client({ connectionString: DB_URL })
  await c.connect()
  conn = c
  try {
    await c.query("BEGIN")
    return await fn(c, await dung(c))
  } finally {
    loiCau = null
    await c.query("ROLLBACK").catch(() => {})
    await c.end()
    conn = null
  }
}

// ---- Bản chép cho đột biến ----
const thuMuc = join(APP, "tests", `.da13-${process.pid}`)
after(async () => {
  rmSync(thuMuc, { recursive: true, force: true })
  await pool.end().catch(() => {})
})
let soBan = 0
function chep(rel: string, doi: [string, string][]): string {
  let src = readFileSync(join(APP, rel), "utf8")
  for (const [tu, thanh] of doi) {
    assert.ok(src.includes(tu), `bản chép không áp được: ${tu}`)
    src = src.replaceAll(tu, thanh)
  }
  src = src.replace(/from "\.\/([\w./-]+)"/g, (_m, ten: string) => {
    const goc = join(APP, dirname(rel), ten)
    let duoi = ".ts"
    try { readFileSync(`${goc}.tsx`); duoi = ".tsx" } catch { /* .ts */ }
    return `from "${pathToFileURL(goc + duoi).href}"`
  })
  mkdirSync(thuMuc, { recursive: true })
  const f = join(thuMuc, `ban-${++soBan}${rel.endsWith("x") ? ".tsx" : ".ts"}`)
  writeFileSync(f, `${rel.endsWith("x") ? `import React from "react"\n` : ""}${src}`)
  return pathToFileURL(f).href
}
type Params = { country: string; market: string; projectSlug: string }
type PageMod = {
  default: (p: unknown) => Promise<ReactElement>
  generateMetadata: (p: unknown) => Promise<{ title?: unknown; robots?: { index?: boolean; follow?: boolean } }>
}
const pageThat = () => napPoolGoc<PageMod>(pathToFileURL(join(APP, PAGE)).href)

// ---- Dựng ----
const laAsync = (t: unknown) => typeof t === "function" && (t as { constructor: { name: string } }).constructor.name === "AsyncFunction"
let RegionError: unknown
async function moRong(node: ReactNode): Promise<ReactNode> {
  if (Array.isArray(node)) return Promise.all(node.map(moRong))
  if (!isValidElement(node)) return node
  const props = node.props as Record<string, unknown> & { children?: ReactNode }
  if (laAsync(node.type)) return moRong(await (node.type as (p: unknown) => Promise<ReactNode>)(props))
  if (node.type === Suspense || node.type === RegionError) return moRong(props.children)
  // ReactNode nằm ở prop khác children (ProjectBody nhận vùng tin qua `offers`).
  const doi: Record<string, ReactNode> = {}
  for (const [k, v] of Object.entries(props)) if (k !== "children" && isValidElement(v)) doi[k] = await moRong(v)
  const con = props.children === undefined ? undefined : await moRong(props.children)
  if (!Object.keys(doi).length && con === undefined) return node
  return cloneElement(node as ReactElement<Record<string, unknown>>, doi, ...(con === undefined ? [] : [con]))
}
const AN_KHOI_JSON = new Set(["_owner", "_store", "_debugStack", "_debugTask", "_debugInfo", "_source"])
const jsonCay = (cay: unknown) => JSON.stringify(cay, (k, v) => (AN_KHOI_JSON.has(k) || typeof v === "function" || (k === "type" && typeof v !== "string") ? undefined : v))
function timProp<T>(node: ReactNode, ten: string): T | null {
  if (Array.isArray(node)) { for (const x of node) { const r = timProp<T>(x, ten); if (r) return r } return null }
  if (!isValidElement(node)) return null
  const p = node.props as Record<string, unknown> & { children?: ReactNode }
  if (p[ten] !== undefined) return p[ten] as T
  for (const v of Object.values(p)) if (isValidElement(v) || Array.isArray(v)) { const r = timProp<T>(v as ReactNode, ten); if (r) return r }
  return null
}
function timNut(node: ReactNode, khop: (n: ReactElement) => boolean): ReactElement | null {
  if (Array.isArray(node)) { for (const x of node) { const r = timNut(x, khop); if (r) return r } return null }
  if (!isValidElement(node)) return null
  if (khop(node)) return node
  for (const v of Object.values(node.props as Record<string, unknown>)) if (isValidElement(v) || Array.isArray(v)) { const r = timNut(v as ReactNode, khop); if (r) return r }
  return null
}

let goRoot: (() => Promise<void>) | null = null
async function ve(cay: ReactNode, params: Partial<Params> = {}) {
  if (goRoot) await goRoot()
  const { createRoot } = await import("react-dom/client")
  const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
  const { PathParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime")
  document.body.innerHTML = "<div id=root></div>"
  const root = createRoot(document.getElementById("root")!)
  const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
  await React.act(async () => {
    root.render(
      <AppRouterContext.Provider value={router as never}>
        <PathParamsContext.Provider value={params as never}>{cay}</PathParamsContext.Provider>
      </AppRouterContext.Provider>,
    )
  })
  goRoot = async () => { await React.act(async () => root.unmount()); goRoot = null }
}
const im = console.error
console.error = (...a: unknown[]) => {
  if (/unique "key"|not wrapped in act|Not implemented/.test(String(a[0]))) return
  im(...a)
}
type Mo = { html: string; text: string; json: string; tree: ReactNode; cay: ReactElement }
async function vao(mod: PageMod, slug: string, sp: Record<string, string> = {}, market = "thu"): Promise<Mo> {
  RegionError ??= (await import("../src/components/states/region-error")).RegionError
  const params: Params = { country: "vn", market, projectSlug: slug }
  const cay = await mod.default({ params: Promise.resolve(params), searchParams: Promise.resolve(sp) })
  const tree = await moRong(cay)
  await ve(tree, params)
  return { html: document.body.innerHTML, text: document.body.textContent ?? "", json: jsonCay(tree), tree, cay }
}
/** Mã của lối thoát Next (notFound → 404, permanentRedirect → 308 + đích); null khi trang dựng bình thường. */
async function loiThoat(mod: PageMod, slug: string, market = "thu", sp: Record<string, string> = {}): Promise<{ code: number; url?: string } | null> {
  try {
    await vao(mod, slug, sp, market)
    return null
  } catch (e) {
    const d = String((e as { digest?: string }).digest ?? "")
    if (d.startsWith("NEXT_HTTP_ERROR_FALLBACK;404")) return { code: 404 }
    if (d.startsWith("NEXT_REDIRECT")) { const x = d.split(";"); return { code: Number(x[3]), url: x[2] } }
    throw e
  }
}

// ---------- E4 / AC-4 ----------
test("DA13-E4/du-an-day-du-va-du-an-thieu", async () => {
  await withTx(async () => {
    const mod = await pageThat()
    const a = await vao(mod, "du-an-day-du")
    assert.match(a.text, new RegExp(TEN_DAY), "E4 đủ: tên dự án")
    assert.match(a.text, new RegExp(`${TEN_XA}, ${TEN_MKT}`), "E4 đủ: «phường, thị trường»")
    assert.match(a.text, /Đang mở bán/, "E4 đủ: huy hiệu")
    assert.match(a.text, /Tin đang rao\s*33/, "E4 đủ: ô Tin đang rao = 30 bán + 3 thuê (S02, S08 không tính)")
    assert.match(a.text, /30 bán · 3 cho thuê/, "E4 đủ: dòng chân ô tin")
    assert.match(a.text, /Toà\s*2\s*Theo danh bạ/, "E4 đủ: ô Toà")
    assert.match(a.text, /Căn chủ đầu tư còn\s*8\s*Trên 20 căn trong quỹ/, "E4 đủ: ô Căn CĐT")
    assert.ok(a.text.includes(`${fmtCompact(3 * TY)} – ${fmtCompact(5 * TY)}`), "E4 đủ: ô Giá CĐT")
    const dl = document.querySelector("dl")
    assert.ok(dl, "E4 đủ: khối Thông tin dự án")
    const facts = Object.fromEntries([...dl.querySelectorAll("div")].map((d) => [d.querySelector("dt")?.textContent, d.querySelector("dd")?.textContent]))
    assert.deepEqual(facts, { "Chủ đầu tư": "CĐT Thử", "Pháp lý": "Sở hữu lâu dài", "Quy mô": "12 ha", "Tình trạng": "Đã bàn giao", "Phân khu": "Phân khu Thử" })
    const toa = [...document.querySelectorAll('ul[aria-label$="toà"] li')].map((li) => li.textContent)
    assert.deepEqual(toa, ["Toà A1", "Toà B2"], "E4 đủ: danh sách toà")
    // Đáp án viết tay (vòng 1: so với fmtVnDate(NGAY) là so với chính hàm lỗi, ra «—» cả hai bên).
    assert.ok(a.text.includes("cập nhật 2026-12-01."), "E4 đủ: dòng nguồn có ngày bản chụp")
    assert.doesNotMatch(a.text, /cập nhật —/, "E4 đủ: dòng nguồn không được in «—»")

    const b = await vao(mod, "du-an-thieu")
    const dd = [...document.querySelectorAll("dl dd")].map((x) => x.textContent)
    assert.deepEqual(dd, Array(5).fill("Chưa có thông tin"), "E4 thiếu: năm ô «Chưa có thông tin»")
    assert.match(b.text, /Chưa có danh sách toà/, "E4 thiếu: khối Toà trống có chữ")
    assert.doesNotMatch(b.text, /theo danh mục chủ đầu tư/, "E4 thiếu: không dòng nguồn")
    assert.doesNotMatch(b.text, /Đang mở bán|Đã bàn giao/, "E4 thiếu: không huy hiệu")
  })
})

// ---------- E5 / AC-5 ----------
test("DA13-E5/404-308-noindex", async () => {
  await withTx(async () => {
    const mod = await pageThat()
    assert.equal(await loiThoat(mod, "du-an-day-du"), null, "E5: dự án đạt dựng 200")
    for (const slug of ["du-an-khong-dat", "phan-khu-thu", "khong-co-that", "%2e%2e", "Du-An-Day-Du", "du an", "du-an%2Fday"]) {
      assert.deepEqual(await loiThoat(mod, slug), { code: 404 }, `E5: «${slug}» phải 404`)
    }
    assert.deepEqual(await loiThoat(mod, "du-an-day-du", "khac"), { code: 308, url: "/vn/thu/projects/du-an-day-du" }, "E5: thị trường sai → 308")
    const meta = await mod.generateMetadata({ params: Promise.resolve({ country: "vn", market: "thu", projectSlug: "du-an-day-du" }) })
    assert.deepEqual(meta.robots, { index: false, follow: false }, "E5: noindex")
    // Đột biến bỏ kiểm thị trường: thị trường sai vẫn dựng → phép đo trên đỏ.
    const dotBien = await napPoolGoc<PageMod>(chep(PAGE, [["if (`${country}-${market}` !== p.market.id)", "if (false)"]]))
    assert.equal(await loiThoat(dotBien, "du-an-day-du", "khac"), null, "đột biến bỏ kiểm thị trường không đổi kết quả — phép đo không phân biệt")
  })
})

// ---------- E6 / AC-6 ----------
test("DA13-E6/tin-cua-du-an", async () => {
  await withTx(async (_c, ids) => {
    const mod = await pageThat()
    const rowsOf = (m: Mo) => timProp<PublicOffer[]>(m.tree, "rows") ?? []
    const t1 = rowsOf(await vao(mod, "du-an-day-du"))
    assert.equal(t1.length, 24, "E6: trang 1 có 24 thẻ")
    assert.ok(document.querySelector("section#tin"), "E6: vùng tin có neo #tin")
    const t2 = rowsOf(await vao(mod, "du-an-day-du", { page: "2" }))
    assert.equal(t2.length, 6, "E6: trang 2 có 6 thẻ")
    assert.deepEqual([...t1, ...t2].map((o) => o.offerId).sort(), [...ids.ban].sort(), "E6: tập tin bán = danh sách viết tay")
    const thue = rowsOf(await vao(mod, "du-an-day-du", { kind: "rent" }))
    assert.deepEqual(thue.map((o) => o.offerId).sort(), [...ids.thue].sort(), "E6: tin thuê")
    for (const o of [...t1, ...t2, ...thue]) assert.ok(!ids.an.includes(o.offerId), `E6: tin S02/S08 ${o.offerId} lọt`)
    // Review Focus 4: trang vượt, âm, chữ → kẹp; loại lạ → Bán.
    assert.equal(rowsOf(await vao(mod, "du-an-day-du", { page: "99" })).length, 6, "page=99 kẹp về trang cuối")
    assert.equal(rowsOf(await vao(mod, "du-an-day-du", { page: "-3" })).length, 24, "page âm → trang 1")
    assert.equal(rowsOf(await vao(mod, "du-an-day-du", { page: "abc" })).length, 24, "page chữ → trang 1")
    assert.equal(rowsOf(await vao(mod, "du-an-day-du", { kind: "xyz" })).length, 24, "kind lạ → Bán")
    // Đổi loại về trang 1: liên kết sang loại kia không mang `page`.
    await vao(mod, "du-an-chi-thue")
    const sang = document.querySelector('a[href*="kind=rent"]')?.getAttribute("href") ?? ""
    assert.equal(sang, "/vn/thu/projects/du-an-chi-thue?kind=rent#tin", "E6: đổi loại về trang 1")
    // Đối chứng dương: trang Bán của thị trường thấy tin của dự án; cùng bộ lọc công khai.
    const op = await napPoolGoc<typeof import("../src/lib/offers-public")>("../src/lib/offers-public")
    const f = { ...op.parseOfferFilters(new URLSearchParams()), kind: "sale" as const }
    assert.equal(await op.countPublicOffers(MKT, f), 31, "đối chứng: trang Bán thị trường = 30 tin dự án + 1 tin dự án rò")
    assert.equal(await op.countPublicOffers(null, f, String(ids.day)), 30)
    // Đột biến bỏ lọc nguồn công khai: tin S02, S08 lọt vào đếm của dự án.
    const db = await napPoolGoc<typeof op>(chep("src/lib/offers-public.ts", [["  AND o.source = ANY(ARRAY[${OFFER_PORTAL_SOURCES.map((s) => `'${s}'`).join(\", \")}]::text[])\n", ""]]))
    assert.notEqual(await db.countPublicOffers(null, f, String(ids.day)), 30, "đột biến bỏ lọc nguồn không đổi số — phép đo không phân biệt")
  })
})

// ---------- E7 / AC-7 ----------
test("DA13-E7/khong-lo-nguon-sdt", async () => {
  await withTx(async () => {
    const mod = await pageThat()
    const m = await vao(mod, "du-an-ro")
    assert.match(m.text, /Dự Án Rò Da13/, "đối chứng: trang dựng đúng dự án cấy")
    assert.ok(m.text.includes(fmtCompact(7_770_000_000)), "đối chứng: thẻ tin cấy có mặt")
    const NF = (await import(pathToFileURL(join(APP, PAGE.replace("page.tsx", "not-found.tsx"))).href)) as { default: () => ReactElement }
    await ve(<NF.default />, { country: "vn", market: "thu" })
    const nf = document.body.innerHTML
    assert.match(nf, /Không tìm thấy dự án/)
    assert.match(nf, /href="\/vn\/thu"/, "404 có nút về thị trường")
    for (const [ten, noiDung] of [["HTML", m.html], ["payload", m.json], ["404", nf]] as const) {
      assert.ok(!noiDung.includes(TEN_NGUON), `E7 ${ten}: tên nguồn`)
      assert.doesNotMatch(noiDung, /\bS\d{2}\b/, `E7 ${ten}: mã S0x`)
      for (const so of SO_DANG) assert.ok(!noiDung.includes(so), `E7 ${ten}: SĐT ${so}`)
      assert.ok(!noiDung.includes("nguon-goc-da13"), `E7 ${ten}: URL bài gốc`)
    }
  })
})

// ---------- E10 / AC-8 (vùng tin) ----------
test("DA13-E10/vung-tin-ba-trang-thai", async () => {
  await withTx(async () => {
    const mod = await pageThat()
    RegionError ??= (await import("../src/components/states/region-error")).RegionError
    const cay = await mod.default({ params: Promise.resolve({ country: "vn", market: "thu", projectSlug: "du-an-day-du" }), searchParams: Promise.resolve({}) })
    const sus = timNut(cay, (n) => n.type === Suspense)
    assert.ok(sus, "vùng tin không bọc Suspense")
    await ve((sus.props as { fallback: ReactNode }).fallback)
    assert.ok(document.querySelector('[aria-busy="true"][aria-label="Đang tải tin"]'), "E10: đang tải có Skeleton")
    assert.ok(document.querySelectorAll('[data-slot="skeleton"]').length >= 6, "E10: Skeleton đúng bố cục lưới")
    const re = timNut(cay, (n) => n.type === RegionError)
    assert.ok(re, "vùng tin không bọc RegionError")
    const RE = RegionError as React.ComponentType<{ what: string; children: ReactNode }>
    const Nem = () => { throw new Error("da13-thu") }
    const im2 = console.error
    console.error = () => {}
    try {
      await ve(<RE what={(re.props as { what: string }).what}><Nem /></RE>)
      assert.match(document.body.textContent ?? "", /Không tải được tin/, "E10: lỗi có «Không tải được tin»")
      assert.ok([...document.querySelectorAll("button")].some((b) => /Thử lại/.test(b.textContent ?? "")), "E10: nút «Thử lại»")
    } finally {
      console.error = im2
    }
    const tr = await vao(mod, "du-an-chi-thue")
    assert.match(tr.text, /Chưa có tin bán ở Dự Án Chỉ Thuê Da13/, "E10: trống")
    assert.ok([...document.querySelectorAll("a")].some((a) => /Xem tin cho thuê/.test(a.textContent ?? "")), "E10: trống có nút sang loại kia")
  })
})


// ---------- E16 / AC-11 ----------
test("DA13-E16/ten-du-an-thanh-lien-ket", async () => {
  await withTx(async (c, ids) => {
    if (!(await c.query(`SELECT to_regclass('offer_price_rank') IS NOT NULL AS co`)).rows[0].co) {
      await c.query(`CREATE TABLE offer_price_rank (offer_id text PRIMARY KEY, kind text NOT NULL, property_type text, bedrooms int, thuoc text,
        gia_tri numeric, cap text, nut text, pn_nhom int, n int, trung_vi numeric, p20 numeric, hang_pct numeric(5,1), duoi_trung_vi_pct numeric(7,1),
        nhan text, can_xac_minh boolean NOT NULL DEFAULT false, ly_do text, computed_at timestamptz NOT NULL DEFAULT now(), run_id text NOT NULL)`)
    }
    // Hai tin cùng có tên dự án (dòng hạng cấp dự án): một dự án có hồ sơ công khai, một dự án không có.
    const coTrang = ids.ban[0]
    const khongTrang = await tin(c)
    await c.query(`INSERT INTO offer_price_rank (offer_id, kind, cap, nut, run_id) VALUES ($1, 'sale', 'du_an', $2, 'da13'), ($3, 'sale', 'du_an', $4, 'da13')`,
      [coTrang, String(ids.day), khongTrang, String(ids.khongDat)])
    const op = await napPoolGoc<typeof import("../src/lib/offers-public")>("../src/lib/offers-public")
    const { OfferCard } = await import("../src/components/listing/offer-card")
    const { OfferBody } = await import("../src/components/listing/offer-body")
    const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime")
    const { PathnameContext, SearchParamsContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime")
    const router = { refresh() {}, push() {}, replace() {}, back() {}, forward() {}, prefetch() {} }
    const html = (el: ReactNode) => renderToString(
      <AppRouterContext.Provider value={router as never}>
        <PathnameContext.Provider value="/vn/thu/listings/sale">
          <SearchParamsContext.Provider value={new URLSearchParams() as never}>{el}</SearchParamsContext.Provider>
        </PathnameContext.Provider>
      </AppRouterContext.Provider>,
    )
    const HREF = "/vn/thu/projects/du-an-day-du"
    const LINK = new RegExp(`<a[^>]*href="${HREF}"[^>]*>du an day du</a>`)
    const f = { ...op.parseOfferFilters(new URLSearchParams()), kind: "sale" as const, limit: 100, offset: 0 }
    const rows = (await op.getPublicOffers(MKT, f, true)).rows
    const a = rows.find((o) => o.offerId === coTrang)
    const b = rows.find((o) => o.offerId === khongTrang)
    assert.ok(a && b, "hai tin cấy phải có trên trang Bán")
    assert.equal(a.projectHref, HREF)
    assert.match(html(<OfferCard offer={a} wardHref={null} />), LINK, "E16 thẻ: dự án có hồ sơ → tên là liên kết trang dự án")
    const theB = html(<OfferCard offer={b} wardHref={null} />)
    assert.match(theB, /du an khong dat · /, "E16 thẻ: dự án không hồ sơ vẫn hiện tên")
    assert.doesNotMatch(theB, /\/projects\//, "E16 thẻ: dự án không hồ sơ → chữ thường, không thẻ a")
    const da = await op.getPublicOffer(coTrang)
    const db = await op.getPublicOffer(khongTrang)
    assert.ok(da && db)
    assert.match(html(<OfferBody offer={da} />), LINK, "E16 Trang tin: dự án có hồ sơ → tên là liên kết")
    const tinB = html(<OfferBody offer={db} />)
    assert.match(tinB, /du an khong dat/, "E16 Trang tin: dự án không hồ sơ vẫn hiện tên")
    assert.doesNotMatch(tinB, /\/projects\//, "E16 Trang tin: dự án không hồ sơ → chữ thường")
  })
})
