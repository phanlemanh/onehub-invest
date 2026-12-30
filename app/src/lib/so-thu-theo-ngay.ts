/**
 * BT34 biểu đồ số thu theo ngày (_acceptance/bieu-do-chuan-dau-ra-theo-ngay): đọc hai loại dòng của `dq_check_results` rồi gộp thành chuỗi ngày cho
 * trang Thu thập và trang Chất lượng. `scorecard:chuan-dau-ra` do C2 ghi mỗi ngày (khuôn: scripts/chuan-dau-ra/dong-ngay.mjs),
 * `scorecard:so-thu-cu` do scripts/so-thu-cu.mjs dựng một lần cho ngày trước C2. Bảng đã trong danh sách gửi cloud nên hai nơi đọc cùng một câu.
 * Mọi phép gộp và câu chữ của một ngày dựng ở đây; React chỉ vẽ.
 */
import { calibrationOnlyCodes } from "./source-rights"

export const KIEM_CHUAN = "scorecard:chuan-dau-ra"
export const KIEM_SO_CU = "scorecard:so-thu-cu"
/** Số ngày dài nhất của hình. */
export const SO_NGAY = 60

/** Ngày đo mới nhất của MỌI nguồn, trả kèm từng dòng: nguồn bị câu SQL loại vẫn cho biết bước đo còn chạy, nên S02 tạm dừng không bị đọc thành bước đo đứng. */
const NGAY_MOI_SQL = `(SELECT to_char(max(checked_at) AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') FROM dq_check_results WHERE check_name = '${KIEM_CHUAN}')`
/** Luật 5: số của nguồn chỉ hiệu chuẩn (sổ quyền BT11, nay là S02) chỉ ở trang Chất lượng, nên trang Thu thập loại nó ngay trong câu SQL. $1: các mã ấy. */
const cauSql = (loc: string) => `SELECT entity, check_name, detail, to_char(checked_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay_ghi, ${NGAY_MOI_SQL} AS ngay_moi
  FROM dq_check_results
  WHERE ${loc} AND (check_name = '${KIEM_SO_CU}' OR (check_name = '${KIEM_CHUAN}'
    AND checked_at > (SELECT max(checked_at) FROM dq_check_results WHERE check_name = '${KIEM_CHUAN}') - interval '${SO_NGAY + 2} days'))
  ORDER BY checked_at, id`
export const SO_THU_SQL = cauSql("entity <> ALL($1::text[])")
export const SO_THU_S02_SQL = cauSql("entity = ANY($1::text[])")

export type DongSoThu = { entity: string; check_name: string; detail: string | null; ngay_ghi: string; ngay_moi: string | null }
type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }

export type OChuan = "shape" | "freshness" | "completeness" | "pacing"
export type KetLuan = "dat" | "lech" | "khong-do-duoc" | "chua-khai"
/** Bốn chuẩn, theo thứ tự vẽ. */
export const TEN_O: Record<OChuan, string> = { shape: "Đúng khuôn", freshness: "Tươi", completeness: "Đủ", pacing: "Nhịp, trần" }
export const TEN_KET_LUAN: Record<KetLuan, string> = { dat: "đạt", lech: "lệch", "khong-do-duoc": "không đo được", "chua-khai": "chưa khai chuẩn" }
export const CAC_O = Object.keys(TEN_O) as OChuan[]

export type TrangThaiThu = "co-muc" | "khong-muc" | "khong-ban" | "khong-doc" | "chua-do" | "chua-tron"
/** Mức của một thước ở dòng đo mới nhất. Chỉ `duyet` mới được kẻ. */
export type Muc = { loai: "duyet" | "cho-duyet"; so: number } | { loai: "chua-khai" | "khong-co" }
export type NgayThu = {
  day: string
  thu: { trangThai: TrangThaiThu; items: number | null; chan: "0" | "?" | null; chu: string }
  du: { value: number | null; limit: number | null; verdict: KetLuan } | null
  chuan: Record<OChuan, { verdict: KetLuan; chu: string }> | null
}
export type NguonThu = {
  code: string
  nhip: "ngay" | "tuan" | null
  donVi: string
  tran: Muc
  du: { ten: string; donVi: "" | "%"; muc: Muc } | null
  /** Các thước «đủ» còn lại của ngày đo mới nhất, thành chữ. */
  phu: string[]
  /** Chuẩn không đạt ở ngày đo mới nhất, gom theo kết luận; `null` = không đọc được dòng đo. */
  nhan: { verdict: Exclude<KetLuan, "dat">; ten: string[] }[] | null
  ngay: NgayThu[]
}
/** `chuaDoTu`: ngày đầu tiên thiếu số đo khi bước đo đã đứng, tính cả hôm qua trở về trước. */
export type SoThu = { ngayDo: string | null; chuaDoTu: string | null; nguon: NguonThu[] }
export type SoThuKetQua = { ok: true; data: SoThu } | { ok: false }

