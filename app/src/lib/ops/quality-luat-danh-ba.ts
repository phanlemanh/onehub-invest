/**
 * Khối «Luật cấu trúc danh bạ» của /ops/quality (LC3 kiem-luat-cau-truc-hang-dem): đọc tám kiểm `luat-danh-ba:L1`…`L8` của dq_check_results, mỗi luật một
 * dòng mỗi ngày, do pipeline/do-luat-danh-ba.mjs tính sẵn (luật 10). Bảng đã trong danh sách gửi cloud nên máy thu và máy chủ đọc cùng một câu.
 * Câu chữ của từng ô dựng ở đây; React chỉ vẽ. Tệp không nhập gì để ca DB của pipeline nạp thẳng được.
 */
/** Số ngày dài nhất của đường. */
export const SO_NGAY = 30

export type KetQuaLuat = "fail" | "warn" | "skip" | "pass"
export type NgayLuat = { day: string; so: number | null }
export type OLuat = {
  ma: string
  ten: string
  donVi: string
  ketQua: KetQuaLuat
  /** null khi không đo được. */
  so: number | null
  moi: number
  cu: number
  /** Số kèm theo, đã thành chữ. */
  phu: string[]
  viDu: { ten: string; moi: boolean }[]
  lyDo: string | null
  /** Lượt này lập lại mốc cũ, mới (đổi cách đếm, hay không đọc được dòng trước): vi phạm đang có tính là cũ, trừ loại luôn tính là mới. */
  lapLai: boolean
  /** Ngày liên tiếp tới ngày đo mới nhất; ngày không đo là null để đường hở. */
  ngay: NgayLuat[]
}
/** `chuaDoTu`: ngày đầu tiên thiếu số khi bước đo đã đứng, tính tới hôm qua. */
export type LuatDanhBa = { ngayDo: string | null; chuaDoTu: string | null; o: OLuat[] }
export type LuatDanhBaKetQua = { ok: true; data: LuatDanhBa } | { ok: false }
export type DongLuat = { check_name: string; status: string; detail: string | null; ngay_ghi: string }
type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: unknown[] }> }

const VI = new Intl.NumberFormat("vi-VN")
/** «18.054 căn»; số 0 hay thiếu thì không có gì để nói. */
const kem = (phu: Record<string, unknown>, khoa: string, chu: string): string[] => {
  const n = phu[khoa]
  return typeof n === "number" && n > 0 ? [`${VI.format(n)} ${chu}`] : []
}
type Khai = { ten: string; donVi: string; phu?: (p: Record<string, unknown>) => string[] }
/** Tám luật, theo số luật của docs/architecture/mo-hinh-danh-ba-du-an.md §3.2. */
const KHAI: Record<string, Khai> = {
  L1: { ten: "Nút loại toà trong cây dự án", donVi: "nút" },
  L2: { ten: "Dự án lồng tên dự án khác, chưa rõ quan hệ", donVi: "cặp", phu: (p) => kem(p, "trung", "cặp trùng hẳn tên") },
  L3: {
    ten: "Tên mang loại hình",
    donVi: "dự án, phân khu",
    phu: (p) => [...kem(p, "phan_khu", "là phân khu"), ...kem(p, "can_xet", "tên cần xét thêm, không tính"), ...kem(p, "loai_hang", "phân khu ghi loại hàng, không tính")],
  },
  L4: {
    ten: "Khu thấp tầng đang ghi thành một toà",
    donVi: "toà",
    phu: (p) => [...kem(p, "can", "căn thấp tầng"), ...kem(p, "chua_khai", "căn chưa khai cao hay thấp tầng"), ...kem(p, "day_s09", "dãy của S09 chưa có căn, không tính")],
  },
  L5: { ten: "Phân khu trùng tên trong một dự án", donVi: "cặp" },
  L6: { ten: "Toà treo thẳng dưới dự án đã có phân khu", donVi: "toà", phu: (p) => kem(p, "co_can", "toà có căn") },
  L7: {
    ten: "Tin trỏ sai chỗ trong cây",
    donVi: "chỗ",
    phu: (p) => [...kem(p, "tin_sai_loai", "tin trỏ sai loại"), ...kem(p, "tin_nghi", "tin trỏ chỗ đã nghỉ"), ...kem(p, "tin_lech", "tin lệch dự án")],
  },
  L8: { ten: "Dự án chưa duyệt mà đã nhận tin", donVi: "dự án", phu: (p) => [...kem(p, "tin", "tin"), ...kem(p, "chua_duyet", "dự án chưa duyệt")] },
}
const CAC_LUAT = Object.keys(KHAI)
const TEN_KIEM = (ma: string) => `luat-danh-ba:${ma}`
/** Đỏ lên đầu, rồi vàng, không đo được, đạt. */
const THU_TU: KetQuaLuat[] = ["fail", "warn", "skip", "pass"]
export const NHAN_KET_QUA: Record<KetQuaLuat, string> = { fail: "Không đạt", warn: "Còn vi phạm cũ", skip: "Không đo được", pass: "Đạt" }

