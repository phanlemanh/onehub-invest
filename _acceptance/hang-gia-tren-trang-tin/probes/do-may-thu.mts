// do-may-thu.mts — hang-gia-tren-trang-tin E8 (AC-8): trên bản chép DB máy thu ở M5, mọi phiên chỉ đọc
// (default_transaction_read_only=on). Với MỌI tin hiện công khai của năm thị trường × Bán, Cho thuê: đọc Trang tin qua loader thật
// (getPublicOffer) và hàm câu thật (rankReason), xếp vào ô cấp × chiều theo câu dựng ra; so câu đếm độc lập probes/dem-hang.sql.
// Hai chiều của tập (S4 r1, t3/t5): mọi tin của câu đếm phải đọc được qua loader (tập câu đếm ⊆ tập loader), và tổng tin hiện công
// khai mà chính loader trả (getPublicOffers, toàn tập, theo loại tin) phải bằng số tin của câu đếm — hai điều cùng đúng thì hai tập
// bằng nhau, nên tin loader hiện mà câu đếm sót cũng thành lệch.
// Đối chứng đỏ trong cùng lệnh, đi qua CÙNG bộ so ô (S4 r1, t2/t4): kỳ vọng dựng từ cột «bỏ trần 50» phải lệch ít nhất một ô.
// Mã thoát (thu phạm vi vòng 3, GS phán 2026-12-06):
//   0 — lệch 0 mọi ô, hai tập bằng nhau, mọi đối chứng đỏ đúng kỳ vọng, và tổng cấp × chiều nằm trong ±3% số ghim theo bản chép
//       04/12 12:35Z (sha256 91143f51…), đếm lúc 2026-12-04T19:10:51Z;
//   4 — như 0, chỉ trừ tổng cấp × chiều lệch quá ±3% số ghim. Câu đếm lọc last_seen theo now() nên trên bản chép đứng yên tổng
//       trôi giảm theo giờ đo: đây là Known limit có tên của hợp đồng, đo lại ở hợp đồng mới «câu đếm mốc cố định»;
//   1 — mọi lỗi khác (lệch ô, một bên sót tin, đối chứng không đỏ, đối chứng mã thoát sai), có hay không kèm lệch số ghim;
//   3 — một bước đọc DB hỏng hay hết trần.
// Đối chứng mã thoát trong cùng lệnh, đi qua CÙNG hàm chấm trên chính dữ liệu đo: cấy một ô lệch (một tin loader không hiện câu)
// phải ra 1, không ra 4; bỏ phép so số ghim phải ra 0 (hay 1 khi lượt đo có lỗi khác). Sai thì thoát 1.
// Biến môi trường cho lượt đối chứng riêng ghi run-log (không đọc DB, chấm lại ảnh đo của lượt chính):
//   HG1_LUU=<tệp> — lượt chính ghi ảnh đo (tập câu đếm, tổng loader, kết quả loader từng tin) ra tệp;
//   HG1_TU=<tệp> — đọc ảnh đo thay cho DB; HG1_DOI_CHUNG=cay-lech-o | bo-tran-ghim — chấm ảnh đo với ô cấy lệch / bỏ phép so số ghim.
import { readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import { join } from "node:path"

const GOC = join(import.meta.dirname, "../../..")
const COSO = process.env.HG1_DB_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest_may_thu"
// Dấu vết từng bước ra stderr (GS 06/12 sau lượt 05–06/12 bị trần 150′ cắt mà không in dòng nào): mỗi bước một dòng bắt đầu và một
// dòng xong kèm giây; vòng gọi loader in tiến độ mỗi 60 giây và gọi tên tin nào một lần gọi quá 10 giây. stdout giữ nguyên.
// Trần mỗi câu: kết nối loader (pool của app) mang statement_timeout HG1_TRAN_LOADER_S (mặc định 300 s) qua options; mỗi câu của
// kết nối đọc riêng đặt statement_timeout HG1_TRAN_CAU_S (mặc định 900 s) ngay trước câu. Hết trần thì thoát 3 kèm tên bước.
const TRAN_LOADER_S = Number(process.env.HG1_TRAN_LOADER_S ?? 300)
const TRAN_CAU_S = Number(process.env.HG1_TRAN_CAU_S ?? 900)
const TU = process.env.HG1_TU
const LUU = process.env.HG1_LUU
const DOI_CHUNG = process.env.HG1_DOI_CHUNG ?? ""
if (!["", "cay-lech-o", "bo-tran-ghim"].includes(DOI_CHUNG)) throw new Error(`HG1_DOI_CHUNG lạ: ${DOI_CHUNG}`)
if (DOI_CHUNG && !TU) throw new Error("HG1_DOI_CHUNG chỉ chạy trên ảnh đo (HG1_TU)")
const T0 = Date.now()
const vet = (s: string) => process.stderr.write(`[hg1-e8 ${new Date().toISOString()} +${((Date.now() - T0) / 1000).toFixed(0)}s] ${s}\n`)
async function buoc<T>(ten: string, f: () => Promise<T>): Promise<T> {
  const t = Date.now()
  vet(`bắt đầu: ${ten}`)
  try {
    const kq = await f()
    vet(`xong: ${ten} · ${((Date.now() - t) / 1000).toFixed(1)} s`)
    return kq
  } catch (e) {
    vet(`HỎNG: ${ten} sau ${((Date.now() - t) / 1000).toFixed(1)} s · ${(e as Error).message}`)
    process.exit(3)
  }
}
const chiDoc = (u: string, tranS?: number) => {
  const x = new URL(u)
  x.searchParams.set("options", `-c default_transaction_read_only=on${tranS ? ` -c statement_timeout=${tranS * 1000}` : ""}`)
  return x.toString()
}

const THI_TRUONG = ["vn-hanoi", "vn-hcmc", "vn-da-nang", "vn-hai-phong", "vn-hung-yen"]
const LOAI = ["sale", "rent_lt"]
const GHIM: Record<string, number> = { "du_an|thap": 2844, "du_an|ngang": 346, "du_an|cao": 4548, "phuong|thap": 37838, "phuong|ngang": 2034, "phuong|cao": 31562 }
type Dong = { offer_id: string; kind: string; market: string | null; cap: string | null; chieu: string | null; chieu_khong_tran: string | null }
/** Ảnh đo: mọi thứ đọc từ DB và loader; hàm chấm chỉ đọc ảnh này. */
type AnhDo = {
  tongTruoc: Record<string, number>; tongSau: Record<string, number>; tap: Dong[]
  tapRong: { kind: string; n: number }[]; ketQua: [string, string | null][]; roi: string[]
}

async function doTuDb(): Promise<AnhDo> {
  const pg = createRequire(join(GOC, "app/package.json"))("pg") as typeof import("pg")
  process.env.DATABASE_URL = chiDoc(COSO, TRAN_LOADER_S)
  const offers = await import(join(GOC, "app/src/lib/offers-public.ts"))
  const deal = await import(join(GOC, "app/src/components/listing/offer-deal.tsx"))
  const { parseOfferFilters } = await import(join(GOC, "app/src/lib/offers-filters.ts"))
  const { pool } = await import(join(GOC, "app/src/lib/db.ts"))
  const doc = new pg.Client({ connectionString: chiDoc(COSO) })
  await doc.connect()
  /** Câu của kết nối đọc riêng, có tên và trần riêng. */
  const cau = (ten: string, sql: string) => buoc(ten, async () => {
    await doc.query(`SET statement_timeout = ${TRAN_CAU_S * 1000}`)
    return (await doc.query(sql)).rows
  })
  vet(`DB ${new URL(COSO).pathname.slice(1)} · trần loader ${TRAN_LOADER_S} s/câu · trần câu đếm ${TRAN_CAU_S} s/câu`)
  // Tổng của loader đo HAI lần, trước và sau câu đếm: bản chép tĩnh nên tập hiện chỉ co lại (cửa sổ 30 ngày trôi); hai lần bằng
  // nhau thì câu đếm phải bằng đúng, khác nhau thì câu đếm phải nằm giữa (đo 02/12: một tin thuê rời tập đúng trong khoảng ấy).
  const tongLoaderLuc = async () => {
    const t: Record<string, number> = {}
    for (const k of LOAI) t[k] = (await offers.getPublicOffers(null, parseOfferFilters(new URLSearchParams(`kind=${k}&limit=1`)), false)).total
    return t
  }
  const tongTruoc = await buoc("tổng loader trước (getPublicOffers × 2 loại tin)", tongLoaderLuc)
  const tap = (await cau("câu đếm độc lập dem-hang.sql", readFileSync(join(import.meta.dirname, "dem-hang.sql"), "utf8"))) as Dong[]
  vet(`câu đếm trả ${tap.length} tin`)
  const tongSau = await buoc("tổng loader sau (getPublicOffers × 2 loại tin)", tongLoaderLuc)
  // Đối chứng đỏ của phép so tập: câu đếm bỏ cửa sổ 30 ngày (tập rộng hơn tập hiện thật) phải bị phép so tập bắt.
  const SQL_DEM = readFileSync(join(import.meta.dirname, "dem-hang.sql"), "utf8")
  const BO_NGUON = "AND o.last_seen >= now() - interval '30 days'"
  if (!SQL_DEM.includes(BO_NGUON)) throw new Error("dem-hang.sql không còn cửa sổ 30 ngày — đối chứng tập không áp được")
  const tapRong = (await cau("đối chứng tập: câu đếm bỏ cửa sổ 30 ngày",
    `SELECT kind, count(*)::int AS n FROM (${SQL_DEM.replace(BO_NGUON, "").replace(/;\s*$/, "")}) x GROUP BY kind`)) as { kind: string; n: number }[]
  const chieuCua = (c: string) => (/thấp hơn/.test(c) ? "thap" : /cao hơn/.test(c) ? "cao" : "ngang")
  async function song<T>(xs: T[], n: number, f: (x: T) => Promise<void>) {
    let i = 0
    await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) await f(xs[i++]) }))
  }
  // Mọi tin hiện công khai (mọi thị trường) qua loader — số ghim là số toàn tập; mười ô in riêng.
  const ketQua = new Map<string, string | null>()
  // Tin rời tập hiện công khai giữa lúc đếm độc lập và lúc loader đọc (cửa sổ 30 ngày trôi trong lượt đo dài): loại khỏi CẢ HAI
  // phía và in số, không tính là lệch. Chiều ngược (tin loader hiện mà câu đếm không có) bắt ở phép so tổng tập phía dưới.
  const roi = new Set<string>()
  await buoc(`đọc Trang tin qua loader cho ${tap.length} tin (getPublicOffer, 8 luồng)`, async () => {
    let xong = 0, cham = 0
    const moc = Date.now()
    const nhip = setInterval(() => {
      const s = (Date.now() - moc) / 1000
      vet(`  tiến độ ${xong}/${tap.length} tin · ${(xong / Math.max(s, 1)).toFixed(1)} tin/s · ${cham} lần gọi quá 10 s`)
    }, 60_000)
    try {
      await song(tap, 8, async (r) => {
        const t = Date.now()
        let d
        try {
          d = await offers.getPublicOffer(r.offer_id)
        } catch (e) {
          throw new Error(`getPublicOffer(${r.offer_id}) sau ${((Date.now() - t) / 1000).toFixed(1)} s: ${(e as Error).message}`)
        }
        const s = (Date.now() - t) / 1000
        if (s > 10) { cham++; vet(`  chậm: getPublicOffer(${r.offer_id}) ${s.toFixed(1)} s`) }
        xong++
        if (!d) roi.add(r.offer_id)
        ketQua.set(r.offer_id, !d || d.deal || !d.rank ? null : `${d.rank.cap}|${chieuCua(deal.rankReason(d.rank))}`)
      })
    } finally {
      clearInterval(nhip)
    }
  })
  await doc.end()
  await pool.end()
  return { tongTruoc, tongSau, tap, tapRong, ketQua: [...ketQua], roi: [...roi] }
}

