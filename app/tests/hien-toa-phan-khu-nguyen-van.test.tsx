// hien-toa-phan-khu-nguyen-van.test.tsx — hồ sơ hien-toa-phan-khu-nguyen-van (PL37). Mỗi ca mang tiền tố «PL37-AC-<n> ».
// Chạy trên lược đồ tạm của DB riêng lượt (db/db-thu.sh oneinvest_suite_pl37a --chay): bảng dựng bằng LIKE từ lược đồ thật, tin nạp
// qua bảng thật rồi đọc bằng loader thật (offers-public.ts) và dựng HTML thật. Kỳ vọng viết tay từ fixture. Tên, số đều giả. Mã tin mang
// tiền tố offer_ (loader trả null cho mã khác khuôn OFFER_ID).
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { after, before, test } from "node:test"
import pg from "pg"
import { createElement } from "react"
import { renderToString } from "react-dom/server"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime"

import { OFFER_BLOCK_LABEL, OFFER_SUBZONE_LABEL } from "../src/lib/offers-filters"
import { KIND, PROPERTY_TYPE } from "../src/lib/vocab.generated"

const GOC = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const S = `pl37_${process.pid}`
const urlOf = (sc: string) => {
  const u = new URL(GOC)
  u.searchParams.set("options", `-c search_path=${sc}`)
  return u.toString()
}
process.env.DATABASE_URL = urlOf(S)
const TEN_NGUON = "nguonthupl37"
const admin = new pg.Client({ connectionString: GOC })
const PH = "vn-plx-p1"
let offers: typeof import("../src/lib/offers-public")
let body: typeof import("../src/components/listing/offer-body")
let pool: typeof import("../src/lib/db").pool

async function nap(tins: readonly { id: string; over?: Record<string, unknown> }[]) {
  for (const [i, t] of tins.entries()) {
    const r: Record<string, unknown> = {
      offer_id: t.id, kind: KIND.sale, property_type: PROPERTY_TYPE.apartment, price_vnd: 2_000_000_000, area_m2: 50,
      price_perm2: 40_000_000, bedrooms: 2, area_id: PH, source: "S03", first_seen: new Date(Date.now() - 86_400_000).toISOString(),
      last_seen: new Date(Date.now() - 3_600_000 - i * 60_000).toISOString(), ...t.over,
    }
    const k = Object.keys(r)
    await admin.query(`INSERT INTO "${S}".sale_offers (${k.map((c) => `"${c}"`).join(",")}) VALUES (${k.map((_, j) => `$${j + 1}`).join(",")})`,
      k.map((c) => r[c]))
  }
}

const ROUTER = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} }
const ve = (el: unknown) => renderToString(createElement(AppRouterContext.Provider, { value: ROUTER as never },
  createElement(PathnameContext.Provider, { value: "/vn/plx/listings/sale" },
    createElement(SearchParamsContext.Provider, { value: new URLSearchParams("") as never }, el as never))))
const chu = (html: string) => html.replace(/<!-- -->/g, "").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim()
function thongSo(html: string): [string, string][] {
  return [...html.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/g)].map((m) => [chu(m[1]), chu(m[2])])
}
const dongToaPk = (html: string) => thongSo(html).filter(([k]) => /^(Toà|Phân khu)/.test(k))

const trangTin = async (id: string) => {
  const d = await offers.getPublicOffer(id)
  assert.ok(d, `không đọc được Trang tin ${id}`)
  return ve(createElement(body.OfferBody, { offer: d! }))
}

// Sáu tin viết trước của AC-5 và kỳ vọng viết tay.
const SAU_TIN = [
  { id: "offer_pl37_co_br", over: { block_raw: "S1.01" }, mong: [[OFFER_BLOCK_LABEL, "S1.01"]] },
  { id: "offer_pl37_toa_doc", over: { building_name_post: "S2.05" }, mong: [[OFFER_BLOCK_LABEL, "S2.05"]] },
  { id: "offer_pl37_ca_hai", over: { block_raw: "S1.01", building_name_post: "S2.05" }, mong: [[OFFER_BLOCK_LABEL, "S1.01"]] },
  { id: "offer_pl37_chi_pk", over: { subdivision_name_post: "The Rainbow" }, mong: [[OFFER_SUBZONE_LABEL, "The Rainbow"]] },
  { id: "offer_pl37_toa_pk", over: { building_name_post: "S2.05", subdivision_name_post: "The Rainbow" }, mong: [[OFFER_BLOCK_LABEL, "S2.05"], [OFFER_SUBZONE_LABEL, "The Rainbow"]] },
  { id: "offer_pl37_khong", over: {}, mong: [] },
] as const

