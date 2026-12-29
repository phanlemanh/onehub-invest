/**
 * Khối «Một Căn Nhà» của /ops/quality (DO2 `do-mot-can-nha`). Đọc các dòng `do2-*` của dq_check_results của ngày đo mới nhất
 * trong 14 ngày — pipeline/do-mot-can-nha.mjs tính sẵn (luật 10): `do2-gan-dung` một dòng mỗi mức (can, truc, toa),
 * `do2-tach-nham` và `do2-gop-nham` một dòng, `do2-tre-ngung-rao` một dòng mỗi nguồn. React chỉ đọc; lát dùng chung `?lat-do=`.
 */
import type { Lat } from "@/lib/do-hang-ngay"

type Queryable = { query: (sql: string) => Promise<{ rows: unknown[] }> }

/** Một tỉ lệ tuần (k/n kèm cận Wilson 95 %); null = tuần chưa có mẫu đã soát. */
export type TiLe = { k: number; n: number; ti_le: number; thap: number; cao: number } | null
/** Phân rã lát của một nhóm số: bốn chiều (+ trục ở mức căn, trục), mỗi chiều một bộ ô kèm `chua-gan`. */
export type LatNhom = Partial<Record<"thi_truong" | "phuong" | "du_an" | "toa" | "truc", Lat>>
type SoTuan = { tuan: string; tuan_truoc?: string; nay: TiLe; truoc: TiLe; chenh: number | null; co_y_nghia: boolean; ly_do?: string }

export type GanDung = SoTuan & { status: string; lat?: LatNhom; lat_dung?: LatNhom; ten_soat?: string }
export type TachNham = SoTuan & {
  status: string; cap_nghi_tach: number; cung_nguoi: number; khac_nguoi: number; chua_ro_nguoi: number; lat?: LatNhom; ten_soat?: string
}
export type GopNham = SoTuan & {
  status: string; can_nhieu_tin: number; cap_cung_can: number; lat?: LatNhom; ten_soat?: string
  gt4: { k: number | null; n: number | null; ti_le: number | null; tuan?: string; nguon: string } | null; ly_do_gt4?: string
}
type PhanVi = { n: number; p50: number | null; p90: number | null; lat?: LatNhom }
export type TreNgungRao = { status: string; luat_v6: "co" | "chua-ap"; nguong_ngay: number; roi_chao: PhanVi; roi_chao_truoc?: PhanVi; ton_dong: PhanVi; ten_soat?: string }

export const MUC_GAN = [
  { value: "can", label: "Căn" },
  { value: "truc", label: "Trục" },
  { value: "toa", label: "Toà" },
] as const
export const NGUON_TRE = ["S03", "S05", "S06"] as const
/** Liên kết soát mẫu khi một mức chưa có thẻ đã soát. */
export const HREF_SOAT = "/ops/labels?lat=do2-tin-can"
/** Liên kết duyệt thẻ cặp khi tách nhầm, gộp nhầm chưa có thẻ đã duyệt. */
export const HREF_DUYET = "/ops/review"

export type MotCanNha = {
  ngay: string
  ganDung: Partial<Record<(typeof MUC_GAN)[number]["value"], GanDung>>
  tach: TachNham | null
  gop: GopNham | null
  tre: Partial<Record<string, TreNgungRao>>
}

/** Dòng `do2-*` của ngày đo mới nhất trong 14 ngày: bản mới nhất mỗi (kiểm, đối tượng). */
export function motCanNhaSql(): string {
  return `WITH x AS (SELECT *, detail::jsonb ->> 'ngay' AS ngay FROM dq_check_results
                  WHERE check_name LIKE 'do2-%' AND checked_at > now() - interval '14 days')
    SELECT DISTINCT ON (check_name, entity) check_name, entity, status, detail, ngay
      FROM x WHERE ngay = (SELECT max(ngay) FROM x)
     ORDER BY check_name, entity, checked_at DESC`
}

type Raw = { check_name: string; entity: string; status: string; detail: string | null; ngay: string | null }
const docJson = (s: string | null): Record<string, unknown> => {
  try { return s ? (JSON.parse(s) as Record<string, unknown>) : {} } catch { return {} }
}

/** Gom dòng do2-* thành bốn nhóm; không dòng → null. Detail đọc nguyên khoá pipeline ghi (khứ hồi AC-12 chứng). */
export function gomMotCanNha(rows: Raw[]): MotCanNha | null {
  const co = rows.filter((r) => r.ngay)
  if (!co.length) return null
  const d = (r: Raw) => ({ status: r.status, ...docJson(r.detail) })
  const mot = (ten: string) => co.find((r) => r.check_name === ten)
  const ganDung: MotCanNha["ganDung"] = {}
  for (const r of co.filter((x) => x.check_name === "do2-gan-dung")) {
    if (MUC_GAN.some((m) => m.value === r.entity)) ganDung[r.entity as keyof MotCanNha["ganDung"]] = d(r) as GanDung
  }
  const tre: MotCanNha["tre"] = {}
  for (const r of co.filter((x) => x.check_name === "do2-tre-ngung-rao")) tre[r.entity] = d(r) as TreNgungRao
  const t = mot("do2-tach-nham"), g = mot("do2-gop-nham")
  return {
    ngay: co[0].ngay as string,
    ganDung,
    tach: t ? (d(t) as TachNham) : null,
    gop: g ? (d(g) as GopNham) : null,
    tre,
  }
}

export async function loadMotCanNha(db: Queryable): Promise<MotCanNha | null> {
  return gomMotCanNha((await db.query(motCanNhaSql())).rows as Raw[])
}

/** Có nguồn nào ghi luật ngừng rao chưa áp (khối hiện Alert). */
export const luatChuaAp = (m: MotCanNha) => Object.values(m.tre).some((t) => t?.luat_v6 === "chua-ap")

/** Một phần (mức gắn, mã nguồn; null = chỉ số một phần) có dòng tự soát lệch, kèm tên phép soát bằng chữ (null = dòng không ghi). */
export type PhanLech = { phan: string | null; ten: string | null }

/** Tên phép soát pipeline ghi ở `ten_soat` (soatDong, soatLat của pipeline/do-mot-can-nha.mjs) → chữ trên màn. */
export const TEN_SOAT: Readonly<Record<string, string>> = {
  "lat-lech": "Tổng các ô theo khu vực khác số chung",
  "chua-gan-mat": "Thiếu ô «Chưa gắn»",
}

/** Dòng số lệch → một phần tử, còn lại rỗng (pass, skip, vắng dòng). Mã chưa có chữ thì hiện nguyên mã. */
export function lechCua(dong: { status: string; ten_soat?: string } | null | undefined, phan: string | null = null): PhanLech[] {
  if (dong?.status !== "fail") return []
  const ma = dong.ten_soat
  return [{ phan, ten: ma ? (Object.hasOwn(TEN_SOAT, ma) ? TEN_SOAT[ma] : ma) : null }]
}

/** Chữ dưới nhãn lệch: các phần cùng tên phép gộp một dòng («Căn, Toà: …»), khác tên thì mỗi tên một dòng. */
export function chuLech(ds: PhanLech[]): string[] {
  return [...new Set(ds.map((d) => d.ten))]
    .map((ten) => [ds.filter((d) => d.ten === ten && d.phan).map((d) => d.phan).join(", "), ten].filter(Boolean).join(": "))
    .filter(Boolean)
}