// ---------- chữ ----------

const DON_VI: Record<string, string> = { S01: "căn", S03: "bài", S06: "tin", S08: "căn" }
const TEN_THUOC: Record<string, string> = {
  bad_snapshots: "bản lệch khuôn",
  newest_age_hours: "lần thu mới nhất",
  oldest_age_hours: "phần cũ nhất",
  listings_seen_35d: "căn thấy trong 35 ngày",
  markets_updated_8d: "thị trường cập nhật trong 8 ngày",
  new_offers_per_day_7d: "tin mới một ngày, trung bình bảy ngày",
  regions_36h: "vùng có tin trong 36 giờ",
  sale_ads_36h: "tin bán trong 36 giờ",
  units_per_run: "căn ở lượt mới nhất, so với cao nhất bốn lượt trước",
  units_vs_published: "căn so với số nguồn công bố",
  projects_per_run: "dự án có hàng, so với cao nhất bốn lượt trước",
  "completeness.limit": "số đo của chuẩn «đủ»",
}
const TEN_KENH: Record<string, string> = { scan: "quét đủ", tail: "đuôi", seller: "số người bán", watchdog: "bộ canh" }
const TEN_TRAN: Record<string, string> = {
  max_days_per_week: "ngày thu trong bảy ngày",
  max_runs_per_day: "lượt một ngày",
  max_items_per_day: "mục một ngày",
  max_snapshots_per_day: "bản một ngày",
  max_emergency_stops_7d: "lần dừng khẩn trong bảy ngày",
  silent_minutes: "phút im",
  limit: "mức",
}
/** Tên tiếng Việt của một thước; thước lạ in nguyên tên. */
export function tenThuoc(measure: string): string {
  if (Object.hasOwn(TEN_THUOC, measure)) return TEN_THUOC[measure]
  const [kenh, tran, du] = measure.split(".")
  return tran && !du && Object.hasOwn(TEN_KENH, kenh) && Object.hasOwn(TEN_TRAN, tran) ? `${TEN_KENH[kenh]}: ${TEN_TRAN[tran]}` : measure
}
const VI = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 })
export const soVi = (n: number): string => VI.format(n)
/** 2026-12-26 → 26/12 */
export const ngayNgan = (d: string): string => `${d.slice(8, 10)}/${d.slice(5, 7)}`
const DON_VI_DO: Record<string, string> = { percent: "%", hours: " giờ", minutes: " phút" }

// ---------- đọc một dòng ----------

type Do = { measure: string; key: string | null; value: number | null; limit: number | null; min: boolean; unit: string; verdict: KetLuan }
type O = { verdict: KetLuan; measures: Do[] }
type SoNgay = { runs: number; items: number | null; snapshots: number; unreadable: number }
type DongDo = { day: string; cells: Record<OChuan, O> | null; volume: (SoNgay & { day: string }) | null }

const laNgay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v)
const so = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null)
const doiTuong = (v: unknown): Record<string, unknown> | null => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null)
const ketLuan = (v: unknown): KetLuan => (typeof v === "string" && Object.hasOwn(TEN_KET_LUAN, v) ? (v as KetLuan) : "khong-do-duoc")
const cong = (d: string, n: number): string => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const ngayVn = (ms: number): string => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)

function docJson(chu: string | null): Record<string, unknown> | null {
  try {
    return chu ? doiTuong(JSON.parse(chu)) : null
  } catch {
    return null
  }
}
function docSoNgay(v: Record<string, unknown> | null): SoNgay | null {
  return v ? { runs: so(v.runs) ?? 0, items: so(v.items), snapshots: so(v.snapshots) ?? 0, unreadable: so(v.unreadable) ?? 0 } : null
}
function docO(v: unknown): O {
  const o = doiTuong(v)
  const measures = (Array.isArray(o?.measures) ? o.measures : []).flatMap((x): Do[] => {
    const m = doiTuong(x)
    if (!m || typeof m.measure !== "string") return []
    return [{ measure: m.measure, key: typeof m.key === "string" ? m.key : null, value: so(m.value), limit: so(m.limit), min: m.bound === "min", unit: typeof m.unit === "string" ? m.unit : "count", verdict: ketLuan(m.verdict) }]
  })
  return { verdict: ketLuan(o?.verdict), measures }
}
/** Dòng hỏng JSON hay thiếu ngày: giữ ngày ghi để nguồn không mất hình, còn số thì trống. */
function docDongDo(r: DongSoThu): DongDo {
  const d = docJson(r.detail)
  if (!d || !laNgay(d.day)) return { day: r.ngay_ghi, cells: null, volume: null }
  const cells = doiTuong(d.cells)
  const vol = doiTuong(d.volume)
  const quet = Array.isArray(vol?.channels) ? vol.channels.map(doiTuong).find((c) => c?.channel === "scan") : null
  const soNgay = docSoNgay(quet ?? null)
  return {
    day: d.day,
    cells: cells ? (Object.fromEntries(CAC_O.map((o) => [o, docO(cells[o])])) as Record<OChuan, O>) : null,
    volume: vol && laNgay(vol.day) && soNgay ? { day: vol.day, ...soNgay } : null,
  }
}

