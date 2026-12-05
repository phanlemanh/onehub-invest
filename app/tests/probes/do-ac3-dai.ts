// do-ac3-dai.ts — «hien-tai» là bản OR EXISTS trước sửa; «san-pham» là offers-public đang có trên nhánh. GC3 dien-tich-suy-ra-len-cong, đo hồi quy E4B-AC-3 (GS phán 05/12 09:36Z: về gần mức cũ, ngưỡng nội bộ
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
// Dòng thay vế diện tích trong apDai; `null` = nạp nguyên bản sản phẩm (mảng id có nhớ, sau sửa E4B-AC-3).
const DONG_DAI = /^  const dienTich = .*;$/m
const TT = "vn-hcmc"
const LAN = 3

/** Nạp offers-public với vế dải thay bằng `ve` (module cạnh tệp thật, dùng chung ./db), xoá tệp ngay sau khi nạp. */
async function napBien(nhan: string, ve: string | null): Promise<Offers> {
  const src = readFileSync(TEP, "utf8")
  if (!DONG_DAI.test(src)) throw new Error("KHONG THAY DONG dienTich trong apDai")
  const tep = join(import.meta.dirname, `../../src/lib/.do-ac3-${nhan}-${process.pid}.ts`)
  writeFileSync(tep, ve === null ? src : src.replace(DONG_DAI, `  const dienTich = co ? ${JSON.stringify(ve)} : DIEN_TICH_CU;`))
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

  const mang = `ARRAY[${ids.map((x) => `'${String(x).replaceAll("'", "''")}'`).join(",")}]::text[]`
  const BIEN: [string, string | null][] = [
    ["hien-tai", "(o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))"],
    ["case", "(CASE WHEN o.area_m2 > 0 THEN true WHEN o.source <> 'S03' THEN false ELSE EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id) END)"],
    // Tương đương LATERAL theo offer_id trong một vế WHERE: câu con vô hướng không băm được, tra từng tin thiếu m².
    ["vo-huong", "(o.area_m2 > 0 OR (SELECT true FROM offer_area_band b WHERE b.offer_id = o.offer_id LIMIT 1))"],
    ["vo-huong-s03", "(o.area_m2 > 0 OR (o.source = 'S03' AND coalesce(o.area_m2, 0) = 0 AND (SELECT true FROM offer_area_band b WHERE b.offer_id = o.offer_id LIMIT 1)))"],
    ["mang", `(o.area_m2 > 0 OR o.offer_id = ANY(${mang}))`],
    ["san-pham", null],
  ]
  const cu = await napBien("cu", "o.area_m2 > 0")
  const mods = new Map<string, Offers>()
  for (const [nhan, ve] of BIEN) mods.set(nhan, await napBien(nhan, ve))

  // EXPLAIN câu đếm (vế VISIBLE thật của từng biến thể, qua apDai) — chỉ dòng đầu và các nút SubPlan/Hash.
  for (const [nhan] of BIEN) {
    const m = mods.get(nhan)!
    const sql = await m.apDai(`SELECT count(*) FROM sale_offers o JOIN areas a ON a.id = o.area_id WHERE ${m.VISIBLE} AND o.kind = 'sale' AND (a.id = $1 OR a.parent_id = $1)`)
    const ke = (await c.query(`EXPLAIN (ANALYZE, BUFFERS) ${sql}`, [TT])).rows.map((r) => r["QUERY PLAN"] as string)
    console.log(`--- EXPLAIN ${nhan}: ${ke.filter((d) => /SubPlan|Hash|Execution Time|Planning Time|offer_area_band|field_assertions|silver_labels/.test(d)).slice(0, 14).join("\n    ")}`)
  }

  // EXPLAIN đúng câu trang đầu mà getPublicOffers gửi (bắt từ pool.query), newest và price-desc.
  const { pool } = await import("../../src/lib/db")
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
    }
  }
  ;(pool as unknown as { query: unknown }).query = goc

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
      for (const [nhan, m] of [["cu", cu] as const, ...[...mods.entries()]]) {
        t0 = performance.now()
        const r = await m.getPublicOffers(TT, f)
        ms[nhan] = Math.min(ms[nhan] ?? Infinity, performance.now() - t0)
        kq[nhan] = khoa(r)
      }
    }
    for (const [nhan] of BIEN) if (kq[nhan] !== kq["hien-tai"]) lech.push(`${sort} ${nhan}`)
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