/** Hàm chấm duy nhất: lượt chính, đối chứng trong lệnh và lượt đối chứng riêng đều đi qua đây. `khac` → thoát 1, `ghim` → thoát 4. */
function cham(a: AnhDo, ketQua: Map<string, string | null>, boSoGhim: boolean, inRa: (s: string) => void) {
  const khac: string[] = [], ghim: string[] = []
  const { tap, tongTruoc, tongSau, tapRong } = a
  const roi = new Set(a.roi)
  inRa(`tin rời tập hiện trong lúc đo: ${roi.size}`)
  if (roi.size > tap.length * 0.01) khac.push(`tin rời tập hiện ${roi.size} > 1% — đo lại`)
  // Kỳ vọng mỗi tin: cột `chieu` (luật AC-1…AC-4); đối chứng đỏ dùng chiều «bỏ trần» — tin quá trần đếm như có câu.
  const kyVong = (r: Dong) => r.chieu
  const kyVongBoTran = (r: Dong) => r.chieu ?? (r.chieu_khong_tran !== null && r.cap !== null ? r.chieu_khong_tran : null)
  const dem = (rs: Dong[], kvCua: (r: Dong) => string | null = kyVong) => {
    const kv: Record<string, number> = {}, ld: Record<string, number> = {}
    for (const r of rs) {
      if (roi.has(r.offer_id)) continue
      const c = kvCua(r)
      if (c && c !== "gia-tot") kv[`${r.cap}|${c}`] = (kv[`${r.cap}|${c}`] ?? 0) + 1
      const x = ketQua.get(r.offer_id)
      if (x) ld[x] = (ld[x] ?? 0) + 1
    }
    return { kv, ld }
  }
  const tong: Record<string, number> = {}
  let lechKhongTran = 0
  inRa("ô | cấp×chiều: loader / đếm độc lập")
  const nhom = [...THI_TRUONG.flatMap((m) => LOAI.map((k) => [m, k] as const)), ["(khác)", "*"] as const]
  for (const [m, k] of nhom) {
    const cua = tap.filter((r) => (m === "(khác)" ? !THI_TRUONG.includes(r.market ?? "") : r.market === m && r.kind === k))
    const { kv, ld } = dem(cua)
    const o = Object.keys({ ...kv, ...ld }).sort()
    inRa(`${m}|${k} | ${o.map((x) => `${x}: ${ld[x] ?? 0}/${kv[x] ?? 0}`).join(" · ") || "(không tin)"}`)
    for (const x of o) {
      if ((ld[x] ?? 0) !== (kv[x] ?? 0)) khac.push(`${m}|${k}|${x}: loader ${ld[x] ?? 0} ≠ đếm độc lập ${kv[x] ?? 0}`)
      tong[x] = (tong[x] ?? 0) + (ld[x] ?? 0)
    }
    const bt = dem(cua, kyVongBoTran)
    const oBt = Object.keys({ ...bt.kv, ...bt.ld }).filter((x) => (bt.ld[x] ?? 0) !== (bt.kv[x] ?? 0))
    if (oBt.length) { lechKhongTran++; inRa(`  đối chứng bỏ trần lệch ở ${m}|${k}: ${oBt.join(", ")}`) }
  }
  const tongAll = Object.values(tong).reduce((x, y) => x + y, 0)
  inRa(`TỔNG ${tongAll} · ${Object.entries(tong).map(([x, n]) => `${x} ${n}`).join(" · ")}`)
  if (tongAll === 0) khac.push("tổng = 0")
  let tapDoiChung = 0
  for (const k of LOAI) {
    const n = tap.filter((r) => r.kind === k).length
    const [p, q] = [tongTruoc[k], tongSau[k]]
    inRa(`tập ${k}: loader ${p} (trước) / ${q} (sau) · câu đếm ${n}`)
    const lechTap = (x: number) => (p === q ? x !== p : !(p >= x && x >= q))
    if (lechTap(n)) khac.push(`tập ${k}: loader trả ${p}/${q} tin hiện công khai, câu đếm ${n} — một bên sót tin`)
    const r = tapRong.find((t) => t.kind === k)?.n ?? 0
    if (r > n) {
      if (lechTap(r)) { inRa(`  đối chứng tập ${k}: câu đếm bỏ cửa sổ 30 ngày (${r}) bị bắt (đúng kỳ vọng)`); tapDoiChung++ }
      else khac.push(`đối chứng tập ${k}: câu đếm bỏ cửa sổ 30 ngày (${r}) không bị phép so tập bắt`)
    }
  }
  if (boSoGhim) inRa("bỏ phép so số ghim ±3% (đối chứng)")
  else for (const [x, g] of Object.entries(GHIM)) {
    const n = tong[x] ?? 0
    inRa(`số ghim ${x}: ${n} / ${g} (${(((n - g) / g) * 100).toFixed(1)}%)`)
    if (Math.abs(n - g) > g * 0.03) ghim.push(`${x}: ${n} lệch quá 3% số ghim 04/12 (${g}) — xét bản chép mới`)
  }
  if (tapDoiChung === 0) khac.push("đối chứng tập: bỏ cửa sổ 30 ngày không rộng thêm loại tin nào — phép so tập chưa từng đỏ")
  if (lechKhongTran === 0) khac.push("đối chứng: kỳ vọng bỏ trần 50 không lệch ô nào qua bộ so — phép so không phân biệt được trần")
  else inRa(`đối chứng đỏ: kỳ vọng bỏ trần lệch ${lechKhongTran} ô qua cùng bộ so (đúng kỳ vọng)`)
  return { khac, ghim }
}
const maThoat = (k: { khac: string[]; ghim: string[] }) => (k.khac.length ? 1 : k.ghim.length ? 4 : 0)
/** Cấy một ô lệch: tin đầu (theo offer_id) của năm thị trường mà loader hiện câu đổi thành «không câu» — đúng một ô loader ≠ đếm. */
function cayLechO(a: AnhDo, ketQua: Map<string, string | null>) {
  const roi = new Set(a.roi)
  const r = [...a.tap].sort((x, y) => (x.offer_id < y.offer_id ? -1 : 1))
    .find((x) => THI_TRUONG.includes(x.market ?? "") && !roi.has(x.offer_id) && ketQua.get(x.offer_id))
  if (!r) throw new Error("không có tin nào để cấy lệch")
  const m = new Map(ketQua)
  m.set(r.offer_id, null)
  return { m, o: `${r.market}|${r.kind}|${ketQua.get(r.offer_id)}` }
}

