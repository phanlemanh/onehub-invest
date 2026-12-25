// ten-duong-trang-tin.test.tsx — PB43-AC-5 (so-nha-khong-ra-ngoai): tên đường ở danh sách tin, trang chi tiết, khối tin của trang dự án và
// /api/v1/listings không mang số nhà, số ngõ; HTML không có số đã cấy; trang deal của Ops vẫn đọc ô gốc. Lược đồ tạm của DB lượt.
// Chạy: bash db/db-thu.sh oneinvest_suite_pb43_app --chay sh -c 'cd app && node --import tsx --test tests/ten-duong-trang-tin.test.tsx'
import assert from "node:assert/strict"
import { readFileSync, unlinkSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { after, before, test } from "node:test"
import pg from "pg"
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime"
import React, { Children, cloneElement, createElement, isValidElement, type ReactElement, type ReactNode } from "react"
import { renderToString } from "react-dom/server"

import { parseOfferFilters, type PublicOffer } from "../src/lib/offers-filters"

const GOC = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const S = `pb43_${process.pid}`
const u = new URL(GOC)
u.searchParams.set("options", `-c search_path=${S}`)
// db.ts đọc biến này lúc nạp, nên mọi module chạm DB nạp động trong before().
process.env.DATABASE_URL = u.toString()
Object.assign(globalThis, { React })

const admin = new pg.Client({ connectionString: GOC })
type Offers = typeof import("../src/lib/offers-public")
let offers: Offers
let pool: typeof import("../src/lib/db").pool
const TT = "vn-pb43x", PH = `${TT}-p1`, NUT = 4301
/** Nhãn tin → [ô đường gốc, tên đường viết trước]. */
const TIN: Record<string, [string, string | null]> = {
  "số nhà đầu ô": ["9745 Phan Thử", "Phan Thử"], "số nhà sau chữ": ["Số 9745 Đường Phan Thử", "Đường Phan Thử"],
  "cụm hẻm": ["Hẻm 9745 Phan Thử", "Hẻm Phan Thử"], "chỉ có số": ["9745", null], "3 Tháng 2": ["3 Tháng 2", "3 Tháng 2"],
}
const NHAN = Object.keys(TIN)
const ma = (n: string) => `offer_pb43t${NHAN.indexOf(n)}`

before(async () => {
  await admin.connect()
  await admin.query(`CREATE SCHEMA "${S}"`)
  for (const t of ["areas", "sale_offers", "sellers", "asset_nodes"]) await admin.query(`CREATE TABLE "${S}"."${t}" (LIKE public."${t}" INCLUDING DEFAULTS)`)
  await admin.query(`CREATE TABLE "${S}".offer_registry_link (offer_id text, project_node_id bigint)`)
  await admin.query(`CREATE TABLE "${S}".v_ruler_p2 (area_id text, property_type text, m numeric, n int)`)
  await admin.query(`INSERT INTO "${S}".areas (id, region_type, name, country_code, parent_id) VALUES ($1, 'market', 'Thành phố Thử', 'vn', NULL), ($2, 'ward', 'Phường Thử', 'vn', $1)`, [TT, PH])
  await admin.query(`INSERT INTO "${S}".v_ruler_p2 VALUES ($1, 'apartment', 60000000, 30)`, [PH])
  for (const n of NHAN) {
    await admin.query(
      `INSERT INTO "${S}".sale_offers (offer_id, kind, property_type, price_vnd, area_m2, price_perm2, bedrooms, area_id, source, first_seen, last_seen, seller_name, street_raw, price_tier, bait_gap_pct)
       VALUES ($1, 'sale', 'apartment', 2000000000, 50, 40000000, 2, $2, 'S06', now() - interval '1 day', now() - interval '1 day', 'Anh Thử', $3, 'P1', 25)`, [ma(n), PH, TIN[n][0]])
    await admin.query(`INSERT INTO "${S}".offer_registry_link VALUES ($1, $2)`, [ma(n), NUT])
  }
  offers = await import("../src/lib/offers-public")
  pool = (await import("../src/lib/db")).pool
})
after(async () => {
  await pool?.end().catch(() => {})
  await admin.query(`DROP SCHEMA IF EXISTS "${S}" CASCADE`)
  await admin.end()
})

/** Bỏ khối tải riêng (component máy chủ bất đồng bộ) để vẽ phần đồng bộ của trang chi tiết. */
function boKhoi(node: ReactNode, type: unknown): ReactNode {
  if (!isValidElement(node)) return node
  const el = node as ReactElement<{ children?: ReactNode }>
  if (el.type === type) return null
  return el.props.children ? cloneElement(el, undefined, ...Children.toArray(el.props.children).map((c) => boKhoi(c, type))) : el
}
const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} }
const ve = (el: ReactNode) => renderToString(createElement(AppRouterContext.Provider, { value: router as never }, el))

