// do-may-thu.mts — can-gia-tot-tren-invest E10 (AC-10) và E18 (AC-11): số trên màn do loader thật trả, so câu đếm độc lập
// (probes/dem-gia-tot.sql, probes/dem-ten-du-an.sql) trên bản chép DB máy thu ở M5. Mọi phiên chỉ đọc
// (default_transaction_read_only=on), không ghi byte nào. Đối chứng đỏ trong cùng lệnh: câu đếm bỏ gom phải báo lệch.
// Thoát 0 chỉ khi lệch 0 ở mọi ô, tổng > 0 và mỗi lần đếm công tắc dưới 2.000 ms.
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

const GOC = join(import.meta.dirname, "../../..")
// Gốc kho không có node_modules: mượn pg của app (bẫy kỹ thuật 6).
const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg")
const COSO = process.env.CG7_DB_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const chiDoc = (u: string) => {
  const x = new URL(u)
  x.searchParams.set("options", "-c default_transaction_read_only=on")
  return x.toString()
}
process.env.DATABASE_URL = chiDoc(COSO)
const offers = await import(join(GOC, "app/src/lib/offers-public.ts"))
const { pool } = await import(join(GOC, "app/src/lib/db.ts"))
const doc = new pg.Client({ connectionString: chiDoc(COSO) })
await doc.connect()

const THI_TRUONG = ["vn-hanoi", "vn-hcmc", "vn-da-nang", "vn-hai-phong", "vn-hung-yen"]
const LOAI = ["sale", "rent_lt"]
const TRAN_MS = 2000
const sql = (f: string) => readFileSync(join(import.meta.dirname, f), "utf8")
const theoO = (rows: Record<string, unknown>[], cot: string) =>
  new Map(rows.map((r) => [`${r.market}|${r.kind}`, Number(r[cot])]))

const loi: string[] = []
const giaTot = theoO((await doc.query(sql("dem-gia-tot.sql"))).rows, "dong")
const truocGom = theoO((await doc.query(sql("dem-gia-tot.sql"))).rows, "tin_gia_tot")
const tenDuAn = theoO((await doc.query(sql("dem-ten-du-an.sql"))).rows, "tin_co_ten_du_an")

console.log("thị trường | loại | công tắc (loader) | đếm độc lập | ms | tên dự án (loader) | đếm độc lập")
let tongDeal = 0, tongTen = 0, lechBoGom = 0
for (const m of THI_TRUONG) {
  for (const k of LOAI) {
    const f = offers.parseOfferFilters(new URLSearchParams(`kind=${k}&deal=1`))
    const t0 = performance.now()
    const n = await offers.countDealOffers(m, f)
    const ms = Math.round(performance.now() - t0)
    const ten = await offers.countProjectNamedOffers(m, offers.parseOfferFilters(new URLSearchParams(`kind=${k}`)))
    const o = `${m}|${k}`
    const kv = giaTot.get(o) ?? 0, kvTen = tenDuAn.get(o) ?? 0
    console.log(`${m} | ${k} | ${n} | ${kv} | ${ms} | ${ten} | ${kvTen}`)
    if (n !== kv) loi.push(`${o}: công tắc ${n} ≠ đếm độc lập ${kv}`)
    if (ten !== kvTen) loi.push(`${o}: tên dự án ${ten} ≠ đếm độc lập ${kvTen}`)
    if (ms > TRAN_MS) loi.push(`${o}: đếm công tắc ${ms} ms > ${TRAN_MS} ms`)
    if (n !== (truocGom.get(o) ?? 0)) lechBoGom++
    tongDeal += n
    tongTen += ten
  }
}
console.log(`TỔNG công tắc ${tongDeal} · tên dự án ${tongTen}`)
if (tongDeal === 0) loi.push("tổng công tắc = 0")
if (tongTen === 0) loi.push("tổng tên dự án = 0")
// Đối chứng đỏ: câu đếm bỏ gom (tin_gia_tot) phải lệch loader ở ít nhất một ô, không thì phép so không phân biệt được gom.
if (lechBoGom === 0) loi.push("đối chứng: câu đếm bỏ gom không lệch ô nào — phép so không bắt được gom")
else console.log(`đối chứng đỏ: câu đếm bỏ gom lệch ${lechBoGom} ô (đúng kỳ vọng)`)

await doc.end()
await pool.end()
if (loi.length) {
  console.error(`LỆCH:\n${loi.join("\n")}`)
  process.exit(1)
}
console.log("KHỚP: lệch 0 ở mọi ô")
