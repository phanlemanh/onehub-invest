/**
 * BT37 biểu đồ vòng phút (_acceptance/bieu-do-vong-phut): đọc dòng `s03-vong-phut` của `dq_check_results` do scripts/vong-phut/do-ngay.mjs ghi, mỗi ngày đăng
 * một dòng, rồi gộp thành chuỗi ngày cho trang Dòng chảy dữ liệu. Bảng đã trong danh sách gửi cloud nên máy thu và máy chủ đọc cùng một câu.
 * Mọi phép phán và câu chữ của một ngày dựng ở đây; React chỉ vẽ. Thiết kế: docs/superpowers/specs/2027-01-01-bieu-do-vong-phut-design.md.
 */
export const KIEM_VONG_PHUT = "s03-vong-phut"
/** Số ngày dài nhất của hình. */
export const SO_NGAY = 60
/** Đích Mạnh chốt, phút, tính tới lúc tin đủ ảnh. */
export const DICH = { p50: 10, p90: 30 } as const
export type Muc = keyof typeof DICH

/** Dòng mới nhất của mỗi ngày: dòng cũ còn sót ở máy chủ không đổi hình. */
export const VONG_PHUT_SQL = `SELECT DISTINCT ON (entity) entity, detail FROM dq_check_results
  WHERE check_name = '${KIEM_VONG_PHUT}' ORDER BY entity DESC, checked_at DESC, id DESC LIMIT ${SO_NGAY}`
export type DongVongPhut = { entity: string; detail: string | null }
type Queryable = { query: (sql: string) => Promise<{ rows: unknown[] }> }

/** Số của một đường trong một ngày. `p50`, `p90` là null khi không tin nào lên kịp, hay khi phân vị ấy rơi vào tin chưa tới (`n` > 0). */
export type SoDuong = { n: number; p50: number | null; p90: number | null; kip10: number; kip30: number; muon: number; cho: number }
export type NgayVongPhut = {
  day: string
  /** `co`: có dòng đọc được · `chua-do`: không có dòng · `hong`: dòng không đọc được. */
  dong: "co" | "chua-do" | "hong"
  /** Dải xám của ngày: S03 không có bài nào, hay ít hơn nửa ngày thường. */
  dai: "dut" | "thieu-bai" | null
  chot: boolean
  bai: number | null
  chuaHien: number
  khongAnh: number | null
  chu: SoDuong | null
  anh: SoDuong | null
  doi: string[]
  /** Câu chữ kèm ngày, dùng chung cho nhãn khi rê và bảng cho trình đọc màn hình. */
  ghiChu: string[]
}
/** `chuaDoTu`: ngày đầu tiên thiếu số khi bước đo đã đứng. */
export type VongPhut = { ngayCuoi: string | null; chuaDoTu: string | null; coAnh: boolean; ngay: NgayVongPhut[] }
export type VongPhutKetQua = { ok: true; data: VongPhut } | { ok: false }

// ---------- chữ ----------

const VI = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 1 })
export const soVi = (n: number): string => VI.format(n)
export const phanTram = (phan: number, tong: number): string => `${Math.round((phan / tong) * 100)}%`
/** 2026-12-26 → 26/12 */
export const ngayNgan = (d: string): string => `${d.slice(8, 10)}/${d.slice(5, 7)}`
/** Dưới 90 phút ghi phút, dưới 36 giờ ghi giờ, còn lại ghi ngày. */
export const chuPhut = (v: number): string => (v < 90 ? `${soVi(v)} phút` : v < 2160 ? `${soVi(v / 60)} giờ` : `${soVi(v / 1440)} ngày`)
/** Số của một đường thành chữ. */
export const chuSo = (d: SoDuong | null, muc: Muc, chu = chuPhut): string => (!d ? "chưa đo" : d[muc] !== null ? chu(d[muc]!) : d.n ? "chưa tới" : "không có số")

/** Chữ của một ô: dòng hỏng nói là không đọc được, không nói là chưa đo. */
export const chuO = (d: NgayVongPhut, duong: "anh" | "chu", muc: Muc, chu = chuPhut): string => (d.dong === "hong" ? "không đọc được" : chuSo(d[duong], muc, chu))

const TEN_CONG_TAC: Record<string, string> = { "s03:lan-nhanh": "đường nhanh" }
const TEN_NAC: Record<string, string> = { tat: "tắt", nap: "nạp nhanh", day: "nạp nhanh và đẩy riêng" }
const nac = (v: unknown): string => (typeof v === "string" && Object.hasOwn(TEN_NAC, v) ? TEN_NAC[v] : String(v))

// ---------- phán ----------

