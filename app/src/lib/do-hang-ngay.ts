/**
 * Khối «Đo hằng ngày» của /ops/quality (DO1 `do-hieu-qua-hang-ngay`). Đọc các dòng `do1-*` mới nhất của dq_check_results —
 * pipeline/do-hang-ngay.mjs và so-sanh-cach-doc.mjs tính sẵn (luật 10), bảng đã lên cloud nên đọc được ở cả máy thu lẫn cloud.
 * React chỉ đọc; số có neo — chỉ so tuần với tuần và so cách đọc với nhau.
 */
import { SQL_SO_HINH, docSourceNameEntriesVoi, maskSourceNames } from "./mask-source-names"

type Queryable = { query: (sql: string) => Promise<{ rows: unknown[] }> }

export type Wilson = { thap: number; cao: number } | null
export type TuanSo = { tuan: string | null; n: number; giu?: number; bo?: number; thieu_nhap?: number; ty_le: number | null; wilson: Wilson }
export type DongGiu = { cach_doc: string; o: string; nhom: "A" | "B" | "C"; tuan_nay: TuanSo; tuan_truoc: TuanSo; chenh: number | null; co_y_nghia: boolean; nguong_phat_hien: number | null }
export type DongBoSot = { cach_doc: string; tuan_nay: TuanSo; tuan_truoc: TuanSo; chenh: number | null; co_y_nghia: boolean }
export type Lat = { o: Record<string, number>; tong: number }
export type DongTinHieu = { cach_doc: string; status: "pass" | "skip"; n_goi?: number; json_hong?: number; trich_lac?: number | null; phu?: Record<string, { co: number; giao: number; sai_khuon: number }> }
export type SoCap = { n_cap: number; giu_cu: number; giu_moi: number; chenh_cap: number | null; khoang: Wilson; co_y_nghia: boolean }

export type Do1 = {
  giuNhap: { status: string; checkedAt: string; dong: DongGiu[]; ty_le_soat?: { tuan_nay: { rut: number; soat: number; ty_le: number | null } }; canh_bao_soat?: boolean; phien_ban_thuoc?: string; lat?: Record<string, Lat> } | null
  boSot: { status: string; cach_doc: DongBoSot[]; lat?: Record<string, Lat> } | null
  tinHieu: { status: string; ngay?: string; cach_doc: DongTinHieu[]; lat?: Record<string, Lat> } | null
  /** `thang`: thang bậc hiện hành và ngày áp (087, thang-bac-moi-b0-b5); dòng đời trước không có. */
  chuyenBac: { status: string; ly_do?: string; don_vi?: number; thang?: { ma: string; tu_ngay: string }; so_dong?: number; doi_khoa?: number; theo_nguon?: Record<string, Record<string, number>>; theo_huong_ly_do?: Record<string, number>; lat?: Record<string, Lat> } | null
  soSanh: { entity: string; status: string; ly_do?: string; cu?: string; o?: Record<string, SoCap> }[]
}

export function do1Sql(): string {
  return `SELECT DISTINCT ON (check_name, entity) check_name, entity, status, detail, checked_at::text
    FROM dq_check_results
    WHERE check_name LIKE 'do1-%' AND checked_at > now() - interval '14 days'
    ORDER BY check_name, entity, checked_at DESC`
}

type Raw = { check_name: string; entity: string; status: string; detail: string | null; checked_at: string }
const docJson = (s: string | null) => {
  try { return s ? (JSON.parse(s) as Record<string, unknown>) : {} } catch { return {} }
}

/** Gom các dòng do1-* thành một đối tượng cho khối; không có dòng nào → null (trạng thái trống). */
export function gomDo1(rows: Raw[]): Do1 | null {
  if (!rows.length) return null
  const lay = (ten: string) => rows.find((r) => r.check_name === ten)
  const mot = <T,>(ten: string): T | null => {
    const r = lay(ten)
    return r ? ({ status: r.status, checkedAt: r.checked_at, ...docJson(r.detail) } as T) : null
  }
  return {
    giuNhap: mot("do1-giu-nhap"),
    boSot: mot("do1-bo-sot"),
    tinHieu: mot("do1-tin-hieu"),
    chuyenBac: mot("do1-chuyen-bac"),
    soSanh: rows.filter((r) => r.check_name === "do1-so-sanh").map((r) => ({ entity: r.entity, status: r.status, ...docJson(r.detail) })),
  }
}

