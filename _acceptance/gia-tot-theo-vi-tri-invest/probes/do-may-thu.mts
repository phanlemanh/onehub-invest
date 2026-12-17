// do-may-thu.mts — gia-tot-theo-vi-tri-invest E9 (AC-9): danh sách «Dự án» và số tin theo dự án do loader thật trả, so câu đếm độc
// lập probes/dem-du-an.sql trên bản chép DB máy thu ở M5. Mọi phiên chỉ đọc (default_transaction_read_only=on), không ghi byte nào.
// Tổng mỗi ô so thêm cột tin_gia_tot của câu đếm CG7 (một định nghĩa tập giá tốt).
// Đối chứng đỏ trong cùng lệnh, qua cùng bộ so: câu đếm đọc asset_nodes qua bản xoá tên một nút có thật (dựng nút không tên mà
// không ghi DB) phải báo lệch, thông điệp nêu ô. Thoát 0 chỉ khi lệch 0 mọi dự án, mọi ô, và đối chứng đỏ đúng hướng.
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

const GOC = join(import.meta.dirname, "../../..")
// Gốc kho không có node_modules: mượn pg của app (bẫy kỹ thuật 6).
const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg")
const COSO = process.env.CG14_DB_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest"
const chiDoc = (u: string) => {
  const x = new URL(u)
  x.searchParams.set("options", "-c default_transaction_read_only=on")
  return x.toString()
}
process.env.DATABASE_URL = chiDoc(COSO)
const offers = await import(join(GOC, "app/src/lib/offers-public.ts"))
const { dealReason } = await import(join(GOC, "app/src/components/listing/offer-deal.tsx"))
const { pool } = await import(join(GOC, "app/src/lib/db.ts"))
const doc = new pg.Client({ connectionString: chiDoc(COSO) })
await doc.connect()

const THI_TRUONG = ["vn-hanoi", "vn-hcmc", "vn-da-nang", "vn-hai-phong", "vn-hung-yen"]
const LOAI = ["sale", "rent_lt"] as const
const sqlDuAn = readFileSync(join(import.meta.dirname, "dem-du-an.sql"), "utf8")
const sqlCg7 = readFileSync(join(GOC, "_acceptance/can-gia-tot-tren-invest/probes/dem-gia-tot.sql"), "utf8")

type Dong = { market: string; kind: string; nut: string; tin_gia_tot: string; dong: string }
type LoaderO = Map<string, { n: number; dong: number }>

/** Kết quả loader mỗi ô: nút → (n trên lựa chọn, số dòng khi lọc đúng dự án ở chế độ giá tốt). */
const loader = new Map<string, LoaderO>()
let msMax = 0
for (const m of THI_TRUONG) {
  for (const k of LOAI) {
    const o: LoaderO = new Map()
    for (const p of await offers.getOfferDealProjects(m, k)) {
      const t0 = performance.now()
      const dong = await offers.countDealOffers(m, offers.parseOfferFilters(new URLSearchParams(`kind=${k}&deal=1&project=${p.id}`)))
      msMax = Math.max(msMax, performance.now() - t0)
      o.set(p.id, { n: p.n, dong })
    }
    loader.set(`${m}|${k}`, o)
  }
}

/**
 * Vế độ tin cậy (AC-9, hợp đồng: «mức độ tin cậy trên dòng loader khớp n của dòng hạng ở mọi tin»): mỗi ô × dự án, lật hết các trang
 * danh sách chế độ giá tốt có lọc dự án; mỗi dòng, n đọc ĐỘC LẬP từ offer_price_rank (cấp dự án) → mức theo ngưỡng viết tay ở đây
 * (≥ 50 cao, 20–49 trung bình, 10–19 thấp; không gọi hằng của app) → dòng lý do loader dựng phải kết thúc bằng vế đó.
 */
