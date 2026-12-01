// do-may-thu.mts — ten-du-an-tren-tin E8 (AC-8): trên bản chép DB máy thu ở M5, mọi phiên chỉ đọc
// (default_transaction_read_only=on). Hai phép so, mười ô năm thị trường × Bán, Cho thuê:
//  (1) dòng toà: Trang tin (getPublicOffer + offerFacts thật) của MỌI tin có chữ toà theo câu đếm độc lập probes/dem-toa.sql
//      phải có dòng «Toà · theo tin đăng»; một mẫu cố định 500 tin không chữ toà mỗi ô phải không có.
//  (2) thị trường trên thẻ: duyệt mọi trang danh sách (getPublicOffers, ranks) của ô, đếm thẻ mang marketName, so số tin hiện
//      được ở khu dưới thị trường của câu đếm độc lập.
// Đối chứng đỏ trong cùng lệnh: câu đếm toà KHÔNG trim (block_raw <> '') phải lệch ít nhất một ô (có chữ toà toàn dấu cách).
// Thoát 0 chỉ khi lệch 0 mọi ô, tổng toà > 0 và tổng thẻ có thị trường > 0.
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

const GOC = join(import.meta.dirname, "../../..")
const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg")
const COSO = process.env.VT0_DB_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu"
const chiDoc = (u: string) => {
  const x = new URL(u)
  x.searchParams.set("options", "-c default_transaction_read_only=on")
  return x.toString()
}
process.env.DATABASE_URL = chiDoc(COSO)
const offers = await import(join(GOC, "app/src/lib/offers-public.ts"))
const body = await import(join(GOC, "app/src/components/listing/offer-body.tsx"))
const { pool } = await import(join(GOC, "app/src/lib/db.ts"))
const doc = new pg.Client({ connectionString: chiDoc(COSO) })
await doc.connect()

const THI_TRUONG = ["vn-hanoi", "vn-hcmc", "vn-da-nang", "vn-hai-phong", "vn-hung-yen"]
const LOAI = ["sale", "rent_lt"]
const MAU = 500
const tap = (await doc.query(readFileSync(join(import.meta.dirname, "dem-toa.sql"), "utf8"))).rows as
  { offer_id: string; kind: string; region_type: string; market: string | null; toa: string | null }[]
const khongTrim = new Set((await doc.query(`SELECT offer_id FROM sale_offers WHERE block_raw <> ''`)).rows.map((r) => r.offer_id as string))

const loi: string[] = []
let tongToa = 0, tongTT = 0, lechKhongTrim = 0
console.log("thị trường | loại | dòng toà (Trang tin) | đếm độc lập | mẫu không toà có dòng | thẻ có thị trường (loader) | đếm độc lập")
for (const m of THI_TRUONG) {
  for (const k of LOAI) {
    const o = `${m}|${k}`
    const cua = tap.filter((r) => r.market === m && r.kind === k)
    const coToa = cua.filter((r) => r.toa !== null)
    let dongToa = 0
    for (const r of coToa) {
      const d = await offers.getPublicOffer(r.offer_id)
      if (d && body.offerFacts(d).some((f: { label: string }) => f.label === offers.OFFER_BLOCK_LABEL)) dongToa++
    }
    const mau = cua.filter((r) => r.toa === null).sort((a, b) => a.offer_id.localeCompare(b.offer_id)).slice(0, MAU)
    let mauSai = 0
    for (const r of mau) {
      const d = await offers.getPublicOffer(r.offer_id)
      if (d && body.offerFacts(d).some((f: { label: string }) => f.label === offers.OFFER_BLOCK_LABEL)) mauSai++
    }
    let theTT = 0
    for (let trang = 1; ; trang++) {
      const f = offers.parseOfferFilters(new URLSearchParams(`kind=${k}&limit=${offers.OFFERS_MAX_LIMIT}&offset=${(trang - 1) * offers.OFFERS_MAX_LIMIT}`))
      const { rows } = await offers.getPublicOffers(m, f, true)
      theTT += rows.filter((r: { marketName?: string | null }) => r.marketName).length
      if (rows.length < offers.OFFERS_MAX_LIMIT) break
    }
    const kvTT = cua.filter((r) => r.region_type !== "market").length
    console.log(`${m} | ${k} | ${dongToa} | ${coToa.length} | ${mauSai}/${mau.length} | ${theTT} | ${kvTT}`)
    if (dongToa !== coToa.length) loi.push(`${o}: dòng toà ${dongToa} ≠ đếm độc lập ${coToa.length}`)
    if (mauSai > 0) loi.push(`${o}: ${mauSai} tin không chữ toà vẫn có dòng toà`)
    if (theTT !== kvTT) loi.push(`${o}: thẻ có thị trường ${theTT} ≠ đếm độc lập ${kvTT}`)
    if (cua.filter((r) => khongTrim.has(r.offer_id)).length !== coToa.length) lechKhongTrim++
    tongToa += dongToa
    tongTT += theTT
  }
}
console.log(`TỔNG dòng toà ${tongToa} · thẻ có thị trường ${tongTT}`)
if (tongToa === 0) loi.push("tổng dòng toà = 0")
if (tongTT === 0) loi.push("tổng thẻ có thị trường = 0")
if (lechKhongTrim === 0) loi.push("đối chứng: câu đếm không trim không lệch ô nào — phép so không phân biệt được trim")
else console.log(`đối chứng đỏ: câu đếm không trim lệch ${lechKhongTrim} ô (đúng kỳ vọng)`)

await doc.end()
await pool.end()
if (loi.length) {
  console.error(`LỆCH:\n${loi.join("\n")}`)
  process.exit(1)
}
console.log("KHỚP: lệch 0 ở mọi ô")