export async function loadDo1(db: Queryable): Promise<Do1 | null> {
  return gomDo1(await cheDetail(db, (await db.query(do1Sql())).rows as Raw[]))
}

/**
 * Che tên nguồn trong `detail` trước khi khối dựng (HT26 sync-cloud-che-ten-nguon-moi-cot AC-4) — cùng hàm che của bảng chung
 * /ops/quality (dq-checks.ts: maskSourceNames với từ điển của sổ nguồn). Đóng chặt như bảng chung: có sổ mà không đọc được tên nào →
 * ẩn chi tiết. Cloud không có sổ nguồn (bảng vắng): giữ nguyên — dòng ở cloud đã đi qua bước che và bộ chặn của sync-cloud.
 */
export async function cheDetail(db: Queryable, rows: Raw[]): Promise<Raw[]> {
  const names = await docSourceNameEntriesVoi(db)
  if (!names.length) {
    const h = (await db.query(SQL_SO_HINH)).rows[0] as { bang?: boolean } | undefined
    return h?.bang ? rows.map((r) => ({ ...r, detail: null })) : rows
  }
  return rows.map((r) => ({ ...r, detail: r.detail === null ? null : maskSourceNames(r.detail, names) }))
}

/** Bốn lát của khối; khoá trùng tham số URL `?lat-do=`. */
export const LAT_DO = [
  { value: "tong", label: "Tổng" },
  { value: "thi_truong", label: "Thị trường" },
  { value: "phuong", label: "Phường/xã" },
  { value: "du_an", label: "Dự án" },
  { value: "toa", label: "Toà" },
] as const
export type LatDo = (typeof LAT_DO)[number]["value"]
export const latDo = (v: string | undefined | null): LatDo => (LAT_DO.some((l) => l.value === v) ? (v as LatDo) : "tong")

/** Nhãn một ô của lát: hai ô chưa gắn, «khác», dự án theo chữ bài, mã khu vực theo tên. */
export function nhanO(k: string, areaNames: Record<string, string> = {}): string {
  if (k === "khong-tin-hieu") return "Không nêu chỗ"
  if (k === "chua-co-danh-ba") return "Chưa có trong danh bạ"
  if (k === "khac") return "Khác"
  if (k.startsWith("theo-chu-bai:")) return `${k.slice(13)} (theo chữ bài)`
  return areaNames[k] ?? k
}

/** Ô có ít hơn 5 mẫu thì không hiện phần trăm. */
export const IT_MAU = 5

/** Tên ngắn của một cách đọc: bộ đọc luật, đọc gộp, đọc chữ kèm model rút gọn và phiên bản prompt. */
export function tenCachDoc(k: string): string {
  if (k === "bo-doc-luat") return "Bộ đọc luật"
  const [loai, ...rest] = k.split(":")
  const pv = rest.at(-1) ?? ""
  const model = rest.slice(0, -1).join(":").replace(/^gateway:/, "").split("/").at(-1) ?? ""
  return `${loai === "doc-gop" ? "Đọc gộp" : "Đọc chữ"} · ${model} · ${pv}`
}

// ---- Mức gắn (DA14 chi-so-muc-gan) ----
// Dòng `do1-muc-gan` do pipeline/do-hang-ngay.mjs (lib/muc-gan.mjs) tính sẵn: ô nhỏ nhất nguồn × vùng × loại nhà, dòng gộp, cảnh
// báo. App chỉ chọn dòng theo nguồn và loại, không cộng số.

