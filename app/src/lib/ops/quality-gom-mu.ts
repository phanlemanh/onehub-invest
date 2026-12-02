/**
 * Khối «Gom tin S03 — thước tuần» của /ops/quality (GT4 kiem-dinh-gop-trung). Đọc dòng `gt4-gom-mu` của dq_check_results (một
 * dòng mỗi tuần ISO cho `gop-nham`, `tach-nham` — agent/src/enrich/gom-mu-s03 tính sẵn, luật 10) và đếm thẻ `gom:<tuần>:…` của
 * review_queue. React chỉ đọc.
 */
type Queryable = { query: (sql: string) => Promise<{ rows: unknown[] }> }

export type TiLeTuan = { k: number; n: number; thap: number; cao: number }
export type DongTuan = {
  tuan: string
  gopNham: TiLeTuan | null
  tachNham: TiLeTuan | null
  soThe: number
  daDuyet: number
  cungCan: number
}
export const SO_TUAN = 8

/** Câu SQL của khối — test chạy ĐÚNG câu này trên fixture. Bản mới nhất mỗi (tuần, entity). */
export function gomMuSql(): string {
  return `WITH d AS (
      SELECT DISTINCT ON (detail::jsonb ->> 'tuan', entity) detail::jsonb ->> 'tuan' AS tuan, entity, detail::jsonb AS dt
        FROM dq_check_results WHERE check_name = 'gt4-gom-mu'
       ORDER BY detail::jsonb ->> 'tuan', entity, checked_at DESC)
    SELECT d.tuan, d.entity, d.dt,
           (SELECT count(*) FROM review_queue q WHERE q.item_type = 'data_quality' AND q.item_id LIKE 'gom:' || d.tuan || ':%')::int AS so_the,
           (SELECT count(*) FROM review_queue q WHERE q.item_type = 'data_quality' AND q.item_id LIKE 'gom:' || d.tuan || ':%'
               AND q.status IN ('approved', 'rejected'))::int AS da_duyet,
           (SELECT count(*) FROM review_queue q WHERE q.item_type = 'data_quality' AND q.item_id LIKE 'gom:' || d.tuan || ':%'
               AND q.status = 'approved')::int AS cung_can
      FROM d`
}

type Raw = { tuan: string; entity: string; dt: Record<string, unknown> | string; so_the: number; da_duyet: number; cung_can: number }

const tiLe = (dt: Record<string, unknown>): TiLeTuan | null =>
  typeof dt.k === "number" && typeof dt.n === "number"
    ? { k: dt.k, n: dt.n, thap: Number(dt.thap ?? 0), cao: Number(dt.cao ?? 0) }
    : null

/** Gộp dòng (tuần, entity) thành dòng tuần; tối đa SO_TUAN tuần, mới nhất trước. */
export function gomDongTuan(rows: Raw[]): DongTuan[] {
  const theo = new Map<string, DongTuan>()
  for (const r of rows) {
    const dt = typeof r.dt === "string" ? (JSON.parse(r.dt) as Record<string, unknown>) : r.dt
    const d = theo.get(r.tuan) ?? { tuan: r.tuan, gopNham: null, tachNham: null, soThe: r.so_the, daDuyet: r.da_duyet, cungCan: r.cung_can }
    if (r.entity === "gop-nham") d.gopNham = tiLe(dt)
    if (r.entity === "tach-nham") d.tachNham = tiLe(dt)
    theo.set(r.tuan, d)
  }
  return [...theo.values()].sort((a, b) => (a.tuan < b.tuan ? 1 : -1)).slice(0, SO_TUAN)
}

export async function loadGomMu(db: Queryable): Promise<DongTuan[]> {
  return gomDongTuan((await db.query(gomMuSql())).rows as Raw[])
}

const pct = (x: number) => Math.round(x * 100)
/** «20/80 · 25% [17–35]»; n = 0 → «0/0». */
export function chuTiLe(x: TiLeTuan | null): string {
  if (!x) return "—"
  if (!x.n) return "0/0"
  return `${x.k}/${x.n} · ${pct(x.k / x.n)}% [${pct(x.thap)}–${pct(x.cao)}]`
}
