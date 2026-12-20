/**
 * NK2 thước vận hành nguồn kho (_acceptance/thuoc-van-hanh-nguon-kho): đọc dòng `kho-luot-thu` của `dq_check_results` — bước
 * `pipeline/lib/nguon-kho.mjs` ghi ở máy thu, sync-cloud chép lên cloud (bảng đã trong FILL), nên máy thu và cloud đọc CÙNG câu.
 * Chỉ nhận đúng các khoá đã biết của detail (mã nguồn và số đếm) — không chuyển tiếp khoá lạ xuống trình duyệt hay API.
 */

export const TEN_KIEM_KHO = "kho-luot-thu"

export type CanhBaoKho = { ma: string; muc: "do" | "vang"; lyDo: string }
export type TheNguonKho = {
  code: string
  status: "pass" | "warn" | "fail" | "skip"
  trangThaiNguon: string
  lyDo: string | null
  bangKhai: number
  bangThieu: string[]
  lanThu: number
  lanGan: { luc: string | null; dong: number; theoBang: Record<string, number> } | null
  lanTruoc: { luc: string | null; dong: number } | null
  bienDong: { dong: number; tiLe: number | null } | null
  tongDong: number
  canhBao: CanhBaoKho[]
}
/** `doLuc` = giờ ghi mới nhất trong các dòng (giờ đo); `the` rỗng = chưa có dòng nào. */
export type NguonKho = { doLuc: string | null; the: TheNguonKho[] }
/** Kết quả cho trang: đọc được, hoặc lỗi (vùng hiện Alert + Thử lại). */
export type NguonKhoKetQua = { ok: true; data: NguonKho } | { ok: false; loi: string }

/** Bản mới nhất mỗi nguồn trong 8 ngày. */
export const NGUON_KHO_SQL = `SELECT DISTINCT ON (entity) entity, status, detail, checked_at::text AS checked_at
  FROM dq_check_results
  WHERE check_name = '${TEN_KIEM_KHO}' AND checked_at > now() - interval '8 days'
  ORDER BY entity, checked_at DESC`

type Dong = { entity: string; status: string; detail: string | null; checked_at: string }
type Queryable = { query: (sql: string) => Promise<{ rows: unknown[] }> }

const so = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0)
const chuoi = (v: unknown): string | null => (typeof v === "string" ? v : null)
const TRANG_THAI = new Set(["pass", "warn", "fail", "skip"])
const THU_TU: Record<TheNguonKho["status"], number> = { fail: 0, warn: 1, pass: 2, skip: 3 }

function theoBang(v: unknown): Record<string, number> {
  if (!v || typeof v !== "object") return {}
  return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, n]) => [k, so(n)]))
}

/** Một dòng dq → một thẻ; detail hỏng thì thẻ vẫn có (mã + trạng thái), số về 0. */
export function docThe(r: Dong): TheNguonKho {
  let d: Record<string, unknown> = {}
  try {
    d = r.detail ? (JSON.parse(r.detail) as Record<string, unknown>) : {}
  } catch {
    d = {}
  }
  const gan = d.lan_gan as Record<string, unknown> | null | undefined
  const truoc = d.lan_truoc as Record<string, unknown> | null | undefined
  const bd = d.bien_dong as Record<string, unknown> | null | undefined
  const cb = Array.isArray(d.canh_bao) ? (d.canh_bao as Record<string, unknown>[]) : []
  return {
    code: r.entity,
    status: (TRANG_THAI.has(r.status) ? r.status : "fail") as TheNguonKho["status"],
    trangThaiNguon: chuoi(d.trang_thai_nguon) ?? "—",
    lyDo: chuoi(d.ly_do),
    bangKhai: so(d.bang_khai),
    bangThieu: Array.isArray(d.bang_thieu) ? d.bang_thieu.filter((x): x is string => typeof x === "string") : [],
    lanThu: so(d.lan_thu),
    lanGan: gan ? { luc: chuoi(gan.luc), dong: so(gan.dong), theoBang: theoBang(gan.theo_bang) } : null,
    lanTruoc: truoc ? { luc: chuoi(truoc.luc), dong: so(truoc.dong) } : null,
    bienDong: bd ? { dong: so(bd.dong), tiLe: typeof bd.ti_le === "number" ? bd.ti_le : null } : null,
    tongDong: so(d.tong_dong),
    canhBao: cb.map((c) => ({ ma: chuoi(c.ma) ?? "?", muc: c.muc === "vang" ? "vang" : "do", lyDo: chuoi(c.ly_do) ?? "" })),
  }
}

/** Đỏ → vàng → đạt → mờ, rồi theo mã. */
export const xepTheKho = (ds: TheNguonKho[]): TheNguonKho[] =>
  [...ds].sort((a, b) => THU_TU[a.status] - THU_TU[b.status] || a.code.localeCompare(b.code))

export function gomNguonKho(rows: Dong[]): NguonKho {
  const doLuc = rows.reduce<string | null>((m, r) => (m === null || new Date(r.checked_at) > new Date(m) ? r.checked_at : m), null)
  return { doLuc: doLuc ? new Date(doLuc).toISOString() : null, the: xepTheKho(rows.map(docThe)) }
}

/** Nguồn DUY NHẤT của khối «Nguồn kho» và khoá `nguonKho` của API — trang truyền `pool`, test truyền client. */
export async function docNguonKho(db: Queryable): Promise<NguonKho> {
  return gomNguonKho((await db.query(NGUON_KHO_SQL)).rows as Dong[])
}

/** Bọc lỗi cho trang: không đọc được thì vùng hiện lỗi tại chỗ, phần còn lại của trang vẫn đứng. */
export async function docNguonKhoAnToan(db: Queryable): Promise<NguonKhoKetQua> {
  try {
    return { ok: true, data: await docNguonKho(db) }
  } catch (e) {
    return { ok: false, loi: e instanceof Error ? e.message : String(e) }
  }
}