/** Tám ô theo thứ tự sâu → nông; sáu ô đầu là sáu mức gắn (CONTEXT.md «Mức gắn»). */
export const MUC_GAN = ["can", "truc", "toa", "phan_khu", "du_an", "phuong", "chi_tinh", "khong_kv"] as const
export type MaMucGan = (typeof MUC_GAN)[number]
export const NHAN_MUC_GAN: Record<MaMucGan, string> = {
  can: "Căn", truc: "Trục", toa: "Toà", phan_khu: "Phân khu", du_an: "Dự án", phuong: "Phường",
  chi_tinh: "Chỉ tới tỉnh", khong_kv: "Chưa có khu vực",
}
export const NGUON_MUC_GAN = ["S03", "S05", "S06"] as const
export const TAT = "*"

export type OMucGan = { nguon: string; vung: string; loai: string; tong: number; n: number[] }
export type CanhBaoMucGan = { nguon: string; vung: string; loai: string; muc: MaMucGan; hom_nay: number; tb7: number; giam: number; so_ngay: number }
export type MucGan = {
  status: string
  checkedAt: string
  ngay: string
  o: OMucGan[]
  gop: OMucGan[]
  canh_bao: CanhBaoMucGan[]
  /** Dòng có nhưng chi tiết bị ẩn hay hỏng: không có số để hiện, khác với «không có tin». */
  khong_doc_duoc?: boolean
  bo_qua?: Record<string, number>
  so_ngay_ls?: number
  nguong?: { diem: number; tin_toi_thieu: number; ngay_toi_thieu: number; cua_so: number }
}

export function mucGanSql(): string {
  return `SELECT check_name, entity, status, detail, checked_at::text FROM dq_check_results
    WHERE check_name = 'do1-muc-gan' ORDER BY checked_at DESC, id DESC LIMIT 1`
}

/** Dòng mới nhất → đối tượng cho khung; không có dòng → null (trạng thái trống). */
export function gomMucGan(rows: Raw[]): MucGan | null {
  const r = rows[0]
  if (!r) return null
  const d = docJson(r.detail) as Partial<MucGan>
  return { status: r.status, checkedAt: r.checked_at, ngay: d.ngay ?? "", o: d.o ?? [], gop: d.gop ?? [], canh_bao: d.canh_bao ?? [],
    bo_qua: d.bo_qua, so_ngay_ls: d.so_ngay_ls, nguong: d.nguong, khong_doc_duoc: !Array.isArray(d.gop) || !Array.isArray(d.o) }
}

/** Số ô (nguồn × vùng × loại) có cảnh báo: một ô tụt nhiều mức vẫn là một ô. */
export const demOTut = (canhBao: CanhBaoMucGan[]): number => new Set(canhBao.map((c) => `${c.nguon}|${c.vung}|${c.loai}`)).size

export async function loadMucGan(db: Queryable): Promise<MucGan | null> {
  return gomMucGan(await cheDetail(db, (await db.query(mucGanSql())).rows as Raw[]))
}

/** Nguồn trong URL `?muc-gan=`; sai hay vắng → S03. Loại `?muc-gan-loai=`; vắng → tất cả. */
export const nguonMucGan = (v: string | undefined | null): string => (NGUON_MUC_GAN.some((n) => n === v) ? (v as string) : "S03")
export const loaiMucGan = (v: string | undefined | null): string => (v && /^[a-z_]{1,32}$/.test(v) ? v : TAT)

/** Dòng bảng của (nguồn, loại): dòng «Cả nước» rồi từng vùng theo thứ tự pipeline đã xếp (số tin giảm). */
export function dongMucGan(data: MucGan, nguon: string, loai: string): { ca: OMucGan | null; vung: OMucGan[] } {
  const ca = data.gop.find((c) => c.nguon === nguon && c.vung === TAT && c.loai === loai) ?? null
  const vung = loai === TAT
    ? data.gop.filter((c) => c.nguon === nguon && c.vung !== TAT && c.loai === TAT)
    : data.o.filter((c) => c.nguon === nguon && c.loai === loai)
  return { ca, vung }
}

/** Loại nhà có tin trong nguồn (theo dòng gộp nguồn × loại). */
export const loaiCoTin = (data: MucGan, nguon: string): string[] =>
  data.gop.filter((c) => c.nguon === nguon && c.vung === TAT && c.loai !== TAT).map((c) => c.loai)
