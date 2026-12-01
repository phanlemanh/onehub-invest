// do-may-thu.mts — ten-du-an-tren-tin E8 (AC-8): trên bản chép DB máy thu ở M5, mọi phiên chỉ đọc
// (default_transaction_read_only=on). Hai phép so, mười ô năm thị trường × Bán, Cho thuê:
//  (1) dòng toà: Trang tin (getPublicOffer + offerFacts thật) của MỌI tin có chữ toà theo câu đếm độc lập probes/dem-toa.sql
//      phải có dòng «Toà · theo tin đăng»; một mẫu cố định 500 tin không chữ toà mỗi ô phải không có.
//  (2) thị trường trên thẻ: tên thị trường là hàm của khu, nên với mỗi (phường, loại tin) của ô hỏi loader thật một lần
//      (getPublicOffers, ranks, lọc đúng phường, limit 1) và đối chiếu marketName với tên đầy đủ của thị trường tổ tiên theo câu
//      đếm độc lập; số thẻ có thị trường = tổng số tin của các phường mà loader trả đúng tên. So số tin hiện được ở khu dưới
//      thị trường của câu đếm độc lập. (Duyệt mọi trang theo offset tốn hàng giờ trên bản chép — đo 01/12.)
// Đối chứng đỏ trong cùng lệnh: câu đếm bỏ cửa sổ 30 ngày phải lệch ít nhất một ô (phép so phân biệt được tập hiện công khai).
// Tin rời tập hiện giữa lúc đếm độc lập và lúc loader đọc (cửa sổ 30 ngày trôi) loại khỏi cả hai phía, in số; quá 1% thì đo lại.
// (Trim của chữ toà đo ở test E1 — dữ liệu thật 01/12 không có chữ toà toàn dấu cách nên không làm đối chứng được.)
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
  { offer_id: string; kind: string; region_type: string; market: string | null; toa: string | null; area_id: string }[]
const tenTT = new Map((await doc.query(`SELECT id, name FROM areas WHERE region_type = 'market'`)).rows.map((r) => [r.id as string, r.name as string]))
async function song<T>(xs: T[], n: number, f: (x: T) => Promise<void>) {
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) await f(xs[i++]) }))
}
const coDong = async (id: string) => {
  const d = await offers.getPublicOffer(id)
  if (!d) roi.add(id)
  return d !== null && body.offerFacts(d).some((f: { label: string }) => f.label === offers.OFFER_BLOCK_LABEL)
}
const khongCuaSo = (await doc.query(readFileSync(join(import.meta.dirname, "dem-toa.sql"), "utf8").replace("AND o.last_seen >= now() - interval '30 days'", ""))).rows as typeof tap
const roi = new Set<string>()

const loi: string[] = []
let tongToa = 0, tongTT = 0, lechKhongCuaSo = 0
console.log("thị trường | loại | dòng toà (Trang tin) | đếm độc lập | mẫu không toà có dòng | thẻ có thị trường (loader) | đếm độc lập")
for (const m of THI_TRUONG) {
  for (const k of LOAI) {
    const o = `${m}|${k}`
    const cua = tap.filter((r) => r.market === m && r.kind === k)
    const coToa = cua.filter((r) => r.toa !== null)
    let dongToa = 0
    await song(coToa, 4, async (r) => { if (await coDong(r.offer_id)) dongToa++ })
    const mau = cua.filter((r) => r.toa === null).sort((a, b) => a.offer_id.localeCompare(b.offer_id)).slice(0, MAU)
    let mauSai = 0
    await song(mau, 4, async (r) => { if (await coDong(r.offer_id)) mauSai++ })
    const phuong = new Map<string, number>()
    for (const r of cua) if (r.region_type !== "market") phuong.set(r.area_id, (phuong.get(r.area_id) ?? 0) + 1)
    let theTT = 0
    await song([...phuong], 4, async ([ward, n]) => {
      const f = offers.parseOfferFilters(new URLSearchParams(`kind=${k}&ward=${encodeURIComponent(ward)}&limit=1`))
      const { rows } = await offers.getPublicOffers(m, f, true)
      if (rows[0]?.marketName === tenTT.get(m)) theTT += n
      else if (rows[0]) loi.push(`${o}: phường ${ward} marketName «${rows[0].marketName}» ≠ «${tenTT.get(m)}»`)
    })
    const kvTT = cua.filter((r) => r.region_type !== "market").length
    const kvToa = coToa.filter((r) => !roi.has(r.offer_id)).length
    console.log(`${m} | ${k} | ${dongToa} | ${kvToa} | ${mauSai}/${mau.length} | ${theTT} | ${kvTT}`)
    if (dongToa !== kvToa) loi.push(`${o}: dòng toà ${dongToa} ≠ đếm độc lập ${kvToa}`)
    if (mauSai > 0) loi.push(`${o}: ${mauSai} tin không chữ toà vẫn có dòng toà`)
    if (theTT !== kvTT) loi.push(`${o}: thẻ có thị trường ${theTT} ≠ đếm độc lập ${kvTT}`)
    if (khongCuaSo.filter((r) => r.market === m && r.kind === k && r.toa !== null).length !== coToa.length) lechKhongCuaSo++
    tongToa += dongToa
    tongTT += theTT
  }
}
console.log(`TỔNG dòng toà ${tongToa} · thẻ có thị trường ${tongTT}`)
if (tongToa === 0) loi.push("tổng dòng toà = 0")
if (tongTT === 0) loi.push("tổng thẻ có thị trường = 0")
console.log(`tin rời tập hiện trong lúc đo: ${roi.size}`)
if (roi.size > tap.length * 0.01) loi.push(`tin rời tập hiện ${roi.size} > 1% — đo lại`)
if (lechKhongCuaSo === 0) loi.push("đối chứng: câu đếm bỏ cửa sổ 30 ngày không lệch ô nào — phép so không phân biệt được tập hiện")
else console.log(`đối chứng đỏ: câu đếm bỏ cửa sổ 30 ngày lệch ${lechKhongCuaSo} ô (đúng kỳ vọng)`)

await doc.end()
await pool.end()
if (loi.length) {
  console.error(`LỆCH:\n${loi.join("\n")}`)
  process.exit(1)
}
console.log("KHỚP: lệch 0 ở mọi ô")