let anh: AnhDo
if (TU) {
  anh = JSON.parse(readFileSync(TU, "utf8")) as AnhDo
  vet(`đọc ảnh đo từ tệp (không đọc DB): ${anh.tap.length} tin · đối chứng ${DOI_CHUNG || "không"}`)
} else {
  anh = await doTuDb()
  if (LUU) { writeFileSync(LUU, JSON.stringify(anh)); vet(`ghi ảnh đo ra ${LUU}`) }
}
let ketQua = new Map(anh.ketQua)
if (DOI_CHUNG === "cay-lech-o") {
  const c = cayLechO(anh, ketQua)
  ketQua = c.m
  console.log(`đối chứng cấy lệch: một tin ở ô ${c.o} đổi thành «không câu»`)
}
const kq = cham(anh, ketQua, DOI_CHUNG === "bo-tran-ghim", (s) => console.log(s))
if (!DOI_CHUNG) {
  // Đối chứng mã thoát trong cùng lệnh, cùng hàm chấm, cùng dữ liệu đo.
  const kyVongBo = kq.khac.length ? 1 : 0
  const c = cayLechO(anh, ketQua)
  const mCay = maThoat(cham(anh, c.m, false, () => {}))
  const mBo = maThoat(cham(anh, ketQua, true, () => {}))
  console.log(`đối chứng mã thoát: cấy một ô lệch (${c.o}) → ${mCay} (kỳ vọng 1) · bỏ phép so số ghim → ${mBo} (kỳ vọng ${kyVongBo})`)
  if (mCay !== 1) kq.khac.push(`đối chứng mã thoát: cấy một ô lệch ra ${mCay}, không ra 1 — lệch ô có thể lọt thành mã 4`)
  if (mBo !== kyVongBo) kq.khac.push(`đối chứng mã thoát: bỏ phép so số ghim ra ${mBo}, kỳ vọng ${kyVongBo}`)
}
const ma = maThoat(kq)
if (kq.khac.length) console.error(`LỆCH:\n${kq.khac.join("\n")}`)
if (kq.ghim.length) console.error(`LỆCH TỔNG SO SỐ GHIM ±3% (Known limit, cửa sổ 30 ngày theo now()):\n${kq.ghim.join("\n")}`)
if (ma === 0) console.log("KHỚP: lệch 0 ở mọi ô")
else if (ma === 4) console.log("KHỚP Ô: lệch 0 ở mọi ô, hai tập bằng nhau; chỉ tổng lệch quá ±3% số ghim — thoát 4")
process.exit(ma)
