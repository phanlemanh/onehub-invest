// phan-khu-thay-cum.test.tsx — hồ sơ phan-khu-thay-cum (DA83): dòng «Phân khu» của trang dự án và trang tin chỉ in phân khu có tên riêng.
// Lược đồ tạm trên DB của riêng lượt, đọc bằng bộ nạp thật, dựng HTML thật. Nút của Vinhomes Ocean Park 1 lấy từ số đo nền của hồ sơ
// (evidence/do-nen.json), danh sách đúng là rang/ten-da-duyet.json do người duyệt chốt; sáu tin là tin cấy, kỳ vọng viết tay.
// Chạy: cd app && bash ../db/db-thu.sh oneinvest_suite_da83 --chay node --import tsx --test tests/phan-khu-thay-cum.test.tsx
import assert from "node:assert/strict"
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { after, before, test } from "node:test"
import { pathToFileURL } from "node:url"
import pg from "pg"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime"

import { OFFER_BLOCK_LABEL, OFFER_SUBZONE_LABEL } from "../src/lib/offers-filters"
import { KIND, PROPERTY_TYPE } from "../src/lib/vocab.generated"

const GOC = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const S = `da83_${process.pid}`
const u = new URL(GOC)
u.searchParams.set("options", `-c search_path=${S}`)
process.env.DATABASE_URL = u.toString()
const admin = new pg.Client({ connectionString: GOC })
const APP = resolve(import.meta.dirname, "..")
const HO_SO = resolve(APP, "../_acceptance/phan-khu-thay-cum")
const THU_MUC = join(APP, "tests", `.da83-${process.pid}`)

type NutNen = { id: number; node_type: string; name: string; aliases: string[]; parent_id: number; du_an_id: number; nghi: boolean }
const NEN = (JSON.parse(readFileSync(join(HO_SO, "evidence/do-nen.json"), "utf8")).nut as NutNen[]).filter((n) => [1, 16].includes(n.du_an_id))
const DUYET = JSON.parse(readFileSync(join(HO_SO, "rang/ten-da-duyet.json"), "utf8")).ten as Record<string, string[]>
const nutTen = (duAn: number, ten: string) => {
  const n = NEN.find((x) => x.du_an_id === duAn && x.name === ten && !x.nghi)
  assert.ok(n, `số đo nền không có nút «${ten}» của dự án ${duAn}`)
  return n.id
}

const MKT = "vn-da83", XA = "vn-da83-xa"
const DU_AN = [[1, "da83-ocean-park-1"], [16, "da83-grand-park"], [9001, "da83-khong-phan-khu"], [9002, "da83-chi-loai-hang"]] as const

// Sáu tin cấy của E7(a): nơi gắn, chữ theo tin đăng, các dòng Toà và Phân khu phải in.
type Tin = { id: string; ten: string; nut?: number; toa?: string; post?: string; mong: [string, string][] }
const TIN: Tin[] = [
  { id: "offer_da83_cum", ten: "cum", nut: nutTen(1, "S1"), mong: [["Phân khu", "The Sapphire"]] },
  { id: "offer_da83_phan_khu", ten: "phan-khu", nut: nutTen(1, "The Zurich"), mong: [["Phân khu", "The Zurich"]] },
  { id: "offer_da83_loai_co_chu", ten: "loai-hang-co-chu", nut: nutTen(1, "TMDV"), post: "Khu shop", mong: [[OFFER_SUBZONE_LABEL, "Khu shop"]] },
  { id: "offer_da83_loai_khong_chu", ten: "loai-hang-khong-chu", nut: nutTen(1, "TMDV"), mong: [] },
  { id: "offer_da83_toa_cum", ten: "toa-duoi-cum", toa: "bld_da83_s101", post: "Sapphire", mong: [["Toà", "S1.01"], [OFFER_SUBZONE_LABEL, "Sapphire"]] },
  { id: "offer_da83_building", ten: "nut-building", nut: nutTen(16, "The Beverly"), mong: [["Phân khu", "The Beverly"]] },
]

type Offers = typeof import("../src/lib/offers-public")
type Projects = typeof import("../src/lib/projects-public")
let offers: Offers
let projects: Projects
let body: typeof import("../src/components/listing/offer-body")
let pool: typeof import("../src/lib/db").pool

