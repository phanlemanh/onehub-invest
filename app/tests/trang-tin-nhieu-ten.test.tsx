// trang-tin-nhieu-ten.test.tsx — PB22 (hồ sơ trang-tin-nhieu-ten-quet-toan-bang) E2: trang tin và tin so sánh đếm «nhiều tên»
// chỉ cho người bán của dòng trả về mà kết quả từng tài khoản KHÔNG đổi. Chạy trên bản chép DB máy thu (db/db-thu.sh — dữ liệu thật
// cộng một cụm tin cấy); định nghĩa gốc tính độc lập trên TRỌN bảng: tài khoản nhiều tên ⇔ ≥ OFFER_MANY_NAMES tên khác nhau trên mọi
// tin của tài khoản, bỏ tên rỗng/«unknown». Ma trận 4 loại người bán của PHẦN TỬ trả về × 2 hàm; lỗi gom rồi báo một lần.
//   bash db/db-thu.sh oneinvest_suite_pb22 --chay sh -c 'cd app && node --import tsx --test tests/trang-tin-nhieu-ten.test.tsx'
/* eslint-disable @typescript-eslint/no-explicit-any -- dòng pg và phần tử trả về chưa định kiểu, như offers-public.ts */
import assert from "node:assert/strict"
import { after, before, test } from "node:test"

const url = process.env.DATABASE_URL ?? ""
const tenDb = url.split("?")[0].split("/").pop() ?? ""
// Ngoài CI chỉ chạy trên DB thử (db/db-thu.sh); CI có Postgres riêng dựng từ migration (cùng luật với db-thu.sh), tin thật ở đó
// vắng nên các ô lấy từ tin cấy. Dòng cấy được xoá ở after().
if (!tenDb.includes("_suite_") && process.env.CI !== "true") throw new Error(`PB22 từ chối chạy: DATABASE_URL phải trỏ DB thử oneinvest_suite_* (đang là «${tenDb || "trống"}»)`)

let pool: typeof import("../src/lib/db").pool
let offers: typeof import("../src/lib/offers-public")
let OFFER_MANY_NAMES: number
const sql = (q: string, p: unknown[] = []) => pool.query(q, p) as Promise<{ rows: Record<string, any>[] }>

const HAT = String(process.pid).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5)
const TT = `vn-pb22${HAT}`
const PH = `${TT}-p1`, PH2 = `${TT}-p2`
const id = (s: string) => `offer_pb22${HAT}${s}`
const M = `S03:pb22${HAT}m` // người bán nhiều tên (cấy)
const XEM = id("xem")

async function cay(oid: string, ward: string, ref: string | null, ten: string, m2: number) {
  await sql(
    `INSERT INTO sale_offer_records (offer_id, kind, area_id, price_vnd, area_m2, price_perm2, bedrooms, bathrooms, confidence,
       first_seen, last_seen, n_reposts, source, property_type, latitude, longitude, offer_status, seller_ref, seller_name)
     VALUES ($1, 'sale', $2, 3000000000, $3, 40000000, 2, 2, 'high', now() - interval '3 days', now() - interval '1 day', 1, 'S06',
       'apartment', 21.03, 105.85, 'active', $4, $5)`,
    [oid, ward, m2, ref, ten],
  )
}

before(async () => {
  pool = (await import("../src/lib/db")).pool
  offers = await import("../src/lib/offers-public")
  OFFER_MANY_NAMES = (await import("../src/lib/offers-filters")).OFFER_MANY_NAMES
  await sql(`INSERT INTO areas (id, parent_id, region_type, name, country_code) VALUES ($1, NULL, 'market', 'PB22 Thị trường', 'vn'),
    ($2, $1, 'ward', 'PB22 Phường Một', 'vn'), ($3, $1, 'ward', 'PB22 Phường Hai', 'vn')`, [TT, PH, PH2])
  await cay(XEM, PH, `S03:pb22${HAT}x`, "PB22 Người xem", 70)
  await cay(id("rong"), PH, null, "PB22 Không mã", 71) // seller_ref rỗng → tin so sánh của XEM
  await cay(id("mot"), PH, `S03:pb22${HAT}a`, "PB22 Một tên", 72)
  await cay(id("unk"), PH, `S03:pb22${HAT}u`, "unknown", 73)
  await cay(id("m1"), PH, M, "PB22 Tên A", 69) // nhiều tên: một tin trong tập so sánh, hai tin ngoài tập mang hai tên khác
  await cay(id("m2"), PH2, M, "PB22 Tên B", 150)
  await cay(id("m3"), PH2, M, "PB22 Tên C", 160)
})
after(async () => {
  try {
    await sql(`DELETE FROM sale_offer_records WHERE offer_id LIKE $1`, [`offer_pb22${HAT}%`])
    await sql(`DELETE FROM areas WHERE id = ANY($1)`, [[PH, PH2, TT]])
  } finally {
    await pool.end()
  }
})