/** $1: tám tên kiểm. Dòng cùng ngày xếp theo lượt ghi, lượt sau thắng. */
export const LUAT_DANH_BA_SQL = `SELECT check_name, status, detail, to_char(checked_at AT TIME ZONE 'Asia/Ho_Chi_Minh', 'YYYY-MM-DD') AS ngay_ghi
  FROM dq_check_results
  WHERE entity = 'danh-ba' AND check_name = ANY($1::text[])
    AND checked_at > (SELECT max(checked_at) FROM dq_check_results WHERE entity = 'danh-ba' AND check_name = ANY($1::text[])) - interval '${SO_NGAY + 2} days'
  ORDER BY checked_at, id`

/** 2027-01-02 → 02/01 */
export const ngayNgan = (d: string): string => `${d.slice(8, 10)}/${d.slice(5, 7)}`
const cong = (d: string, n: number): string => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const ngayVn = (ms: number): string => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10)
const doiTuong = (v: unknown): Record<string, unknown> | null => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null)
const dem = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null)

type Doc = Pick<OLuat, "ketQua" | "so" | "moi" | "cu" | "phu" | "viDu" | "lyDo" | "lapLai">
const khongDo = (lyDo: string): Doc => ({ ketQua: "skip", so: null, moi: 0, cu: 0, phu: [], viDu: [], lyDo, lapLai: false })
const HONG = "dòng đã lưu không đọc được"

/** Một dòng → ngày và nội dung ô. Dòng hỏng giữ ngày ghi, để ô ấy báo thay vì mượn số ngày trước. */
function docDong(r: DongLuat, khai: Khai): { day: string; doc: Doc } {
  let d: Record<string, unknown> | null = null
  try {
    d = r.detail ? doiTuong(JSON.parse(r.detail)) : null
  } catch {
    // dòng hỏng: d giữ null
  }
  const day = typeof d?.ngay === "string" && /^\d{4}-\d\d-\d\d$/.test(d.ngay) ? d.ngay : null
  if (!d || !day) return { day: r.ngay_ghi, doc: khongDo(HONG) }
  if (r.status === "skip") return { day, doc: khongDo(typeof d.ly_do === "string" ? d.ly_do : "không rõ lý do") }
  const so = dem(d.so)
  const moi = dem(d.moi)
  if (so === null || moi === null || moi > so || !["fail", "warn", "pass"].includes(r.status)) return { day, doc: khongDo(HONG) }
  const viDu = (Array.isArray(d.vi_du) ? d.vi_du : []).flatMap((x) => {
    const v = doiTuong(x)
    return typeof v?.ten === "string" ? [{ ten: v.ten, moi: v.moi === true }] : []
  })
  return { day, doc: { ketQua: r.status as KetQuaLuat, so, moi, cu: so - moi, phu: khai.phu?.(doiTuong(d.phu) ?? {}) ?? [], viDu: viDu.slice(0, 5), lyDo: null, lapLai: d.lap_lai === true } }
}

/** Gộp các dòng thành tám ô. Không có dòng nào thì `ngayDo` null và không ô nào. */
export function gomLuatDanhBa(rows: DongLuat[], nowMs: number): LuatDanhBa {
  const theoLuat = new Map(CAC_LUAT.map((ma) => [ma, new Map<string, Doc>()]))
  for (const r of rows) {
    const ma = r.check_name.split(":")[1]
    const ngay = theoLuat.get(ma)
    if (!ngay) continue
    const { day, doc } = docDong(r, KHAI[ma])
    ngay.set(day, doc)
  }
  const cacNgay = [...new Set([...theoLuat.values()].flatMap((m) => [...m.keys()]))].sort()
  const ngayDo = cacNgay.at(-1) ?? null
  if (!ngayDo) return { ngayDo: null, chuaDoTu: null, o: [] }
  const som = cong(ngayDo, 1 - SO_NGAY)
  const dau = cacNgay[0] > som ? cacNgay[0] : som
  const day: string[] = []
  for (let d = dau; d <= ngayDo; d = cong(d, 1)) day.push(d)
  const o = CAC_LUAT.map((ma): OLuat => {
    const m = theoLuat.get(ma)!
    return { ma, ten: KHAI[ma].ten, donVi: KHAI[ma].donVi, ...(m.get(ngayDo) ?? khongDo("lượt đo không để lại dòng nào")), ngay: day.map((d) => ({ day: d, so: m.get(d)?.so ?? null })) }
  }).sort((a, b) => THU_TU.indexOf(a.ketQua) - THU_TU.indexOf(b.ketQua) || (a.ma < b.ma ? -1 : 1))
  // Hôm nay có thể chưa tới giờ đo, nên chỉ tính tới hôm qua.
  return { ngayDo, chuaDoTu: ngayDo < cong(ngayVn(nowMs), -1) ? cong(ngayDo, 1) : null, o }
}

/** Đọc hỏng thì chỉ khối này báo lỗi; câu lỗi của DB ở lại máy chủ. */
export async function loadLuatDanhBa(db: Queryable, nowMs: number): Promise<LuatDanhBaKetQua> {
  try {
    return { ok: true, data: gomLuatDanhBa((await db.query(LUAT_DANH_BA_SQL, [CAC_LUAT.map(TEN_KIEM)])).rows as DongLuat[], nowMs) }
  } catch (e) {
    console.error("[luat-danh-ba] không đọc được dq_check_results:", e instanceof Error ? e.message : String(e))
    return { ok: false }
  }
}