const ROUTER = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} }
const ve = (el: unknown) => renderToString(createElement(AppRouterContext.Provider, { value: ROUTER as never },
  createElement(PathnameContext.Provider, { value: "/vn/da83/listings/sale" },
    createElement(SearchParamsContext.Provider, { value: new URLSearchParams("") as never }, el as never))))
const chu = (h: string) => h.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()
const dongToaPk = (h: string) => [...h.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)]
  .map((m) => [chu(m[1]), chu(m[2])] as [string, string]).filter(([k]) => /^(Toà|Phân khu)/.test(k))

/** Lệch của trang tin trên sáu tin cấy, đọc bằng bộ nạp `ban`. */
async function lechTin(ban: Offers): Promise<string[]> {
  const loi: string[] = []
  const gia = (d: [string, string][]) => d.map(([k, v]) => `${k}: ${v}`).join(" · ") || "không dòng nào"
  for (const t of TIN) {
    const d = await ban.getPublicOffer(t.id)
    assert.ok(d, `không đọc được trang tin ${t.id}`)
    const ra = dongToaPk(ve(createElement(body.OfferBody, { offer: d })))
    if (gia(ra) !== gia(t.mong)) loi.push(`${t.ten}: ${gia(ra)}, chờ ${gia(t.mong)}`)
  }
  return loi
}