const mucTay = (n: number, buoc = 0) => (n >= 50 + buoc ? "cao" : n >= 20 + buoc ? "trung bình" : n >= 10 + buoc ? "thấp" : null)
const TRANG = 50 // OFFERS_MAX_LIMIT: limit lớn hơn bị kẹp về 50
type DongTinCay = { o: string; id: string; nLoader: number | null; nHang: number | undefined; ly: string }
const dongTC: DongTinCay[] = []
for (const [o, lo] of loader) {
  const [m, k] = o.split("|")
  for (const nut of lo.keys()) {
    for (let trang = 1; ; trang++) {
      const f = offers.parseOfferFilters(new URLSearchParams(`kind=${k}&deal=1&project=${nut}&limit=${TRANG}&offset=${(trang - 1) * TRANG}`))
      const { rows } = await offers.getPublicOffers(m, f, true)
      if (!rows.length) break
      const nHang = new Map((await doc.query(`SELECT offer_id, n FROM offer_price_rank WHERE cap = 'du_an' AND offer_id = ANY($1)`,
        [rows.map((r: { offerId: string }) => r.offerId)])).rows.map((r) => [r.offer_id, Number(r.n)]))
      for (const r of rows) dongTC.push({ o: `${o}|${nut}`, id: r.offerId, nLoader: r.deal?.n ?? null, nHang: nHang.get(r.offerId), ly: r.deal ? dealReason(r.deal) : "" })
      if (rows.length < TRANG) break
    }
  }
}
/** Phép so vế độ tin cậy, dùng chung cho đo thật và đối chứng (buoc = dời mọi ngưỡng). */
function soTinCay(buoc = 0): string[] {
  const loi: string[] = []
  for (const d of dongTC) {
    const muc = d.nHang === undefined ? null : mucTay(d.nHang, buoc)
    if (d.nLoader === null) loi.push(`${d.o}|${d.id}: dòng không có khối giá tốt`)
    else if (d.nLoader !== d.nHang) loi.push(`${d.o}|${d.id}: n loader ${d.nLoader} ≠ n dòng hạng ${d.nHang}`)
    else if (!muc || !d.ly.endsWith(` · độ tin cậy ${muc}`)) loi.push(`${d.o}|${d.id}: n ${d.nHang} mà dòng lý do «${d.ly}»`)
  }
  return loi
}

/** Bộ so dùng chung cho phép đo và đối chứng: lệch hai chiều theo nút, n, số dòng sau gom. */
function so(dongs: Dong[]): string[] {
  const loi: string[] = []
  for (const [o, lo] of loader) {
    const [m, k] = o.split("|")
    const kv = new Map(dongs.filter((d) => d.market === m && d.kind === k).map((d) => [d.nut, d]))
    for (const nut of lo.keys()) if (!kv.has(nut)) loi.push(`${o}: loader có nút ${nut}, câu đếm không có`)
    for (const nut of kv.keys()) if (!lo.has(nut)) loi.push(`${o}: câu đếm có nút ${nut}, loader không có`)
    for (const [nut, d] of kv) {
      const l = lo.get(nut)
      if (!l) continue
      if (l.n !== Number(d.tin_gia_tot)) loi.push(`${o}|${nut}: n ${l.n} ≠ đếm ${d.tin_gia_tot}`)
      if (l.dong !== Number(d.dong)) loi.push(`${o}|${nut}: số dòng ${l.dong} ≠ đếm ${d.dong}`)
    }
  }
  return loi
}

const dem = (await doc.query<Dong>(sqlDuAn)).rows
const loi = so(dem)
const cg7 = new Map((await doc.query(sqlCg7)).rows.map((r) => [`${r.market}|${r.kind}`, Number(r.tin_gia_tot)]))

console.log("thị trường | loại | dự án (loader) | dự án (đếm) | tổng n (loader) | tin giá tốt CG7")
let tongDuAn = 0
const nutRieng = new Set<string>()
for (const [o, lo] of loader) {
  const [m, k] = o.split("|")
  const soDem = dem.filter((d) => d.market === m && d.kind === k).length
  const tongN = [...lo.values()].reduce((s, x) => s + x.n, 0)
  const kvCg7 = cg7.get(o) ?? 0
  console.log(`${m} | ${k} | ${lo.size} | ${soDem} | ${tongN} | ${kvCg7}`)
  if (tongN !== kvCg7) loi.push(`${o}: tổng n ${tongN} ≠ tin_gia_tot CG7 ${kvCg7}`)
  tongDuAn += lo.size
  for (const nut of lo.keys()) nutRieng.add(nut)
}
console.log(`TỔNG lựa chọn ${tongDuAn} · nút riêng ${nutRieng.size} · lâu nhất mỗi lần đếm công tắc ${Math.round(msMax)} ms`)
if (tongDuAn === 0) loi.push("không có dự án nào — phép đo rỗng")
const demMuc = new Map<string, number>()
for (const d of dongTC) { const k = String(d.nHang === undefined ? null : mucTay(d.nHang)); demMuc.set(k, (demMuc.get(k) ?? 0) + 1) }
console.log(`độ tin cậy: ${dongTC.length} dòng danh sách đã soát · theo mức ${[...demMuc].map(([k, v]) => `${k} ${v}`).join(" · ")}`)
const tongDong = [...loader.values()].reduce((s, lo) => s + [...lo.values()].reduce((t, x) => t + x.dong, 0), 0)
if (dongTC.length !== tongDong) loi.push(`độ tin cậy: soát ${dongTC.length} dòng ≠ tổng số dòng theo dự án ${tongDong}`)
loi.push(...soTinCay())
// Đối chứng đỏ của vế độ tin cậy, qua cùng phép so: dời mọi ngưỡng lên 1 thì mọi dòng n ∈ {10, 20, 50} phải lệch.
const bien = dongTC.filter((d) => d.nHang === 10 || d.nHang === 20 || d.nHang === 50).length
const lechDoi = soTinCay(1).length
if (bien === 0) console.log("đối chứng độ tin cậy: dữ liệu không có dòng biên n ∈ {10, 20, 50} — không dựng được đối chứng")
else if (lechDoi === bien) console.log(`đối chứng độ tin cậy đỏ: dời ngưỡng +1 → ${lechDoi} lệch = ${bien} dòng biên (đúng kỳ vọng)`)
else loi.push(`đối chứng độ tin cậy: dời ngưỡng +1 ra ${lechDoi} lệch, mong ${bien} dòng biên`)