/** Năm tin qua bốn đường: «đường: tin nhãn» → tên đường và HTML (route API không có HTML). `o` là offers-public thật hay bản chép. */
async function docBonDuong(o: Offers): Promise<Map<string, { street: string | null; html: string | null }>> {
  const { OfferCard } = await import("../src/components/listing/offer-card")
  const { OfferBody, OfferCompsRegion } = await import("../src/components/listing/offer-body")
  const ra = new Map<string, { street: string | null; html: string | null }>()
  const them = (duong: string, rows: PublicOffer[], coHtml: boolean) => {
    for (const n of NHAN) {
      const t = rows.find((r) => r.offerId === ma(n))
      assert.ok(t, `PB43 thiếu tin ${n} ở ${duong}`)
      ra.set(`${duong}: tin ${n}`, { street: t.street, html: coHtml ? ve(createElement(OfferCard, { offer: t, wardHref: null })) : null })
    }
  }
  const loc = { ...parseOfferFilters(new URLSearchParams("kind=sale")), limit: 50 }
  them("danh sách", (await o.getPublicOffers(TT, loc)).rows, true)
  if (o === offers) {
    const { getProjectOffers } = await import("../src/lib/projects-public")
    const { GET } = await import("../src/app/api/v1/listings/route")
    them("trang dự án", await getProjectOffers(String(NUT), "sale", 1), true)
    them("route API", (await (await GET(new Request(`http://local.test/api/v1/listings?kind=sale&market=${TT}&limit=50`))).json()).data, false)
  }
  for (const n of NHAN) {
    const t = await o.getPublicOffer(ma(n))
    assert.ok(t, `PB43 thiếu tin ${n} ở chi tiết`)
    ra.set(`chi tiết: tin ${n}`, { street: t.street, html: ve(boKhoi(OfferBody({ offer: t }), OfferCompsRegion)) })
  }
  return ra
}
function soat(m: Map<string, { street: string | null; html: string | null }>): string[] {
  const loi: string[] = []
  for (const [k, { street, html }] of m) {
    const mong = TIN[k.split(": tin ")[1]][1]
    if (!Object.is(street, mong)) loi.push(`PB43 trang tin lộ số ở ${k}`)
    // HTML xét riêng: phải CÓ tên đường (để «không chứa số» không xanh vì thẻ thôi vẽ dòng ấy) và không có số đã cấy.
    if (html?.includes("9745")) loi.push(`PB43 HTML lộ số ở ${k}`)
    if (html !== null && mong && !html.includes(mong)) loi.push(`PB43 HTML mất tên đường ở ${k}`)
  }
  return loi
}

test("PB43-AC-5 tên đường ở bốn đường của app", async () => {
  const that = await docBonDuong(offers)
  assert.equal(that.size, 20)
  assert.deepEqual(soat(that), [])
  // Tin không còn tên đường: trang chi tiết không có dòng «Đường»; tin còn tên thì có (đối chứng).
  const coDong = (n: string) => /<dt[^>]*>Đường<\/dt>/.test(that.get(`chi tiết: tin ${n}`)!.html!)
  assert.equal(coDong("chỉ có số"), false, "PB43 tin không còn tên đường vẫn có dòng «Đường»")
  assert.equal(coDong("3 Tháng 2"), true)

  // Chiều đỏ: offers-public bản chép còn phép cắt cũ (chỉ bỏ số đứng đầu chuỗi).
  const src = readFileSync(join(import.meta.dirname, "../src/lib/offers-public.ts"), "utf8")
  const cu = src.replace("tenDuong(r.street_raw)", `(r.street_raw?.replace(/^[\\d\\s/.,-]+/, "").trim() || null)`)
  assert.notEqual(cu, src, "đột biến không áp được")
  const tep = join(import.meta.dirname, `../src/lib/.pb43-mut-${process.pid}.ts`)
  writeFileSync(tep, cu)
  try {
    const loi = soat(await docBonDuong((await import(tep)) as Offers))
    assert.ok(loi.includes("PB43 trang tin lộ số ở danh sách: tin cụm hẻm") && loi.includes("PB43 trang tin lộ số ở chi tiết: tin số nhà sau chữ"), loi.join("; "))
    assert.ok(loi.includes("PB43 HTML lộ số ở danh sách: tin cụm hẻm") && loi.includes("PB43 HTML lộ số ở chi tiết: tin số nhà sau chữ"), loi.join("; "))
    assert.ok(loi.includes("PB43 trang tin lộ số ở danh sách: tin 3 Tháng 2"), "phép cắt cũ phải làm hỏng «3 Tháng 2»")
  } finally {
    unlinkSync(tep)
  }
})

test("PB43-AC-5 trang deal của Ops vẫn đọc ô gốc", async () => {
  // Bảng hạng giá dựng ở đây, sau ca trên: có dòng thì danh sách deal đọc theo hạng.
  for (const t of ["offer_price_rank", "property_offers"]) await admin.query(`CREATE TABLE "${S}"."${t}" (LIKE public."${t}" INCLUDING DEFAULTS)`)
  for (const n of NHAN) await admin.query(
    `INSERT INTO "${S}".offer_price_rank (offer_id, kind, property_type, thuoc, cap, nut, n, trung_vi, p20, hang_pct, duoi_trung_vi_pct, nhan, can_xac_minh, run_id)
     VALUES ($1, 'sale', 'apartment', 'gia-m2', 'phuong', $2, 30, 60000000, 50000000, 5, 33, 'gia-tot', false, 'pb43')`, [ma(n), PH])
  const { getDeals } = await import("../src/lib/deals")
  const { rows } = await getDeals()
  assert.deepEqual(Object.fromEntries(rows.map((r) => [r.offerId, r.street])), Object.fromEntries(NHAN.map((n) => [ma(n), TIN[n][0]])))
})