// Một lược đồ, ba trạng thái theo thứ tự ca: (1) có hai cột, chưa có bảng gắn VT1 → (2) thêm bảng gắn → (3) bỏ hai cột (cloud chưa DDL).
before(async () => {
  await admin.connect()
  // DB của riêng lượt chép từ DB máy thu, chưa có migration chưa gộp: áp 159 (chạy lại an toàn) để public.sale_offers có hai cột PL37.
  await admin.query(readFileSync(new URL("../../db/migrations/159_nguyen_van_theo_tin.sql", import.meta.url), "utf8"))
  await admin.query(`CREATE SCHEMA "${S}"`)
  for (const t of ["areas", "asset_nodes", "source_registry"]) await admin.query(`CREATE TABLE "${S}".${t} (LIKE public.${t} INCLUDING DEFAULTS)`)
  // sale_offers của máy thu là view: LIKE nhận view, bảng tạm có đủ cột kể cả hai cột PL37.
  await admin.query(`CREATE TABLE "${S}".sale_offers (LIKE public.sale_offers INCLUDING DEFAULTS)`)
  await admin.query(`INSERT INTO "${S}".areas (id, region_type, name, country_code, parent_id) VALUES
    ('vn-plx', 'market', 'Thành phố X', 'vn', NULL), ('${PH}', 'submarket', 'Phường Một', 'vn', 'vn-plx')`)
  await admin.query(`INSERT INTO "${S}".source_registry (code, real_name, label_vi) VALUES ('S07', $1, 'Nguồn thử')`, [TEN_NGUON])
  await nap([...SAU_TIN, { id: "offer_pl37_nguon", over: { building_name_post: `toà ${TEN_NGUON} S2` } },
    { id: "offer_pl37_g_toa", over: { block_raw: "S1.01", building_name_post: "S2.05" } },
    { id: "offer_pl37_g_vung", over: { subdivision_name_post: "The Rainbow" } },
    { id: "offer_pl37_g_khong_ten", over: { block_raw: "S3.03" } }])
  offers = await import("../src/lib/offers-public")
  body = await import("../src/components/listing/offer-body")
  pool = (await import("../src/lib/db")).pool
})