// Đối chứng đỏ: xoá tên một nút có thật trong bản asset_nodes của câu đếm; bộ so phải nêu đúng ô có nút ấy.
const mau = dem[0]
if (mau) {
  const banXoa = `(SELECT id, CASE WHEN id::text = '${mau.nut.replace(/'/g, "")}' THEN '' ELSE name END AS name FROM asset_nodes)`
  const sqlDoi = sqlDuAn.replace("JOIN asset_nodes n ON", `JOIN ${banXoa} n ON`)
  if (sqlDoi === sqlDuAn) loi.push("đối chứng: không dựng được câu đếm đối chứng")
  else {
    const doi = so((await doc.query<Dong>(sqlDoi)).rows)
    const o = `${mau.market}|${mau.kind}`
    if (doi.some((x) => x.startsWith(o) && x.includes(mau.nut))) console.log(`đối chứng đỏ: ${doi.length} lệch, gồm «${doi.find((x) => x.includes(mau.nut))}» (đúng kỳ vọng)`)
    else loi.push(`đối chứng: nút ${mau.nut} mất tên mà bộ so không nêu ô ${o}`)
  }
}

// Đối chứng nguyên văn hợp đồng (bỏ điều kiện tên nút), chạy kèm theo phán của GS 04/12 (mục «Treo»): trên dữ liệu không có nút
// mồ côi hay không tên thì phép này tương đương câu đếm thật — in số đo, không coi là đỏ; có nút như vậy thì nó phải đỏ.
const sqlBoTen = sqlDuAn.replace(/WHERE nullif\(btrim\(n\.name\), ''\) IS NOT NULL -- @ten/, "WHERE true -- @ten (bỏ)")
if (sqlBoTen === sqlDuAn) loi.push("đối chứng nguyên văn: không bỏ được điều kiện tên")
else {
  const boTen = so((await doc.query<Dong>(sqlBoTen)).rows)
  const { rows: [nut] } = await doc.query(`SELECT count(DISTINCT r.nut) FILTER (WHERE n.id IS NULL)::int AS mo_coi,
      count(DISTINCT r.nut) FILTER (WHERE n.id IS NOT NULL AND nullif(btrim(n.name), '') IS NULL)::int AS khong_ten,
      count(DISTINCT r.nut)::int AS tat_ca
    FROM offer_price_rank r LEFT JOIN asset_nodes n ON n.id::text = r.nut WHERE r.cap = 'du_an' AND r.nhan = 'gia-tot'`)
  if (boTen.length) console.log(`đối chứng nguyên văn (bỏ điều kiện tên) đỏ: ${boTen.length} lệch, gồm «${boTen[0]}»`)
  else if (nut.khong_ten === 0) console.log(`đối chứng nguyên văn (bỏ điều kiện tên): tương đương trên dữ liệu hiện tại — ${nut.mo_coi} nút mồ côi, ${nut.khong_ten} nút không tên trong ${nut.tat_ca} nút (không tính là đỏ, xem «Treo»)`)
  else loi.push(`đối chứng nguyên văn: có ${nut.khong_ten} nút không tên mà bỏ điều kiện tên không làm lệch — bộ so hỏng`)
}

await doc.end()
await pool.end()
if (loi.length) {
  console.error(`LỆCH:\n${loi.join("\n")}`)
  process.exit(1)
}
console.log("KHỚP: lệch 0 mọi dự án, mọi ô")
