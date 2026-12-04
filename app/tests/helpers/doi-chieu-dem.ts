// doi-chieu-dem.ts — tin-rao-doi-chieu-mot-anh-chup (HT52): cặp đếm của ca E4b (tin-rao-doi-chieu.test.tsx) đọc CÙNG một ảnh
// chụp, và rào DB thử của các ca ghi. Tách khỏi tệp test để trần đã ký của tệp E4b (SCB-AC-2, hồ sơ app-test-chap-chon-e4b-sap)
// giữ nguyên: trần của ảnh chụp và của ca TRMA sống ở đây và ở tin-rao-doi-chieu-mot-anh.test.tsx.
import assert from "node:assert/strict"
import pg from "pg"

import { OFFER_RECENT_DAYS, OFFER_RENT_MAX_VND, OFFER_RENT_MIN_VND, OFFER_SALE_MIN_VND, parseOfferFilters } from "../../src/lib/offers-filters"
import { getPublicOffers } from "../../src/lib/offers-public"
import { pool } from "../../src/lib/db"

/** Điều kiện «tin đang hiện» của đường đọc công khai, viết độc lập với offers-public (tham số $1 = kind). */
export const HIEN = `o.kind = $1 AND o.property_type IS NOT NULL AND o.property_type <> 'unknown' AND o.price_vnd > 0 AND o.area_m2 > 0
  AND o.area_id IS NOT NULL AND o.source NOT IN ('S02', 'S08') AND o.last_seen >= now() - interval '${OFFER_RECENT_DAYS} days'
  AND (o.kind <> 'sale' OR o.price_vnd >= ${OFFER_SALE_MIN_VND})
  AND (o.kind <> 'rent_lt' OR (o.price_vnd >= ${OFFER_RENT_MIN_VND} AND o.price_vnd < ${OFFER_RENT_MAX_VND}))`
export const filters = (qs: string) => parseOfferFilters(new URLSearchParams(qs))

/** Rào DB thử của các ca ghi — MỘT hàm cho DB_THU của tệp E4b và TRMA_SKIP: chỉ tên dạng oneinvest_<…> được ghi tin thử. */
export const lyDoDbThu = (url: string): false | string => (/\/oneinvest_[a-z0-9_]+$/.test(url) ? false : "cần DATABASE_URL trỏ DB thử")

// ---- tin-rao-doi-chieu-mot-anh-chup (HT52): hai phép đếm của E4b đọc CÙNG một ảnh chụp ----
// Đếm độc lập chạy trên client c, getPublicOffers chạy trên pool của app — hai kết nối, hai thời điểm. DB máy thu đang sống:
// một lượt nạp ghi sale_offers chen giữa hai câu là lệch một dòng mà mã không sai (S4 HT48 vòng 2: 56861 so với 56862). Hàm
// dưới mở MỘT giao dịch REPEATABLE READ READ ONLY trên c và trỏ pool.query vào c trong lúc so: mọi câu (của thước và của
// getPublicOffers) đọc cùng ảnh chụp. Một kết nối nên không có chờ chéo giữa c và pool (lý do cũ của «không mở giao dịch»);
// giao dịch chỉ ôm một cặp đếm nên khoá đọc nhả sau vài giây, không giữ khoá dài trên DB chung.
export type DemDoc = { total: number; co_so: number }
export const CAU_DEM = `SELECT count(*)::int AS total, count(o.seller_phone)::int AS co_so FROM sale_offers o JOIN areas a ON a.id = o.area_id
  WHERE ${HIEN} AND (a.id = $2 OR a.parent_id = $2)`
export type PoolQuery = { query: unknown }

// Trần của ảnh chụp: chờ khoá 30 giây, mỗi câu 60 giây, cả cặp đếm dưới TRAN_ANH_MS — ảnh chụp không được ôm khoá đọc lâu
// trên DB chung (lớp sự cố SLT-DC: giao dịch dài trên :5433 làm lượt nạp bỏ bước).
export const TRAN_ANH_MS = 60_000
export type MucCoLap = "REPEATABLE READ" | "READ COMMITTED"

/** Chạy `fn` trong một giao dịch READ ONLY mức `muc` (mặc định REPEATABLE READ) trên `c`, pool của app trỏ vào `c`; trả pool
 *  và kết thúc giao dịch kể cả khi `fn` ném. `muc` READ COMMITTED chỉ dành cho ca chiều đỏ. */
export async function cungAnhChup<T>(c: pg.Client, fn: () => Promise<T>, muc: MucCoLap = "REPEATABLE READ"): Promise<T> {
  const goc = (pool as unknown as PoolQuery).query
  await c.query(`BEGIN ISOLATION LEVEL ${muc} READ ONLY`)
  await c.query("SET LOCAL lock_timeout = '30s'")
  await c.query("SET LOCAL statement_timeout = '60s'")
  ;(pool as unknown as PoolQuery).query = c.query.bind(c)
  try {
    return await fn()
  } finally {
    ;(pool as unknown as PoolQuery).query = goc
    await c.query("ROLLBACK")
  }
}

/** So total và withPhone của đường đọc công khai với đếm độc lập, cả hai trên cùng ảnh chụp. `cauDem` thay câu đếm (ca chiều
 *  đỏ), `giua` chạy giữa hai phép đếm (ca ghi chen). Phép so là bằng tuyệt đối. */
export async function doiChieuDem(c: pg.Client, tt: string, kind: string, o: { cauDem?: string; giua?: () => Promise<void>; muc?: MucCoLap } = {}) {
  const t0 = performance.now()
  const kq = await cungAnhChup(c, async () => {
    const { rows: [doc] } = await c.query<DemDoc>(o.cauDem ?? CAU_DEM, [kind, tt])
    if (o.giua) await o.giua()
    const dau = await getPublicOffers(tt, filters(`kind=${kind}`))
    assert.equal(dau.total, doc.total, `${tt} ${kind}: total lệch đếm độc lập`)
    assert.equal(dau.withPhone, doc.co_so, `${tt} ${kind}: withPhone lệch đếm độc lập`)
    return { doc, dau: { total: dau.total, withPhone: dau.withPhone } }
  }, o.muc)
  const ms = performance.now() - t0
  assert.ok(ms < TRAN_ANH_MS, `ANH CHUP QUA LAU ${tt} ${kind}: ${ms.toFixed(0)} ms`)
  return { ...kq, ms }
}