after(async () => {
  await pool?.end().catch(() => {})
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`)
  await admin.end()
})

/** DDL trên lược đồ thử, thử lại khi gặp deadlock 40P01 (suite app chạy 8 tệp song song trên cùng DB). */
async function ddl(sql: string) {
  for (let lan = 1; ; lan++) {
    try {
      await admin.query("SET lock_timeout = '20s'")
      return await admin.query(sql)
    } catch (e) {
      if ((e as { code?: string }).code !== "40P01" || lan >= 5) throw e
      await new Promise((r) => setTimeout(r, 500 * lan))
    }
  }
}

/** HTML Trang tin ở trạng thái có cột, chưa có bảng gắn — AC-7 so trọn trang với chính nó sau khi bỏ cột. */
const htmlTruoc = new Map<string, string>()

test("PL37-AC-5 sáu tin: đúng dòng toà, phân khu như bảng viết tay; không tin nào hai dòng toà; tin không gì không dòng nào", async () => {
  for (const t of SAU_TIN) {
    const html = await trangTin(t.id)
    htmlTruoc.set(t.id, html)
    assert.deepEqual(dongToaPk(html), t.mong.map(([a, b]) => [a, b]), `tin ${t.id}`)
    assert.ok(thongSo(html).filter(([k]) => k === OFFER_BLOCK_LABEL).length <= 1, `tin ${t.id} có hai dòng toà`)
    assert.ok(!/chưa biết/i.test(chu(html)), `tin ${t.id} có chữ «chưa biết»`)
  }
})

test("PL37-AC-5 đối chứng đỏ: bản sao offerFacts nối cả block_raw lẫn nguyên văn ra hai dòng toà", async () => {
  const d = await offers.getPublicOffer("offer_pl37_ca_hai")
  const hong = [[OFFER_BLOCK_LABEL, d!.block], [OFFER_BLOCK_LABEL, d!.blockPost]].filter(([, v]) => v)
  assert.equal(hong.length, 2, "bản hỏng phải ra hai dòng toà (đối chứng)")
  assert.equal(body.offerFacts(d!).filter((f) => f.label === OFFER_BLOCK_LABEL).length, 1, "offer_pl37_ca_hai có hai dòng toà")
})

test("PL37-AC-8 nhãn từ hằng dùng chung, CONTEXT.md có thuật ngữ, HTML không mang tên nguồn", async () => {
  const ctx = readFileSync(new URL("../../CONTEXT.md", import.meta.url), "utf8")
  assert.match(ctx, /\*\*Phân khu · theo tin đăng\*\*[\s\S]*?`subdivision_name_post`/, "CONTEXT.md thiếu thuật ngữ phân khu theo tin đăng")
  assert.match(ctx, /\*\*Toà · theo tin đăng\*\*[\s\S]*?`building_name_post`/, "CONTEXT.md thiếu code building_name_post ở dòng toà")
  assert.equal(OFFER_SUBZONE_LABEL, "Phân khu · theo tin đăng")
  const src = readFileSync(new URL("../src/components/listing/offer-body.tsx", import.meta.url), "utf8")
  assert.ok(!/"(Toà|Phân khu) · theo tin đăng"/.test(src), "offer-body.tsx viết tay nhãn thay vì dùng hằng")
  // Nhãn trên HTML dựng thật là đúng hằng (không chỉ dò mã nguồn).
  const toaPk = await trangTin("offer_pl37_toa_pk")
  assert.deepEqual(dongToaPk(toaPk).map(([k]) => k), [OFFER_BLOCK_LABEL, OFFER_SUBZONE_LABEL], "nhãn HTML khác hằng dùng chung")
  // Tên nguồn: tiền đề — giá trị thô trong DB mang tên nguồn; HTML dựng thật không mang; đối chứng ngược — cùng tin dựng với giá
  // trị chưa che thì HTML mang tên nguồn (phép dò bắt được chỗ lộ).
  const tho = (await admin.query(`SELECT building_name_post FROM "${S}".sale_offers WHERE offer_id = 'offer_pl37_nguon'`)).rows[0].building_name_post
  assert.ok(String(tho).toLowerCase().includes(TEN_NGUON), "tiền đề: giá trị thô phải mang tên nguồn thử")
  const html = await trangTin("offer_pl37_nguon")
  assert.ok(!html.toLowerCase().includes(TEN_NGUON), "HTML mang tên nguồn thử")
  const d = await offers.getPublicOffer("offer_pl37_nguon")
  const lo = ve(createElement(body.OfferBody, { offer: { ...d!, blockPost: tho } }))
  assert.ok(lo.toLowerCase().includes(TEN_NGUON), "đối chứng ngược: giá trị chưa che phải lộ trên HTML")
})

test("PL37-AC-6 không bảng gắn VT1: tin có block_raw như trước hàng (dòng VT0)", async () => {
  assert.deepEqual(dongToaPk(await trangTin("offer_pl37_co_br")), [[OFFER_BLOCK_LABEL, "S1.01"]])
})

test("PL37-AC-6 có bảng gắn VT1: tin gắn hiện tên Danh bạ nhãn trơn, không dòng «theo tin đăng»; tin chưa gắn như AC-5", async () => {
  await ddl(`CREATE TABLE "${S}".offer_registry_link (offer_id text, muc text, building_key text, subzone_node_id bigint)`)
  await ddl(`CREATE TABLE "${S}".registry_buildings (building_key text, building_name text)`)
  const pk = (await admin.query(`INSERT INTO "${S}".asset_nodes (node_type, name, slug) VALUES ('subzone', 'Phân khu Danh bạ', $1) RETURNING id`,
    [`pl37-${process.pid}`])).rows[0].id
  await admin.query(`INSERT INTO "${S}".registry_buildings VALUES ('bld_thu', 'Toà Danh bạ')`)
  await admin.query(`INSERT INTO "${S}".offer_registry_link VALUES ('offer_pl37_g_toa', 'toa', 'bld_thu', NULL), ('offer_pl37_g_vung', 'phan_khu', NULL, $1),
    ('offer_pl37_g_khong_ten', 'toa', 'bld_chua_ten', NULL)`, [pk])
  assert.deepEqual(dongToaPk(await trangTin("offer_pl37_g_toa")), [["Toà", "Toà Danh bạ"]], "tin gắn mức toà")
  assert.deepEqual(dongToaPk(await trangTin("offer_pl37_g_vung")), [["Phân khu", "Phân khu Danh bạ"]], "tin gắn mức vùng")
  assert.deepEqual(dongToaPk(await trangTin("offer_pl37_toa_doc")), [[OFFER_BLOCK_LABEL, "S2.05"]], "tin chưa gắn trong lược đồ có bảng")
  // GS phán 02/12: tin đã gắn mà Danh bạ chưa có tên toà giữ dòng theo tin đăng đang hiện, không mất thông tin.
  assert.deepEqual(dongToaPk(await trangTin("offer_pl37_g_khong_ten")), [[OFFER_BLOCK_LABEL, "S3.03"]], "tin gắn, Danh bạ chưa có tên toà")
})

test("PL37-AC-7 cloud chưa có hai cột: Trang tin đọc được, Thông số như VT0, không lỗi cột", async () => {
  await ddl(`DROP TABLE "${S}".offer_registry_link, "${S}".registry_buildings`)
  await ddl(`ALTER TABLE "${S}".sale_offers DROP COLUMN building_name_post, DROP COLUMN subdivision_name_post`)
  // So trọn trang: HTML Trang tin sau khi bỏ cột bằng đúng HTML trước đó (trạng thái có cột) cho tin không dùng cột mới.
  for (const id of ["offer_pl37_co_br", "offer_pl37_khong"]) {
    assert.equal(await trangTin(id), htmlTruoc.get(id), `Trang tin ${id} đổi khi cloud chưa có cột`)
  }
  assert.deepEqual(dongToaPk(await trangTin("offer_pl37_co_br")), [[OFFER_BLOCK_LABEL, "S1.01"]], "tin có block_raw")
  assert.deepEqual(dongToaPk(await trangTin("offer_pl37_toa_doc")), [], "tin chỉ có toà đọc từ bài: cột vắng nên không dòng")
  // Đối chứng đỏ: đọc thẳng cột vắng thì lỗi — bước dò cột là thứ giữ trang sống.
  await assert.rejects(admin.query(`SELECT building_name_post FROM "${S}".sale_offers`), /building_name_post/)
})