// ---------- một nguồn ----------

const maThuoc = (m: Do): string => (m.measure === "completeness.limit" ? (m.key ?? m.measure) : m.measure)
const mucCua = (m: Do | undefined): Muc =>
  !m ? { loai: "khong-co" } : m.limit === null ? { loai: "chua-khai" } : { loai: m.verdict === "chua-khai" ? "cho-duyet" : "duyet", so: m.limit }

/** Mức có số mà chưa ai duyệt: chữ theo sau con số ở mọi chỗ in mức. */
export const choDuyet = (m: { limit: number | null; verdict: KetLuan }): string => (m.limit !== null && m.verdict === "chua-khai" ? " đang chờ duyệt" : "")

function chuDo(m: Do): string {
  const dv = DON_VI_DO[m.unit] ?? ""
  const gt = m.value === null ? "không có số" : `${soVi(m.value)}${dv}`
  return `${tenThuoc(maThuoc(m))} ${gt}, ${m.limit === null ? "chưa có mức" : `mức ${m.min ? "từ" : "tới"} ${soVi(m.limit)}${dv}${choDuyet(m)}`}`
}
/** Gần mức hay vượt mức bao nhiêu: số lớn hơn là đáng nói hơn. */
const satMuc = (m: Do): number => {
  if (m.value === null || m.limit === null) return -1
  const [tu, mau] = m.min ? [m.limit, m.value] : [m.value, m.limit]
  return mau === 0 ? (tu === 0 ? 0 : Infinity) : tu / mau
}
/** Một câu cho một ô: số đo sát mức nhất cùng kết luận với ô, và còn bao nhiêu số đo khác. */
function chuO(o: O): string {
  const cung = o.measures.filter((m) => m.verdict === o.verdict)
  const [dau, ...con] = [...(cung.length ? cung : o.measures)].sort((a, b) => satMuc(b) - satMuc(a))
  return dau ? `${chuDo(dau)}${con.length ? `, và ${con.length} số đo khác` : ""}` : "không có số đo"
}

/** Tám trạng thái của một ngày ở hình cột. Không có bản nào thì chỉ nguồn hằng ngày mới ghi «0». */
function xetThu(v: SoNgay | undefined, chuaTron: boolean, nhip: NguonThu["nhip"], donVi: string): NgayThu["thu"] {
  if (!v) return { trangThai: chuaTron ? "chua-tron" : "chua-do", items: null, chan: null, chu: chuaTron ? "ngày chưa trọn" : "chưa đo" }
  if (!v.snapshots) return nhip === "ngay" ? { trangThai: "khong-ban", items: 0, chan: "0", chu: "0, không có lượt nào" } : { trangThai: "khong-ban", items: null, chan: null, chu: "không có lượt nào" }
  if (v.items === null) return { trangThai: "khong-doc", items: null, chan: "?", chu: `không đọc được số mục của ${soVi(v.snapshots)} bản` }
  return {
    trangThai: v.items ? "co-muc" : "khong-muc",
    items: v.items,
    chan: v.unreadable ? "?" : v.items ? null : "0",
    chu: `${soVi(v.items)} ${donVi}, ${soVi(v.runs)} lượt${v.unreadable ? `, ${soVi(v.unreadable)} bản không đọc được` : ""}`,
  }
}

