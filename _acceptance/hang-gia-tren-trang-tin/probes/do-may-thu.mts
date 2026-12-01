// do-may-thu.mts — hang-gia-tren-trang-tin E8 (AC-8): trên bản chép DB máy thu ở M5, mọi phiên chỉ đọc
// (default_transaction_read_only=on). Với MỌI tin hiện công khai của năm thị trường × Bán, Cho thuê: đọc Trang tin qua loader thật
// (getPublicOffer) và hàm câu thật (rankReason), xếp vào ô cấp × chiều theo câu dựng ra; so câu đếm độc lập probes/dem-hang.sql.
// Đối chứng đỏ trong cùng lệnh: câu đếm bỏ trần 50 (đếm cả tin quá trần) phải lệch ít nhất một ô.
// Thoát 0 chỉ khi lệch 0 mọi ô và tổng cấp × chiều nằm trong ±3% số ghim ngày chép 01/12.
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

const GOC = join(import.meta.dirname, "../../..")
const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg")
const COSO = process.env.HG1_DB_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu"
const chiDoc = (u: string) => {
  const x = new URL(u)
  x.searchParams.set("options", "-c default_transaction_read_only=on")
  return x.toString()
}
process.env.DATABASE_URL = chiDoc(COSO)
const offers = await import(join(GOC, "app/src/lib/offers-public.ts"))
const deal = await import(join(GOC, "app/src/components/listing/offer-deal.tsx"))
const { pool } = await import(join(GOC, "app/src/lib/db.ts"))
const doc = new pg.Client({ connectionString: chiDoc(COSO) })
await doc.connect()

const THI_TRUONG = ["vn-hanoi", "vn-hcmc", "vn-da-nang", "vn-hai-phong", "vn-hung-yen"]
const LOAI = ["sale", "rent_lt"]
const GHIM: Record<string, number> = { "du_an|thap": 2993, "du_an|ngang": 364, "du_an|cao": 4817, "phuong|thap": 37429, "phuong|ngang": 1959, "phuong|cao": 31214 }
const tap = (await doc.query(readFileSync(join(import.meta.dirname, "dem-hang.sql"), "utf8"))).rows as
  { offer_id: string; kind: string; market: string | null; cap: string | null; chieu: string | null; chieu_khong_tran: string | null }[]

const chieuCua = (cau: string) => (/thấp hơn/.test(cau) ? "thap" : /cao hơn/.test(cau) ? "cao" : "ngang")
async function song<T>(xs: T[], n: number, f: (x: T) => Promise<void>) {
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) await f(xs[i++]) }))
}

const loi: string[] = []
// Mọi tin hiện công khai (mọi thị trường) qua loader — số ghim là số toàn tập; mười ô in riêng.
const ketQua = new Map<string, string | null>()
// Tin rời tập hiện công khai giữa lúc đếm độc lập và lúc loader đọc (cửa sổ 30 ngày trôi trong lượt đo dài): loại khỏi CẢ HAI
// phía và in số, không tính là lệch. Tin loader đọc được mà câu đếm không có thì vẫn là lệch (không lọc chiều đó).
const roi = new Set<string>()
await song(tap, 8, async (r) => {
  const d = await offers.getPublicOffer(r.offer_id)
  if (!d) roi.add(r.offer_id)
  ketQua.set(r.offer_id, !d || d.deal || !d.rank ? null : `${d.rank.cap}|${chieuCua(deal.rankReason(d.rank))}`)
})
console.log(`tin rời tập hiện trong lúc đo: ${roi.size}`)
if (roi.size > tap.length * 0.01) loi.push(`tin rời tập hiện ${roi.size} > 1% — đo lại`)
const dem = (rs: typeof tap) => {
  const kv: Record<string, number> = {}, ld: Record<string, number> = {}
  for (const r of rs) {
    if (roi.has(r.offer_id)) continue
    if (r.chieu && r.chieu !== "gia-tot") kv[`${r.cap}|${r.chieu}`] = (kv[`${r.cap}|${r.chieu}`] ?? 0) + 1
    const x = ketQua.get(r.offer_id)
    if (x) ld[x] = (ld[x] ?? 0) + 1
  }
  return { kv, ld }
}
const tong: Record<string, number> = {}
let lechKhongTran = 0
console.log("ô | cấp×chiều: loader / đếm độc lập")
const nhom = [...THI_TRUONG.flatMap((m) => LOAI.map((k) => [m, k] as const)), ["(khác)", "*"] as const]
for (const [m, k] of nhom) {
  const cua = tap.filter((r) => (m === "(khác)" ? !THI_TRUONG.includes(r.market ?? "") : r.market === m && r.kind === k))
  const { kv, ld } = dem(cua)
  const o = Object.keys({ ...kv, ...ld }).sort()
  console.log(`${m}|${k} | ${o.map((x) => `${x}: ${ld[x] ?? 0}/${kv[x] ?? 0}`).join(" · ") || "(không tin)"}`)
  for (const x of o) {
    if ((ld[x] ?? 0) !== (kv[x] ?? 0)) loi.push(`${m}|${k}|${x}: loader ${ld[x] ?? 0} ≠ đếm độc lập ${kv[x] ?? 0}`)
    tong[x] = (tong[x] ?? 0) + (ld[x] ?? 0)
  }
  if (cua.some((r) => r.chieu_khong_tran !== null && r.chieu === null)) lechKhongTran++
}
const tongAll = Object.values(tong).reduce((a, b) => a + b, 0)
console.log(`TỔNG ${tongAll} · ${Object.entries(tong).map(([x, n]) => `${x} ${n}`).join(" · ")}`)
if (tongAll === 0) loi.push("tổng = 0")
for (const [x, g] of Object.entries(GHIM)) {
  const n = tong[x] ?? 0
  if (Math.abs(n - g) > g * 0.03) loi.push(`${x}: ${n} lệch quá 3% số ghim 01/12 (${g}) — xét bản chép mới`)
}
if (lechKhongTran === 0) loi.push("đối chứng: câu đếm bỏ trần 50 không lệch ô nào — phép so không phân biệt được trần")
else console.log(`đối chứng đỏ: câu đếm bỏ trần lệch ${lechKhongTran} ô (đúng kỳ vọng)`)

await doc.end()
await pool.end()
if (loi.length) {
  console.error(`LỆCH:\n${loi.join("\n")}`)
  process.exit(1)
}
console.log("KHỚP: lệch 0 ở mọi ô")