type Loai = "mot-ten" | "nhieu-ten" | "khong-ref" | "ten-unknown"
async function nhieuTenToanBang(): Promise<Set<string>> {
  const { rows } = await sql(
    `SELECT seller_ref FROM sale_offers WHERE seller_ref IS NOT NULL AND seller_ref <> '' AND lower(btrim(seller_name)) NOT IN ('unknown', '')
     GROUP BY seller_ref HAVING count(DISTINCT seller_name) >= $1`, [OFFER_MANY_NAMES])
  return new Set(rows.map((r) => String(r.seller_ref)))
}
async function thongTin(ids: string[]) {
  const { rows } = await sql(`SELECT offer_id, seller_ref, seller_name FROM sale_offers WHERE offer_id = ANY($1)`, [ids])
  return new Map(rows.map((r) => [String(r.offer_id), r]))
}
const loaiCua = (r: any, nhieu: Set<string>): Loai =>
  !r.seller_ref ? "khong-ref" : ["unknown", ""].includes(String(r.seller_name ?? "").trim().toLowerCase()) ? "ten-unknown" : nhieu.has(r.seller_ref) ? "nhieu-ten" : "mot-ten"

test("PB22-AC-2 nhiều tên không đổi kết quả", async () => {
  const nhieu = await nhieuTenToanBang()
  assert.ok(nhieu.has(M), "PB22 tài khoản cấy không thành nhiều tên — định nghĩa gốc sai")
  const o: Record<string, { n: number; le: number }> = {}
  const loi: string[] = []
  const xet = async (ham: "trang-tin" | "so-sanh", ds: any[]) => {
    const tt = await thongTin(ds.map((x) => x.offerId))
    const demTen = new Map<string, Set<string>>()
    for (const x of ds) { const r = tt.get(x.offerId); if (r?.seller_ref) { const s = demTen.get(r.seller_ref) ?? new Set(); s.add(String(r.seller_name)); demTen.set(r.seller_ref, s) } }
    for (const x of ds) {
      const r = tt.get(x.offerId)
      if (!r) { loi.push(`PB22 phần tử không có dòng: ${x.offerId}`); continue }
      const loai = loaiCua(r, nhieu)
      const k = `${ham}·${loai}`
      o[k] ??= { n: 0, le: 0 }
      o[k].n++
      const mong = Boolean(r.seller_ref) && nhieu.has(r.seller_ref)
      if (x.sellerManyNames !== mong || (mong && x.sellerName !== null)) loi.push(`PB22 nhiều tên đổi kết quả: ${k}`)
      if (loai === "nhieu-ten" && (demTen.get(r.seller_ref)?.size ?? 0) < OFFER_MANY_NAMES) o[k].le++
    }
  }
  // Trang tin: tin thật đang hiện của ba loại (nhiều tên: tài khoản thật nếu có tin hiện), cộng tin cấy cho loại không mã.
  const UNG = {
    "mot-ten": `seller_ref <> '' AND lower(btrim(seller_name)) NOT IN ('unknown','') AND NOT (seller_ref = ANY($1))`,
    "nhieu-ten": `seller_ref = ANY($1)`,
    "ten-unknown": `seller_ref <> '' AND lower(btrim(seller_name)) IN ('unknown','')`,
  }
  for (const [loai, dk] of Object.entries(UNG)) {
    const { rows } = await sql(`SELECT offer_id FROM sale_offers WHERE ${dk} AND last_seen > now() - interval '30 days' ORDER BY last_seen DESC, offer_id LIMIT 60`, dk.includes("$1") ? [[...nhieu]] : [])
    let lay = 0
    for (const r of rows) { const x = await offers.getPublicOffer(r.offer_id); if (x) { await xet("trang-tin", [x]); if (++lay >= 3) break } }
    if (!lay) loi.push(`PB22 không có tin thật đang hiện cho ô trang-tin·${loai}`)
  }
  const rong = await offers.getPublicOffer(id("rong"))
  assert.ok(rong, "PB22 tin cấy không mã không hiện")
  await xet("trang-tin", [rong])
  // Tin so sánh: tin cấy XEM có đủ bốn loại trong tập so sánh; cộng tin so sánh của 6 tin thật.
  const xem = await offers.getPublicOffer(XEM)
  assert.ok(xem, "PB22 tin cấy để xem không hiện")
  const cs = await offers.getOfferComps(xem)
  assert.ok(cs.some((x) => x.offerId === id("rong")) && cs.some((x) => x.offerId === id("m1")), "PB22 tập so sánh của tin cấy thiếu tin không mã hoặc tin nhiều tên")
  await xet("so-sanh", cs)
  const { rows: that } = await sql(`SELECT offer_id FROM sale_offers WHERE kind = 'sale' AND last_seen > now() - interval '20 days' AND area_m2 BETWEEN 40 AND 120 ORDER BY last_seen DESC, offer_id LIMIT 40`)
  let soThat = 0
  for (const r of that) { const x = await offers.getPublicOffer(r.offer_id); if (x && !x.atMarketLevel) { await xet("so-sanh", await offers.getOfferComps(x)); if (++soThat >= 6) break } }
  const O = ["trang-tin", "so-sanh"].flatMap((h) => ["mot-ten", "nhieu-ten", "khong-ref", "ten-unknown"].map((l) => `${h}·${l}`))
  assert.equal(O.length, 8, "PB22 ma trận thiếu ô")
  for (const k of O) if (!o[k]?.n) loi.push(`PB22 ô rỗng: ${k}`)
  for (const k of ["trang-tin·nhieu-ten", "so-sanh·nhieu-ten"]) if (!o[k]?.le) loi.push(`PB22 ô nhiều tên không có phần tử < ${OFFER_MANY_NAMES} tên trong tập trả về: ${k}`)
  console.log(`PB22 ô: ${O.map((k) => `${k}=${o[k]?.n ?? 0}`).join(" ")}`)
  assert.deepEqual([...new Set(loi)], [], `\n${[...new Set(loi)].join("\n")}`)
})