/** Bản chép của một tệp `src/lib`, thay đúng một chỗ, đặt trong thư mục tạm của lượt. */
async function banSao<T>(tep: string, cu: string, moi: string): Promise<T> {
  const src = readFileSync(join(APP, "src/lib", tep), "utf8")
  assert.equal(src.split(cu).length, 2, `${tep}: chỗ thay phải có đúng một lần`)
  mkdirSync(THU_MUC, { recursive: true })
  const ra = join(THU_MUC, tep)
  writeFileSync(ra, src.replace(cu, () => moi).replace(/from "\.\//g, 'from "../../src/lib/'))
  return (await import(pathToFileURL(ra).href)) as T
}

before(async () => {
  await admin.connect()
  await admin.query(`CREATE SCHEMA "${S}"`)
  for (const t of ["areas", "asset_nodes", "source_registry", "sale_offers", "project_public_profiles"]) await admin.query(`CREATE TABLE "${S}".${t} (LIKE public.${t} INCLUDING DEFAULTS)`)
  await admin.query(`ALTER TABLE "${S}".sale_offers ADD COLUMN IF NOT EXISTS building_name_post text, ADD COLUMN IF NOT EXISTS subdivision_name_post text`)
  await admin.query(`CREATE TABLE "${S}".offer_registry_link (offer_id text, project_node_id bigint, muc text, building_key text, subzone_node_id bigint)`)
  await admin.query(`CREATE TABLE "${S}".registry_buildings (building_key text, region_node_id bigint, building_name text)`)
  await admin.query(`INSERT INTO "${S}".areas (id, region_type, name, country_code, parent_id) VALUES ($1, 'market', 'Thành phố Thử', 'vn', NULL), ($2, 'submarket', 'Phường Thử', 'vn', $1)`, [MKT, XA])
  // Bảng nguồn rỗng thì bộ che coi mọi chữ là định danh: phải có một dòng.
  await admin.query(`INSERT INTO "${S}".source_registry (code, real_name, label_vi) VALUES ('S07', 'nguonthuda83', 'Nguồn thử')`)
  const nut = (id: number, type: string, ten: string, cha: number | null, aliases: string[], nghi: boolean) =>
    admin.query(`INSERT INTO "${S}".asset_nodes (id, node_type, name, slug, parent_id, aliases, meta) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, type, ten, `da83-nut-${id}`, cha, aliases, nghi ? { nghi: true } : {}])
  for (const [id, slug] of DU_AN) {
    await nut(id, "project", `Dự án thử ${id}`, null, [], false)
    await admin.query(`INSERT INTO "${S}".project_public_profiles (project_node_id, slug, name, market_area_id, ward_area_id) VALUES ($1, $2, $3, $4, $5)`, [id, slug, `Dự án thử ${id}`, MKT, XA])
  }
  for (const n of NEN) await nut(n.id, n.node_type, n.name, n.parent_id, n.aliases, n.nghi)
  await nut(9003, "subzone", "TMDV", 9002, ["tmdv"], false)
  await admin.query(`INSERT INTO "${S}".registry_buildings VALUES ('bld_da83_s101', $1, 'S1.01')`, [nutTen(1, "S1")])
  for (const [i, t] of TIN.entries()) {
    const luc = (ms: number) => new Date(Date.now() - ms).toISOString()
    await admin.query(`INSERT INTO "${S}".sale_offers (offer_id, kind, property_type, price_vnd, area_m2, price_perm2, bedrooms, area_id, source, first_seen, last_seen, subdivision_name_post)
      VALUES ($1, $2, $3, 2000000000, 50, 40000000, 2, $4, 'S03', $5, $6, $7)`, [t.id, KIND.sale, PROPERTY_TYPE.apartment, XA, luc(86_400_000), luc(3_600_000 + i * 60_000), t.post ?? null])
    await admin.query(`INSERT INTO "${S}".offer_registry_link VALUES ($1, $2, $3, $4, $5)`, [t.id, t.ten === "nut-building" ? 16 : 1, t.toa ? "toa" : "phan_khu", t.toa ?? null, t.nut ?? null])
  }
  offers = await import("../src/lib/offers-public")
  projects = await import("../src/lib/projects-public")
  body = await import("../src/components/listing/offer-body")
  pool = (await import("../src/lib/db")).pool
})

after(async () => {
  rmSync(THU_MUC, { recursive: true, force: true })
  await pool?.end().catch(() => {})
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`)
  await admin.end()
})

const tenTren = async (ban: Projects, slug: string) => {
  const p = await ban.getPublicProject(slug)
  assert.ok(p, `không đọc được dự án ${slug}`)
  return p.subzones
}

test("DA83-trang/du-an: Ocean Park 1 ra 13 tên, Grand Park 11 tên đã duyệt; dự án không phân khu và dự án chỉ có loại hàng ra rỗng", async () => {
  for (const [id, so] of [[1, 13], [16, 11]] as const) {
    const ra = await tenTren(projects, DU_AN.find((d) => d[0] === id)![1])
    assert.equal(ra.length, so)
    assert.deepEqual([...ra].sort(), [...DUYET[id]].sort(), `dự án ${id}`)
  }
  assert.deepEqual(await tenTren(projects, "da83-khong-phan-khu"), [])
  assert.deepEqual(await tenTren(projects, "da83-chi-loai-hang"), [])
})

test("DA83-trang/du-an-chieu-do: bỏ luật thì Ocean Park 1 ra 25 tên, Grand Park 23 tên", async () => {
  const cu = await banSao<Projects>("projects-public.ts", "return tenPhanKhuCuaDuAn(rows);", "return rows.map((r) => r.name);")
  assert.deepEqual([(await tenTren(cu, "da83-ocean-park-1")).length, (await tenTren(cu, "da83-grand-park")).length], [25, 23])
  // Danh bạ có 24 nút phân khu ở Grand Park; cụm «S10» trùng dạng mã nguồn S0x nên bộ lọc chữ của trang (MA_NGUON) đã giấu sẵn.
  assert.equal(NEN.filter((n) => n.du_an_id === 16 && n.node_type === "subzone").length, 24)
  assert.ok(NEN.some((n) => n.du_an_id === 16 && n.name === "S10") && !(await tenTren(cu, "da83-grand-park")).includes("S10"))
})

test("DA83-tin/sau-tin: sáu tin cấy in đúng dòng Toà và Phân khu", async () => {
  assert.equal(TIN.length, 6)
  assert.equal(new Set([OFFER_BLOCK_LABEL, OFFER_SUBZONE_LABEL, "Toà", "Phân khu"]).size, 4, "nhãn theo tin đăng khác nhãn trơn")
  assert.deepEqual(await lechTin(offers), [])
})

test("DA83-tin/chieu-do: in thẳng tên nút như trước thì tin ở cụm và tin ở loại hàng đỏ", async () => {
  const cu = await banSao<Offers>("offers-public.ts", "return tenPhanKhuTrangTin(nodeId, rows);", "return rows.find((r) => String(r.id) === nodeId)?.name ?? null;")
  assert.deepEqual(await lechTin(cu), [
    "cum: Phân khu: S1, chờ Phân khu: The Sapphire",
    `loai-hang-co-chu: Phân khu: TMDV, chờ ${OFFER_SUBZONE_LABEL}: Khu shop`,
    "loai-hang-khong-chu: Phân khu: TMDV, chờ không dòng nào",
  ])
})
