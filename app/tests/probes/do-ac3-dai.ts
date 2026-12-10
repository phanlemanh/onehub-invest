// do-ac3-dai.ts — từ bản sửa jit-off (offers-public tự chạy câu có vế dải trong giao dịch SET LOCAL jit = off ở máy thu), «hien-tai» và «san-pham» cùng mã; số «hien-tai» JIT bật lấy ở log @4cf2476e, @9197bee7. GC3 dien-tich-suy-ra-len-cong, đo hồi quy E4B-AC-3 (GS phán 05/12 09:36Z: về gần mức cũ, ngưỡng nội bộ
// ≤ 350 ms khi chạy riêng, tải < 6). Đo getPublicOffers vn-hcmc sale ở mọi sort cho từng cách viết vế diện tích, kiểm mỗi biến
// thể trả CÙNG offerId/total/withPhone với bản hiện tại, và in EXPLAIN ANALYZE của câu đếm. CHỈ ĐỌC; chỉ nhận DATABASE_URL
// trỏ DB lượt oneinvest_suite_* đã áp 158 + 168. Chạy: cd app && DATABASE_URL=… node --import tsx tests/probes/do-ac3-dai.ts
import { readFileSync, unlinkSync, writeFileSync } from "node:fs"
import { loadavg } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import pg from "pg"

import { OFFER_SORTS, parseOfferFilters } from "../../src/lib/offers-filters"

type Offers = typeof import("../../src/lib/offers-public")
const TEP = join(import.meta.dirname, "../../src/lib/offers-public.ts")
// Dòng thay vế diện tích; `null` = nạp nguyên bản sản phẩm.
const DONG_DAI = /^const DIEN_TICH_DAI = .*;$/m
const TT = "vn-hcmc"
const LAN = 3

/** Nạp offers-public với vế dải thay bằng `ve` (module cạnh tệp thật, dùng chung ./db), xoá tệp ngay sau khi nạp. */
async function napBien(nhan: string, ve: string | null): Promise<Offers> {
  const src = readFileSync(TEP, "utf8")
  if (!DONG_DAI.test(src)) throw new Error("KHONG THAY DONG DIEN_TICH_DAI")
  const tep = join(import.meta.dirname, `../../src/lib/.do-ac3-${nhan}-${process.pid}.ts`)
  writeFileSync(tep, ve === null ? src : src.replace(DONG_DAI, `const DIEN_TICH_DAI = ${JSON.stringify(ve)};`))
  try {
    return await import(pathToFileURL(tep).href)
  } finally {
    unlinkSync(tep)
  }
}