const tong = (d: SoDuong): number => d.n + d.muon + d.cho
/** Tin lên muộn hay còn chờ của một ngày, và ngày ấy có nhiều tin muộn không (từ 10%). */
export function tinMuon(d: SoDuong): { so: number; tong: number; nhieu: boolean } {
  const so = d.muon + d.cho, t = tong(d)
  return { so, tong: t, nhieu: so > 0 && so * 10 >= t }
}
/** Đạt đích hay không, tính trên MỌI tin cổng hiện được: tin lên muộn hay còn chờ là không đạt. null: ngày chưa chốt hay không có tin. */
export function datDich(d: SoDuong | null, chot: boolean, muc: Muc): boolean | null {
  if (!d || !chot || tong(d) === 0) return null
  return muc === "p50" ? d.kip10 * 2 >= tong(d) : d.kip30 * 10 >= tong(d) * 9
}
/** Câu kết luận của một ngày, theo đường đủ ảnh khi có. Đích tính tới lúc đủ ảnh, nên đường chữ không bao giờ được gọi là đạt đích. */
export function ketLuan(d: NgayVongPhut, muc: Muc): string {
  const dat = datDich(d.anh ?? d.chu, d.chot, muc)
  if (dat === null) return d.chu && !d.chot ? "chưa kết luận" : "không có số"
  if (!dat) return `chưa đạt đích ${DICH[muc]} phút, tính trên mọi tin`
  return d.anh ? `đạt đích ${DICH[muc]} phút` : `chữ kịp ${DICH[muc]} phút, chưa tính ảnh`
}

// ---------- đọc một dòng ----------

const laNgay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v)
const doiTuong = (v: unknown): Record<string, unknown> | null => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null)
const dem = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null)
const cong = (d: string, n: number): string => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const ngayVn = (ms: number): string => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)

function docDuong(v: unknown): SoDuong | null {
  const o = doiTuong(v)
  if (!o) return null
  const [n, kip10, kip30, muon, cho] = [o.n, o.kip10, o.kip30, o.muon, o.cho].map(dem)
  if (n === null || kip10 === null || kip30 === null || muon === null || cho === null) return null
  return { n, p50: dem(o.p50), p90: dem(o.p90), kip10, kip30, muon, cho }
}
const TRONG = { dai: null, chot: false, bai: null, chuaHien: 0, khongAnh: null, chu: null, anh: null, doi: [] } as const
function docNgay(day: string, detail: string | null | undefined): NgayVongPhut {
  if (detail === undefined) return { day, dong: "chua-do", ...TRONG, doi: [], ghiChu: ["Chưa đo ngày này"] }
  let o: Record<string, unknown> | null = null
  try {
    o = detail ? doiTuong(JSON.parse(detail)) : null
  } catch {
    // dòng hỏng: chỉ ngày này trống
  }
  const chu = docDuong(o?.chu), bai = dem(o?.bai)
  if (!o || !chu || bai === null || typeof o.chot !== "boolean") return { day, dong: "hong", ...TRONG, doi: [], ghiChu: ["Không đọc được số của ngày này"] }
  const anh = docDuong(o.anh), chot = o.chot
  const dai = bai === 0 ? "dut" : o.thieu_bai === true ? "thieu-bai" : null
  const doi = (Array.isArray(o.doi) ? o.doi : []).map(doiTuong).flatMap((x) =>
    x && typeof x.ten === "string" && Object.hasOwn(TEN_CONG_TAC, x.ten) ? [`${TEN_CONG_TAC[x.ten]}: ${nac(x.tu)} → ${nac(x.toi)}`] : [])
  return {
    day, dong: "co", dai, chot, bai, chuaHien: dem(o.chua_hien) ?? 0, khongAnh: dem(doiTuong(o.anh)?.khong_anh), chu, anh, doi,
    ghiChu: [
      ...(dai === "dut" ? ["S03 đứt cả ngày, không có bài nào"] : dai ? [`Thiếu bài: S03 chỉ nhận ${soVi(bai)} bài, dưới nửa ngày thường`] : []),
      ...(chu.n === 0 && dai !== "dut" ? ["Không tin nào lên kịp"] : []),
      ...(chot ? [] : ["Tạm tính: chưa hết ngày hôm sau"]),
      ...(o.dung_lai === true ? ["Số dựng lại từ dữ liệu cũ"] : []),
      ...doi.map((x) => `Đổi công tắc ${x}`),
    ],
  }
}

/** Dòng DB → chuỗi `SO_NGAY` ngày, kết ở ngày đăng mới nhất có dòng. */
export function gomVongPhut(rows: DongVongPhut[], nowMs: number): VongPhut {
  const theoNgay = new Map(rows.filter((r) => laNgay(r.entity)).map((r) => [r.entity, r.detail] as const))
  const ngayCuoi = [...theoNgay.keys()].sort().at(-1) ?? null
  if (!ngayCuoi) return { ngayCuoi, chuaDoTu: null, coAnh: false, ngay: [] }
  const ngay = Array.from({ length: SO_NGAY }, (_, i) => cong(ngayCuoi, i - SO_NGAY + 1)).map((d) => docNgay(d, theoNgay.get(d)))
  // Sáng nay chưa đo thì dòng mới nhất là hôm kia; cũ hơn thế là bước đo đã đứng.
  return { ngayCuoi, chuaDoTu: ngayCuoi < cong(ngayVn(nowMs), -2) ? cong(ngayCuoi, 1) : null, coAnh: ngay.some((d) => d.anh), ngay }
}

/** Đọc hỏng thì chỉ khối này báo lỗi; câu lỗi của DB ở lại máy chủ. */
export async function docVongPhutAnToan(db: Queryable, nowMs: number): Promise<VongPhutKetQua> {
  try {
    return { ok: true, data: gomVongPhut((await db.query(VONG_PHUT_SQL)).rows as DongVongPhut[], nowMs) }
  } catch (e) {
    console.error("[vong-phut-theo-ngay] không đọc được dq_check_results:", e instanceof Error ? e.message : String(e))
    return { ok: false }
  }
}