const HANG_NGAY_GIO = 72
function gomNguon(code: string, dong: DongDo[], cu: Map<string, SoNgay>, ngayDo: string, homNay: string): NguonThu {
  const theoNgay = new Map(dong.map((d) => [d.day, d])) // dòng ghi sau đứng sau nên thắng
  const moi = [...dong].reverse().find((d) => d.cells)?.cells ?? null
  const han = (moi?.freshness.measures ?? []).filter((m) => m.measure === "newest_age_hours" && m.limit !== null).map((m) => m.limit as number)
  const nhip = !han.length ? null : Math.min(...han) <= HANG_NGAY_GIO ? "ngay" : "tuan"
  const donVi = DON_VI[code] ?? "mục"
  const thuocDu = moi?.completeness.measures ?? []
  const chinh = thuocDu.find((m) => maThuoc(m) !== "regions_36h") ?? thuocDu[0]
  const tran = moi?.pacing.measures.find((m) => m.measure === "scan.max_items_per_day") ?? moi?.pacing.measures.find((m) => m.measure === "scan.limit")
  // Số của C2 thắng số dựng lại; một ngày của C2 nằm ở dòng đo hôm sau.
  const thu = new Map([...cu, ...dong.flatMap((d) => (d.volume ? [[d.volume.day, d.volume] as const] : []))])
  const cuoi = theoNgay.get(ngayDo)?.cells
  const xau = (["lech", "khong-do-duoc", "chua-khai"] as const).map((verdict) => ({ verdict, ten: CAC_O.filter((o) => cuoi?.[o].verdict === verdict).map((o) => TEN_O[o].toLowerCase()) }))
  return {
    code,
    nhip,
    donVi,
    tran: mucCua(tran),
    du: chinh && maThuoc(chinh) !== "completeness.limit" ? { ten: tenThuoc(maThuoc(chinh)), donVi: chinh.unit === "percent" ? "%" : "", muc: mucCua(chinh) } : null,
    phu: thuocDu.filter((m) => m !== chinh).map(chuDo),
    nhan: cuoi ? xau.filter((x) => x.ten.length) : null,
    ngay: Array.from({ length: SO_NGAY }, (_, i) => {
      const day = cong(ngayDo, i - SO_NGAY + 1)
      const cells = theoNgay.get(day)?.cells
      // Ngày chưa khai mức, thước phần trăm chỉ có số đếm thô: khác đơn vị thì để trống, không vẽ chung một đường.
      const m = chinh && cells?.completeness.measures.find((x) => maThuoc(x) === maThuoc(chinh) && x.unit === chinh.unit)
      return {
        day,
        thu: xetThu(thu.get(day), day === homNay, nhip, donVi),
        du: m ? { value: m.value, limit: m.limit, verdict: m.verdict } : null,
        chuan: cells ? (Object.fromEntries(CAC_O.map((o) => [o, { verdict: cells[o].verdict, chu: chuO(cells[o]) }])) as NonNullable<NgayThu["chuan"]>) : null,
      }
    }),
  }
}

/** Dòng DB → chuỗi ngày. Nguồn hiện ra là nguồn có dòng ở ngày đo mới nhất của cả bảng: C2 chỉ ghi nguồn đang thu, nên nguồn tạm dừng tự rời hình. */
export function gomSoThu(rows: DongSoThu[], nowMs: number): SoThu {
  const homNay = ngayVn(nowMs)
  const dong = Map.groupBy(rows.filter((r) => r.check_name === KIEM_CHUAN).map((r) => ({ code: r.entity, ...docDongDo(r) })), (d) => d.code)
  const cu = new Map(rows.filter((r) => r.check_name === KIEM_SO_CU).map((r) => {
    const ds = docJson(r.detail)?.days
    const ngay = (Array.isArray(ds) ? ds : []).map(doiTuong).flatMap((x) => { const v = docSoNgay(x); return x && v && laNgay(x.day) ? [[x.day, v] as const] : [] })
    return [r.entity, new Map(ngay)] as const
  }))
  const ngayDo = rows[0]?.ngay_moi ?? null
  if (!ngayDo) return { ngayDo, chuaDoTu: null, nguon: [] }
  const nguon = [...dong].filter(([, ds]) => ds.some((d) => d.day === ngayDo)).sort(([a], [b]) => a.localeCompare(b))
    .map(([code, ds]) => gomNguon(code, ds, cu.get(code) ?? new Map(), ngayDo, homNay))
  return { ngayDo, chuaDoTu: ngayDo < cong(homNay, -1) ? cong(ngayDo, 1) : null, nguon }
}

export type PhamViSoThu = "khac-s02" | "s02"
export async function docSoThu(db: Queryable, nowMs: number, phamVi: PhamViSoThu): Promise<SoThu> {
  return gomSoThu((await db.query(phamVi === "s02" ? SO_THU_S02_SQL : SO_THU_SQL, [calibrationOnlyCodes()])).rows as DongSoThu[], nowMs)
}
/** Đọc hỏng thì chỉ khối này báo lỗi; câu lỗi của DB ở lại máy chủ. */
export async function docSoThuAnToan(db: Queryable, nowMs: number, phamVi: PhamViSoThu): Promise<SoThuKetQua> {
  try {
    return { ok: true, data: await docSoThu(db, nowMs, phamVi) }
  } catch (e) {
    console.error("[so-thu-theo-ngay] không đọc được dq_check_results:", e instanceof Error ? e.message : String(e))
    return { ok: false }
  }
}