async function main() {
  const url = process.env.DATABASE_URL ?? ""
  if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(url)) throw new Error("cần DATABASE_URL trỏ DB lượt oneinvest_suite_<…> đã áp 158, 168")
  const c = new pg.Client({ connectionString: url })
  await c.connect()
  await c.query("SET default_transaction_read_only = on")
  const co = (await c.query(`SELECT to_regclass('offer_area_band') IS NOT NULL AS co`)).rows[0].co
  if (!co) throw new Error("DB không có offer_area_band")
  let t0 = performance.now()
  const ids: string[] = (await c.query(`SELECT offer_id FROM offer_area_band`)).rows.map((r) => r.offer_id)
  console.log(`offer_area_band: ${ids.length} dòng, đọc trọn ${(performance.now() - t0).toFixed(0)} ms · tải ${loadavg()[0].toFixed(1)}`)
  const thieu = await c.query(
    `SELECT count(*) FILTER (WHERE coalesce(o.area_m2, 0) = 0)::int AS thieu, count(*) FILTER (WHERE coalesce(o.area_m2, 0) = 0 AND o.source = 'S03')::int AS thieu_s03, count(*)::int AS tat_ca
       FROM sale_offers o JOIN areas a ON a.id = o.area_id WHERE o.kind = 'sale' AND (a.id = $1 OR a.parent_id = $1)`,
    [TT],
  )
  console.log(`${TT} sale: ${JSON.stringify(thieu.rows[0])}`)

  // Bốn biến thể case, vo-huong, vo-huong-s03, mang đã đo ở 4cf2476e (log ở thư mục ghi chú của đợt); lượt này: bản EXISTS
  // («hien-tai»), bản sản phẩm trên nhánh («san-pham») và bản EXISTS chạy trong giao dịch SET LOCAL jit = off («jit-off»).
  const BIEN: [string, string | null][] = [
    ["hien-tai", "(o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))"],
    ["san-pham", null],
  ]
  const cu = await napBien("cu", "o.area_m2 > 0")
  const mods = new Map<string, Offers>()
  for (const [nhan, ve] of BIEN) mods.set(nhan, await napBien(nhan, ve))
  const { pool } = await import("../../src/lib/db")
  type Q = { query: unknown }
  /** Chạy fn với mọi pool.query trỏ vào MỘT client đang ở giao dịch READ ONLY có SET LOCAL jit = off. */
  async function trongJitOff<T>(fn: () => Promise<T>): Promise<T> {
    const cl = await pool.connect()
    const gocQ = (pool as unknown as Q).query
    await cl.query("BEGIN READ ONLY")
    await cl.query("SET LOCAL jit = off")
    ;(pool as unknown as Q).query = cl.query.bind(cl)
    try {
      return await fn()
    } finally {
      ;(pool as unknown as Q).query = gocQ
      await cl.query("COMMIT")
      cl.release()
    }
  }
  const hienTai = mods.get("hien-tai")!
  const jitOff: Offers["getPublicOffers"] = (tt, f) => trongJitOff(() => hienTai.getPublicOffers(tt, f))

  // EXPLAIN câu đếm (vế VISIBLE thật của từng biến thể, qua apDai) — chỉ dòng đầu và các nút SubPlan/Hash.
  for (const [nhan] of BIEN) {
    const m = mods.get(nhan)!
    const sql = await m.apDai(`SELECT count(*) FROM sale_offers o JOIN areas a ON a.id = o.area_id WHERE ${m.VISIBLE} AND o.kind = 'sale' AND (a.id = $1 OR a.parent_id = $1)`)
    const ke = (await c.query(`EXPLAIN (ANALYZE, BUFFERS) ${sql}`, [TT])).rows.map((r) => r["QUERY PLAN"] as string)
    console.log(`--- EXPLAIN ${nhan}: ${ke.filter((d) => /SubPlan|Hash|Execution Time|Planning Time|offer_area_band|field_assertions|silver_labels/.test(d)).slice(0, 14).join("\n    ")}`)
  }

  // EXPLAIN đúng câu trang đầu mà getPublicOffers gửi (bắt từ pool.query), newest và price-desc.
  // Giữ HÀM GỐC (không bind) để trả lại: offers-public so pool.query với hàm lúc nạp để biết có đang trong ảnh chụp của thước
  // không; trả lại bản bind thì mọi lượt đo sau đi đường thường, «san-pham» mất SET LOCAL jit = off (lượt MSA @a450ab4d).
  const gocKhongBind = pool.query
  const goc = pool.query.bind(pool) as (...a: unknown[]) => Promise<unknown>
  let bat: { text: string; values: unknown[] } | null = null
  ;(pool as unknown as { query: unknown }).query = (text: unknown, values?: unknown) => {
    if (typeof text === "string" && text.includes("FROM khoa k")) bat = { text, values: (values as unknown[]) ?? [] }
    return goc(text, values)
  }
  for (const sort of ["newest", "price-desc"]) {
    for (const [nhan] of BIEN) {
      bat = null
      await mods.get(nhan)!.getPublicOffers(TT, parseOfferFilters(new URLSearchParams(`kind=sale&sort=${sort}`)))
      const cau = bat as { text: string; values: unknown[] } | null
      if (!cau) throw new Error(`KHONG BAT DUOC CAU TRANG ${nhan} ${sort}`)
      const ke = (await c.query(`EXPLAIN (ANALYZE, BUFFERS) ${cau.text}`, cau.values)).rows.map((r) => r["QUERY PLAN"] as string)
      console.log(`--- EXPLAIN trang đầu ${sort} ${nhan}:\n    ${ke.join("\n    ")}`)
      if (nhan === "hien-tai") {
        await c.query("BEGIN READ ONLY")
        await c.query("SET LOCAL jit = off")
        const keOff = (await c.query(`EXPLAIN (ANALYZE, BUFFERS) ${cau.text}`, cau.values)).rows.map((r) => r["QUERY PLAN"] as string)
        await c.query("COMMIT")
        console.log(`--- EXPLAIN trang đầu ${sort} jit-off:\n    ${keOff.join("\n    ")}`)
      }
    }
  }
  ;(pool as unknown as { query: unknown }).query = gocKhongBind
  if (pool.query !== gocKhongBind) throw new Error("KHONG TRA LAI DUOC pool.query GOC")

  // Đo xen kẽ như E4B-AC-3: mỗi sort, LAN lượt, lấy min; kiểm cùng kết quả với hien-tai.
  const khoa = (r: Awaited<ReturnType<Offers["getPublicOffers"]>>) => JSON.stringify([r.rows.map((x) => x.offerId), r.total, r.withPhone])
  const bang: Record<string, Record<string, number>> = {}
  const lech: string[] = []
  for (const sort of OFFER_SORTS) {
    const f = parseOfferFilters(new URLSearchParams(`kind=sale&sort=${sort}`))
    const ms: Record<string, number> = {}
    const kq: Record<string, string> = {}
    for (let lan = 0; lan < LAN; lan++) {
      if (lan > 0) await new Promise((x) => setTimeout(x, 2000))
      const cacBan: [string, Offers["getPublicOffers"]][] = [["cu", cu.getPublicOffers], ...[...mods.entries()].map(([k, m]) => [k, m.getPublicOffers] as [string, Offers["getPublicOffers"]]), ["jit-off", jitOff]]
      for (const [nhan, goi] of cacBan) {
        t0 = performance.now()
        const r = await goi(TT, f)
        ms[nhan] = Math.min(ms[nhan] ?? Infinity, performance.now() - t0)
        kq[nhan] = khoa(r)
      }
    }
    for (const nhan of ["san-pham", "jit-off"]) if (kq[nhan] !== kq["hien-tai"]) lech.push(`${sort} ${nhan}`)
    bang[sort] = Object.fromEntries(Object.entries(ms).map(([k, v]) => [k, Math.round(v)]))
  }
  console.log(`tải lúc xong ${loadavg()[0].toFixed(1)}`)
  console.table(bang)
  console.log(lech.length ? `KHAC KET QUA voi hien-tai: ${lech.join(", ")}` : "mọi biến thể cùng kết quả với hien-tai")
  await c.end()
  await pool.end()
}

// Chỉ chạy khi gọi trực tiếp — import để thử không được chạm DB.
if (process.argv[1] && import.meta.filename === process.argv[1]) {
  main().catch((e) => {
    console.error(e)
    process.exit(1)
  })
}
