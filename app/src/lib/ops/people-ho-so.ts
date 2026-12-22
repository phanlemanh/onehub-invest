import { cache } from "react"
import type { PoolClient } from "pg"

import type { ChoroplethArea } from "@/components/finder/choropleth-map"

import { pool } from "../db"
import { CONTACT_RULE, type RegistryEventKind } from "../vocab.generated"
import { bangBiDanh, bangTin, coSuKienDanhBa, docNguon, duAnCuaTin, tinNghi, tinSong, type NguonTin } from "./people-nguon"

/**
 * Hồ sơ 360 một người (NG2 `ho-so-360-nguoi`) — mọi câu đọc của /ops/people/[partyKey]. Chỉ SELECT. Chạy ở máy thu và trên
 * cloud (NG5): bảng tin, vị từ tin sống và quan hệ dự án lấy theo nguồn (`people-nguon.ts`); sự kiện gộp/tách (`registry_events`)
 * và tin đã nghỉ chỉ ở máy thu — trên cloud dữ liệu trả về mang cờ `chiMayThu` thay vì số rỗng.
 * Đọc theo chuỗi gộp như NG1 (`pipeline/sql/430_party_activity_stats.sql`): tập khoá của người K = K cùng mọi khoá đã gộp
 * mà `merged_into` (mọi bậc) dẫn về K. Số tổng hợp đọc nguyên văn hai bảng NG1, không tính lại (luật 10); danh sách tin và
 * phân rã phường, dự án, loại nhà đọc thẳng trên tin của MỘT người (Hỏi-4, GS phán 05/12).
 */

type Q = Pick<PoolClient, "query">

/** Danh sách tin: số dòng mỗi trang (phân trang phía máy chủ). */
export const TIN_MOI_TRANG = 50
export const CHUA_BIET = "chưa biết"
export const CHUA_CO_NG1 = "Chưa có số tổng hợp — chờ lượt tổng hợp theo người (NG1)"

const KHOA_NGUOI = /^pty_[0-9A-HJKMNP-TV-Z]{26}$/

export type TrangThaiLoc = "tat-ca" | "dang-rao" | "da-nghi"

/** `?tt=` chỉ nhận `dang-rao`, `da-nghi`; giá trị khác về tất cả. */
export function parseTrangThai(v: string | undefined): TrangThaiLoc {
  return v === "dang-rao" || v === "da-nghi" ? v : "tat-ca"
}

/** `?trang=` số nguyên ≥ 1; giá trị khác về trang 1 (trang ngoài khoảng do `docTin` đưa về 1). */
export function parseTrang(v: string | undefined): number {
  const n = v && /^\d+$/.test(v) ? Number(v) : 1
  return n >= 1 ? n : 1
}

/** Kết quả đọc của một vùng: vùng lỗi không làm mất vùng khác (AC-8). */
export type Vung<T> = { ok: true; data: T } | { ok: false }

export async function layVung<T>(f: () => Promise<T>): Promise<Vung<T>> {
  try {
    return { ok: true, data: await f() }
  } catch (e) {
    console.error("[ho-so-360] vùng lỗi:", e)
    return { ok: false }
  }
}

// ---- Chuỗi gộp và tin của người ----

/** Tập khoá của người $1: chính nó và mọi khoá đã gộp dẫn về nó (đi xuống qua merged_into, như `chuoi` của NG1). */
const CHUOI = `chuoi (k) AS (
  SELECT $1::text
  UNION ALL
  SELECT p.party_key FROM parties p JOIN chuoi c ON p.merged_into = c.k WHERE p.status = 'merged'
)`

/** Bản ghi tin của người: vai sống của tập khoá, nối khoá tin theo khuôn của NG1; tin nghỉ vẫn có ở máy thu (lọc ở câu dùng). */
const tinCua = (n: NguonTin) => `tin_cua AS (
  SELECT DISTINCT o.offer_id
    FROM party_roles r
    JOIN chuoi c ON c.k = r.party_key
    JOIN ${bangTin(n)} o ON o.source = left(r.subject_key, 3) AND o.originating_system_key = substr(r.subject_key, 5)
   WHERE r.role = 'nguoi_dang' AND r.retracted_at IS NULL
)`

const coBang = async (q: Q, ten: string): Promise<boolean> =>
  (await q.query<{ co: boolean }>(`SELECT to_regclass($1) IS NOT NULL AS co`, [ten])).rows[0]?.co === true

const so = (v: unknown): number | null => (v == null ? null : Number(v))
const iso = (v: Date | string | null): string | null => (v == null ? null : new Date(v).toISOString())

// ---- Đầu hồ sơ ----

export type HoSoDau = {
  partyKey: string
  source: string
  status: string
  statusLabel: string
  mergedInto: string | null
  /** Người cuối của chuỗi khi khoá đã gộp; null khi khoá là người cuối. */
  nguoiCuoi: string | null
}

/** Khoá sai khuôn hay không có → null (trang trả 404). */
export async function hoSoDau(key: string, q: Q = pool): Promise<HoSoDau | null> {
  if (!KHOA_NGUOI.test(key)) return null
  const { rows } = await q.query<{ party_key: string; source: string; status: string; label: string | null; merged_into: string | null }>(
    `SELECT p.party_key, p.source, p.status, l.label_vi AS label, p.merged_into FROM parties p
       LEFT JOIN ref_lookup l ON l.lookup_name = 'registry_status' AND l.lookup_value = p.status
      WHERE p.party_key = $1`,
    [key],
  )
  const p = rows[0]
  if (!p) return null
  let nguoiCuoi: string | null = null
  if (p.status === "merged" && p.merged_into) {
    const { rows: len } = await q.query<{ k: string }>(
      `WITH RECURSIVE len (k, m, d) AS (
         SELECT party_key, merged_into, 0 FROM parties WHERE party_key = $1
         UNION ALL
         SELECT p.party_key, p.merged_into, len.d + 1 FROM parties p JOIN len ON p.party_key = len.m WHERE len.d < 32
       )
       SELECT k FROM len WHERE m IS NULL ORDER BY d DESC LIMIT 1`,
      [key],
    )
    nguoiCuoi = len[0]?.k ?? p.merged_into
  }
  return { partyKey: p.party_key, source: p.source, status: p.status, statusLabel: p.label ?? p.status, mergedInto: p.merged_into, nguoiCuoi }
}

// ---- Số tổng hợp NG1 ----

export type Ng1 = {
  nOffersActive: number | null
  nOffersUnknown: number | null
  nOffersRetired: number | null
  nSaleActive: number | null
  nRentActive: number | null
  nOffersNew30d: number | null
  firstSeen: string | null
  lastSeen: string | null
  mainAreaId: string | null
  mainAreaTen: string | null
  nAreas: number | null
  mainProjectId: string | null
  mainProjectTen: string | null
  nProjects: number | null
  salePriceP25: number | null
  salePriceP75: number | null
  rentPriceP25: number | null
  rentPriceP75: number | null
  activeWeeks13: number | null
  contactLevel: string | null
  potentialScore: number | null
  potentialEvidence: Record<string, unknown> | null
  asOf: string | null
  weeks: { tuan: string; moi: number; ban: number; thue: number }[]
}

/** Đọc nguyên văn dòng NG1 của người — không đụng bảng tin (AC-2: mã hồ sơ không tự đếm lại các ô ấy). */
export const SQL_NG1 = `SELECT s.*, a.name AS main_area_ten, n.name AS main_project_ten
  FROM party_activity_stats s
  LEFT JOIN areas a ON a.id = s.main_area_id
  LEFT JOIN asset_nodes n ON n.id = s.main_project_node_id
 WHERE s.party_key = $1`

export const SQL_NG1_TUAN = `SELECT week_start, n_new_offers, n_new_sale, n_new_rent FROM party_activity_weeks
 WHERE party_key = $1 ORDER BY week_start`

/** Bảng NG1 vắng hay người chưa có dòng → null («Chưa có số tổng hợp»). */
async function docNg1Tho(key: string, q: Q = pool): Promise<Ng1 | null> {
  if (!(await coBang(q, "party_activity_stats")) || !(await coBang(q, "party_activity_weeks"))) return null
  const { rows } = await q.query<Record<string, unknown>>(SQL_NG1, [key])
  const r = rows[0]
  if (!r) return null
  const { rows: tuan } = await q.query<{ week_start: Date | string; n_new_offers: number; n_new_sale: number; n_new_rent: number }>(SQL_NG1_TUAN, [key])
  return {
    nOffersActive: so(r.n_offers_active),
    nOffersUnknown: so(r.n_offers_unknown),
    nOffersRetired: so(r.n_offers_retired),
    nSaleActive: so(r.n_sale_active),
    nRentActive: so(r.n_rent_active),
    nOffersNew30d: so(r.n_offers_new_30d),
    firstSeen: iso(r.first_seen as Date | null),
    lastSeen: iso(r.last_seen as Date | null),
    mainAreaId: (r.main_area_id as string | null) ?? null,
    mainAreaTen: (r.main_area_ten as string | null) ?? null,
    nAreas: so(r.n_areas),
    mainProjectId: r.main_project_node_id == null ? null : String(r.main_project_node_id),
    mainProjectTen: (r.main_project_ten as string | null) ?? null,
    nProjects: so(r.n_projects),
    salePriceP25: so(r.sale_price_p25),
    salePriceP75: so(r.sale_price_p75),
    rentPriceP25: so(r.rent_price_p25),
    rentPriceP75: so(r.rent_price_p75),
    activeWeeks13: so(r.active_weeks_13),
    contactLevel: (r.contact_level as string | null) ?? null,
    potentialScore: so(r.potential_score),
    potentialEvidence: (r.potential_evidence as Record<string, unknown> | null) ?? null,
    asOf: r.as_of == null ? null : ngay(r.as_of as Date | string),
    weeks: tuan.map((t) => ({ tuan: ngay(t.week_start), moi: Number(t.n_new_offers), ban: Number(t.n_new_sale), thue: Number(t.n_new_rent) })),
  }
}

/** Bốn vùng cùng đọc NG1 của một người: một lượt dựng trang chỉ hỏi DB một lần. */
export const docNg1 = cache(docNg1Tho)

/** Cột `date` của pg về `Date` nửa đêm giờ máy; đọc lại theo thành phần giờ máy để không lệch ngày. */
function ngay(v: Date | string): string {
  if (typeof v === "string") return v.slice(0, 10)
  const p = (n: number) => String(n).padStart(2, "0")
  return `${v.getFullYear()}-${p(v.getMonth() + 1)}-${p(v.getDate())}`
}

// ---- Thẻ liên hệ ----

export type SoLienHe = { value: string; canCu: string }
/** `soTinSong`: số khoá tin của vai sống trong chuỗi (thước của nhãn môi giới). Tên NULL = bí danh tên đã che trên cloud. */
export type LienHe = { ten: (string | null)[]; so: SoLienHe[]; taiKhoan: string[]; soTinSong: number }

// Khoá là mã luật liên lạc của sổ từ vựng (contact_rule); nhãn ngắn riêng cho thẻ liên hệ, nên không dùng LABELS_VI.
const CAN_CU: Record<string, string> = {
  [CONTACT_RULE.so_tren_tin]: "trên tin",
  [CONTACT_RULE.so_trong_bai]: "trong bài",
  [CONTACT_RULE.s03_ho_so_theo_tai_khoan]: "hồ sơ theo tài khoản",
}
export const CAN_CU_DANH_BA = "trong danh bạ"

/** Căn cứ của một số trên thẻ liên hệ theo `party_contacts.rule_id`. */
export function nhanCanCu(rule: string): string {
  return CAN_CU[rule] ?? rule
}

/**
 * Tên, số, tài khoản của người, đọc theo chuỗi gộp (sau NG0 số của người S06 nằm ở khoá người mang số đã gộp vào họ).
 * Giá trị thô — bên dựng áp quyền xem (`hienBiDanh`, `telHref`).
 */
export async function docLienHe(key: string, q: Q = pool): Promise<LienHe> {
  const BD = bangBiDanh(await docNguon(q))
  const [bd, lh, dem] = await Promise.all([
    q.query<{ kind: string; value: string | null }>(
      `WITH RECURSIVE ${CHUOI}
       SELECT a.kind, a.value FROM ${BD} a JOIN chuoi c ON c.k = a.object_key
        WHERE a.retired_at IS NULL ORDER BY a.first_seen DESC, a.id DESC`,
      [key],
    ),
    (async () =>
      (await coBang(q, "party_contacts"))
        ? (
            await q.query<{ kind: string; value: string; rule_id: string }>(
              `WITH RECURSIVE ${CHUOI}
               SELECT pc.kind, pc.value, pc.rule_id FROM party_contacts pc JOIN chuoi c ON c.k = pc.party_key
                WHERE pc.retracted_at IS NULL
                ORDER BY CASE pc.rule_id WHEN 'so_tren_tin' THEN 0 WHEN 'so_trong_bai' THEN 1 ELSE 2 END, pc.observed_at DESC, pc.id`,
              [key],
            )
          ).rows
        : [])(),
    // Nhãn môi giới đếm khoá tin của vai sống, cùng thước với cột «Số tin» của /ops/people (`danhSachNguoi`).
    q.query<{ n: number }>(
      `WITH RECURSIVE ${CHUOI}
       SELECT count(DISTINCT r.subject_key)::int AS n FROM party_roles r JOIN chuoi c ON c.k = r.party_key
        WHERE r.role = 'nguoi_dang' AND r.retracted_at IS NULL`,
      [key],
    ),
  ])
  const ten = [...new Set(bd.rows.filter((a) => a.kind === "ten").map((a) => a.value))]
  const soMap = new Map<string, string>()
  for (const c of lh) if (c.kind === "sdt" && !soMap.has(c.value)) soMap.set(c.value, nhanCanCu(c.rule_id))
  for (const a of bd.rows) if (a.kind === "sdt" && a.value != null && !soMap.has(a.value)) soMap.set(a.value, CAN_CU_DANH_BA)
  const taiKhoan = [
    ...new Set([
      ...lh.filter((c) => c.kind === "chat_profile").map((c) => c.value),
      ...bd.rows.flatMap((a) => (a.kind === "tai_khoan_nguon" && a.value != null ? [a.value] : [])),
    ]),
  ]
  return { ten, so: [...soMap].map(([value, canCu]) => ({ value, canCu })), taiKhoan, soTinSong: dem.rows[0]?.n ?? 0 }
}

/** Điểm tiềm năng và lời giải thích dựng từ `potential_evidence` của NG1; không điểm → null. */
export function loiGiaiDiem(score: number | null, ev: Record<string, unknown> | null): string | null {
  if (score == null) return null
  const phan: string[] = []
  if (ev?.n_offers_new_30d != null) phan.push(`${Number(ev.n_offers_new_30d)} tin mới 30 ngày`)
  if (ev?.active_weeks_13 != null) phan.push(`${Number(ev.active_weeks_13)}/13 tuần có tin mới`)
  const lh = { xac_minh: "liên hệ xác minh", suy_ra: "liên hệ suy ra", khong: "chưa có liên hệ" }[String(ev?.contact_level ?? "")]
  if (lh) phan.push(lh)
  const diem = score.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return phan.length ? `Điểm ${diem}: ${phan.join(" · ")}` : `Điểm ${diem}`
}

// ---- Phân rã trên tin sống: phường, dự án, loại nhà ----

/** Một câu phân rã cho vùng hoạt động và chân dung (E14 đo câu này trên người nhiều vai nhất). */
// Nhánh dự án lọc view offer_project bằng `offer_id = ANY(ARRAY(…))` thay cho JOIN: điều kiện ấy đẩy được xuống trong view (qua
// UNION ALL và GROUP BY offer_id), JOIN thì view tính trên mọi tin S03/S05 mỗi lần gọi (đo 18/12 trên DB máy thu: người S06
// 13.183 vai 1.687 ms → 224 ms, cùng kết quả). E14 chặn trung vị 1.000 ms.
export const sqlPhanRa = (n: NguonTin) => `WITH RECURSIVE ${CHUOI}, ${tinCua(n)},
song AS (
  SELECT o.offer_id, o.area_id, o.property_type FROM tin_cua t JOIN ${bangTin(n)} o ON o.offer_id = t.offer_id
   WHERE ${tinSong(n, "o")}
)
SELECT 'phuong' AS truc, s.area_id AS khoa, a.name AS ten, count(*)::int AS so
  FROM song s LEFT JOIN areas a ON a.id = s.area_id GROUP BY s.area_id, a.name
UNION ALL
SELECT 'du_an', op.project_node_id::text, n.name, count(*)::int
  FROM ${duAnCuaTin(n)} op
  LEFT JOIN asset_nodes n ON n.id = op.project_node_id
 WHERE op.offer_id = ANY (ARRAY(SELECT offer_id FROM song)) AND op.status = 'mot_du_an'
 GROUP BY op.project_node_id, n.name
UNION ALL
SELECT 'loai', s.property_type, NULL, count(*)::int FROM song s GROUP BY s.property_type`

/** Câu phân rã ở máy thu (giữ tên cũ cho thước E14 của NG2). */
export const SQL_PHAN_RA = sqlPhanRa({ cloud: false, coBiDanh: true })

export type PhanRa = {
  phuong: { areaId: string; ten: string; soTin: number }[]
  khongPhuong: number
  duAn: { nodeId: string; ten: string; soTin: number }[]
  loaiNha: { loai: string | null; soTin: number }[]
}

const theoSo = <T extends { soTin: number; ten: string }>(a: T, b: T) => b.soTin - a.soTin || a.ten.localeCompare(b.ten, "vi")

export async function docPhanRa(key: string, q: Q = pool): Promise<PhanRa> {
  const { rows } = await q.query<{ truc: string; khoa: string | null; ten: string | null; so: number }>(sqlPhanRa(await docNguon(q)), [key])
  const phuong = rows.filter((r) => r.truc === "phuong" && r.khoa != null).map((r) => ({ areaId: r.khoa as string, ten: r.ten ?? (r.khoa as string), soTin: r.so }))
  const duAn = rows.filter((r) => r.truc === "du_an" && r.khoa != null).map((r) => ({ nodeId: r.khoa as string, ten: r.ten ?? (r.khoa as string), soTin: r.so }))
  // Loại nhà NULL và `unknown` gom một dòng «chưa biết» (AC-6).
  const loai = new Map<string | null, number>()
  for (const r of rows.filter((x) => x.truc === "loai")) {
    const k = r.khoa == null || r.khoa === "unknown" ? null : r.khoa
    loai.set(k, (loai.get(k) ?? 0) + r.so)
  }
  return {
    phuong: phuong.sort(theoSo),
    khongPhuong: rows.find((r) => r.truc === "phuong" && r.khoa == null)?.so ?? 0,
    duAn: duAn.sort(theoSo),
    loaiNha: [...loai].map(([l, n]) => ({ loai: l, soTin: n })).sort((a, b) => b.soTin - a.soTin || (a.loai ?? "~").localeCompare(b.loai ?? "~")),
  }
}

export type VungHoatDong = Omit<PhanRa, "loaiNha"> & { banDo: ChoroplethArea[] }

/** Bậc 0–3 theo tứ phân vị số tin trong các phường của chính người. */
function bacPhuong(n: number, cac: number[]): number {
  const s = [...cac].sort((a, b) => a - b)
  const vt = s.filter((x) => x < n).length / Math.max(1, s.length)
  return Math.min(3, Math.floor(vt * 4))
}

/** Vùng hoạt động: bảng phường, dự án và bản đồ tô các phường có hình (phường không hình chỉ có ở bảng — Hỏi-1). */
export async function docVungHoatDong(key: string, q: Q = pool): Promise<VungHoatDong> {
  const pr = await docPhanRa(key, q)
  const ids = pr.phuong.map((p) => p.areaId)
  const { rows: hinh } = ids.length
    ? await q.query<{ id: string; geojson: string }>(
        `SELECT id, ST_AsGeoJSON(ST_SimplifyPreserveTopology(geom, 0.0005)) AS geojson FROM areas WHERE id = ANY($1) AND geom IS NOT NULL`,
        [ids],
      )
    : { rows: [] }
  const geo = new Map(hinh.map((h) => [h.id, JSON.parse(h.geojson) as unknown]))
  const cac = pr.phuong.map((p) => p.soTin)
  return {
    phuong: pr.phuong,
    khongPhuong: pr.khongPhuong,
    duAn: pr.duAn,
    banDo: pr.phuong
      .filter((p) => geo.has(p.areaId))
      .map((p) => ({ id: p.areaId, name: p.ten, href: "#danh-sach-tin", bin: bacPhuong(p.soTin, cac), label: `${p.soTin} tin đang rao`, geometry: geo.get(p.areaId) })),
  }
}

// ---- Danh sách tin ----

export type TinDong = {
  offerId: string
  song: boolean
  kind: string
  kindLabel: string
  propertyType: string | null
  propertyLabel: string | null
  giaVnd: number | null
  m2: number | null
  giaM2: number | null
  phuong: string | null
  duAn: string | null
  firstSeen: string
  lastSeen: string
}

export type DanhSachTin = {
  rows: TinDong[]
  tong: number
  trang: number
  soTrang: number
  /** `daNghi` null: cloud không giữ tin đã nghỉ. */
  dem: { tatCa: number; dangRao: number; daNghi: number | null }
  /** Lọc «Đã nghỉ» trên cloud: tin nghỉ chỉ ở máy thu, vùng hiện «Chỉ ở máy thu» thay vì bảng rỗng. */
  chiMayThu: boolean
}

/** Giá/m² (Hỏi-5) chỉ khi có cả giá và m² dương. */
export function giaM2(gia: number | null, m2: number | null): number | null {
  return gia != null && gia > 0 && m2 != null && m2 > 0 ? Math.round(gia / m2) : null
}

/** Tin của người theo trạng thái, 50 dòng mỗi trang; không trả khoá tin (AC-4). */
export async function docTin(key: string, loc: { tt: TrangThaiLoc; trang: number }, q: Q = pool): Promise<DanhSachTin> {
  const n = await docNguon(q)
  const TIN = bangTin(n)
  const { rows: d } = await q.query<{ tat_ca: number; dang_rao: number; da_nghi: number }>(
    `WITH RECURSIVE ${CHUOI}, ${tinCua(n)}
     SELECT count(*)::int AS tat_ca, count(*) FILTER (WHERE ${tinSong(n, "o")})::int AS dang_rao,
            count(*) FILTER (WHERE ${tinNghi(n, "o")})::int AS da_nghi
       FROM tin_cua t JOIN ${TIN} o ON o.offer_id = t.offer_id`,
    [key],
  )
  const dem = { tatCa: d[0]?.tat_ca ?? 0, dangRao: d[0]?.dang_rao ?? 0, daNghi: n.cloud ? null : (d[0]?.da_nghi ?? 0) }
  if (n.cloud && loc.tt === "da-nghi") return { dem, tong: 0, trang: 1, soTrang: 1, rows: [], chiMayThu: true }
  const tong = loc.tt === "dang-rao" ? dem.dangRao : loc.tt === "da-nghi" ? (dem.daNghi ?? 0) : dem.tatCa
  const soTrang = Math.max(1, Math.ceil(tong / TIN_MOI_TRANG))
  const trang = loc.trang > soTrang ? 1 : loc.trang
  const { rows } = await q.query<{
    offer_id: string; song: boolean; kind: string; kind_label: string | null; property_type: string | null; property_label: string | null
    price_vnd: string | null; area_m2: string | null; phuong: string | null; du_an: string | null; first_seen: Date; last_seen: Date
  }>(
    // Dự án lọc view offer_project theo đúng 50 mã tin của trang (`= ANY`, đẩy được xuống trong view); gọi view mỗi dòng thì
    // view tính lại trên mọi tin S03/S05 (đo 18/12: người S06 lớn nhất 1.213 ms).
    `WITH RECURSIVE ${CHUOI}, ${tinCua(n)},
     trang AS (
       SELECT o.offer_id, ${tinSong(n, "o")} AS song, o.kind, lk.label_vi AS kind_label, o.property_type, lp.label_vi AS property_label,
              o.price_vnd, o.area_m2, a.name AS phuong, o.first_seen, o.last_seen
         FROM tin_cua t JOIN ${TIN} o ON o.offer_id = t.offer_id
         LEFT JOIN areas a ON a.id = o.area_id
         LEFT JOIN ref_lookup lk ON lk.lookup_name = 'kind' AND lk.lookup_value = o.kind
         LEFT JOIN ref_lookup lp ON lp.lookup_name = 'property_type' AND lp.lookup_value = o.property_type
        WHERE $2::text = 'tat-ca' OR (($2::text = 'dang-rao') = (${tinSong(n, "o")}))
        ORDER BY o.last_seen DESC, o.offer_id
        LIMIT $3 OFFSET $4
     ),
     du_an AS (
       SELECT DISTINCT ON (op.offer_id) op.offer_id, n.name
         FROM ${duAnCuaTin(n)} op JOIN asset_nodes n ON n.id = op.project_node_id
        WHERE op.offer_id = ANY (ARRAY(SELECT offer_id FROM trang)) AND op.status = 'mot_du_an'
        ORDER BY op.offer_id, n.name
     )
     SELECT t.*, d.name AS du_an FROM trang t LEFT JOIN du_an d ON d.offer_id = t.offer_id
      ORDER BY t.last_seen DESC, t.offer_id`,
    [key, loc.tt, TIN_MOI_TRANG, (trang - 1) * TIN_MOI_TRANG],
  )
  return {
    dem,
    tong,
    trang,
    soTrang,
    chiMayThu: false,
    rows: rows.map((r) => {
      const gia = so(r.price_vnd)
      const m2 = so(r.area_m2)
      const biet = r.property_type != null && r.property_type !== "unknown"
      return {
        offerId: r.offer_id,
        song: r.song,
        kind: r.kind,
        kindLabel: r.kind_label ?? r.kind,
        propertyType: biet ? r.property_type : null,
        propertyLabel: biet ? (r.property_label ?? r.property_type) : null,
        giaVnd: gia != null && gia > 0 ? gia : null,
        m2: m2 != null && m2 > 0 ? m2 : null,
        giaM2: giaM2(gia, m2),
        phuong: r.phuong,
        duAn: r.du_an,
        firstSeen: r.first_seen.toISOString(),
        lastSeen: r.last_seen.toISOString(),
      }
    }),
  }
}

// ---- Lịch sử hoạt động ----

export type LoaiSuKien = "tin-dau" | RegistryEventKind | "bi-danh-moi" | "bi-danh-nghi"
export type SuKien = { at: string; loai: LoaiSuKien; chu: string }

/** `chiMayThu`: DB không có `registry_events` (cloud) — sự kiện gộp, tách, nghỉ của danh bạ chỉ xem được ở máy thu. */
export type LichSu = { suKien: SuKien[]; chiMayThu: boolean }

/** Dòng sự kiện: tin đầu tiên, gộp/tách/nghỉ của danh bạ, bí danh mới hay nghỉ — mới nhất trước. */
export async function docLichSu(key: string, ng1: Ng1 | null, q: Q = pool): Promise<LichSu> {
  const [n, coSuKien] = await Promise.all([docNguon(q), coSuKienDanhBa(q)])
  const [ev, bd, dau] = await Promise.all([
    coSuKien
      ? q.query<{ kind: string; label: string | null; object_key: string; related_keys: string[] | null; at: Date }>(
          `WITH RECURSIVE ${CHUOI}
           SELECT e.kind, l.label_vi AS label, e.object_key, e.related_keys, e.at FROM registry_events e
             LEFT JOIN ref_lookup l ON l.lookup_name = 'registry_event_kind' AND l.lookup_value = e.kind
            WHERE e.object_key IN (SELECT k FROM chuoi) OR e.related_keys && ARRAY(SELECT k FROM chuoi)`,
          [key],
        )
      : Promise.resolve({ rows: [] as { kind: string; label: string | null; object_key: string; related_keys: string[] | null; at: Date }[] }),
    q.query<{ label: string | null; kind: string; first_seen: Date; retired_at: Date | null }>(
      `WITH RECURSIVE ${CHUOI}
       SELECT l.label_vi AS label, a.kind, a.first_seen, a.retired_at FROM ${bangBiDanh(n)} a JOIN chuoi c ON c.k = a.object_key
         LEFT JOIN ref_lookup l ON l.lookup_name = 'alias_kind' AND l.lookup_value = a.kind`,
      [key],
    ),
    ng1?.firstSeen
      ? Promise.resolve({ rows: [{ dau: new Date(ng1.firstSeen) }] })
      : q.query<{ dau: Date | null }>(
          `WITH RECURSIVE ${CHUOI}, ${tinCua(n)}
           SELECT min(o.first_seen) AS dau FROM tin_cua t JOIN ${bangTin(n)} o ON o.offer_id = t.offer_id`,
          [key],
        ),
  ])
  const ds: SuKien[] = []
  const d0 = dau.rows[0]?.dau
  if (d0) ds.push({ at: new Date(d0).toISOString(), loai: "tin-dau", chu: "Tin đầu tiên" })
  for (const e of ev.rows) {
    const lien = (e.related_keys ?? []).filter((k) => k !== e.object_key)
    ds.push({
      at: e.at.toISOString(),
      loai: e.kind as LoaiSuKien,
      chu: `${e.label ?? e.kind}: ${e.object_key}${lien.length ? ` → ${lien.join(", ")}` : ""}`,
    })
  }
  for (const a of bd.rows) {
    const ten = a.label ?? a.kind
    ds.push({ at: a.first_seen.toISOString(), loai: "bi-danh-moi", chu: `Bí danh mới: ${ten}` })
    if (a.retired_at) ds.push({ at: a.retired_at.toISOString(), loai: "bi-danh-nghi", chu: `Bí danh nghỉ: ${ten}` })
  }
  return { suKien: ds.sort((x, y) => y.at.localeCompare(x.at)), chiMayThu: !coSuKien }
}

// ---- Chân dung ----

export type KhoangGia = { p25: number; p75: number }

/** Câu gợi ý mở lời dựng từ các số của chân dung; không đủ số → null. */
export function cauGoiY(c: { ban: number | null; thue: number | null; loaiNhieuNhat: string | null; khoangGia: string | null; khuChinh: string | null }): string | null {
  const ban = c.ban ?? 0
  const thue = c.thue ?? 0
  const phan: string[] = []
  const viec = ban === 0 && thue === 0 ? null : thue > ban ? "cho thuê" : "bán"
  if (viec) phan.push(`Chủ yếu ${viec}${c.loaiNhieuNhat ? ` ${c.loaiNhieuNhat.toLowerCase()}` : ""}`)
  else if (c.loaiNhieuNhat) phan.push(`Chủ yếu ${c.loaiNhieuNhat.toLowerCase()}`)
  if (c.khoangGia) phan.push(c.khoangGia)
  if (c.khuChinh) phan.push(`ở ${c.khuChinh}`)
  return phan.length ? `${phan.join(", ")}.` : null
}

// ---- Bằng chứng ----

export type BiDanhHoSo = { kind: string; label: string; value: string | null; source: string; firstSeen: string; retired: boolean; gopTu: string | null }
export type LienLacHoSo = { kind: string; kindLabel: string; value: string; canCu: string; tierLabel: string; observedAt: string; rut: boolean }
export type VaiTheoCach = { methodLabel: string; tierLabel: string; so: number }
/** `soSuKien` null: DB không có `registry_events` (cloud). */
export type BangChung = { biDanh: BiDanhHoSo[]; lienLac: LienLacHoSo[]; vai: VaiTheoCach[]; soVaiRut: number; soSuKien: number | null }

/** Bí danh (cả của khoá đã gộp vào người, ghi «gộp từ»), phát biểu liên lạc (cả đã rút), số vai rút, số sự kiện. */
export async function docBangChung(key: string, q: Q = pool): Promise<BangChung> {
  const [n, coSuKien] = await Promise.all([docNguon(q), coSuKienDanhBa(q)])
  const [bd, lh, vai, dem] = await Promise.all([
    q.query<{ object_key: string; kind: string; label: string | null; value: string | null; source: string; first_seen: Date; retired_at: Date | null }>(
      `WITH RECURSIVE ${CHUOI}
       SELECT a.object_key, a.kind, l.label_vi AS label, a.value, a.source, a.first_seen, a.retired_at
         FROM ${bangBiDanh(n)} a JOIN chuoi c ON c.k = a.object_key
         LEFT JOIN ref_lookup l ON l.lookup_name = 'alias_kind' AND l.lookup_value = a.kind
        ORDER BY a.retired_at NULLS FIRST, (a.object_key <> $1), a.first_seen, a.id`,
      [key],
    ),
    (async () =>
      (await coBang(q, "party_contacts"))
        ? (
            await q.query<{ kind: string; kind_label: string | null; value: string; rule_id: string; tier_label: string | null; evidence_tier: string; observed_at: Date; retracted_at: Date | null }>(
              `WITH RECURSIVE ${CHUOI}
               SELECT pc.kind, lk.label_vi AS kind_label, pc.value, pc.rule_id, pc.evidence_tier, lt.label_vi AS tier_label, pc.observed_at, pc.retracted_at
                 FROM party_contacts pc JOIN chuoi c ON c.k = pc.party_key
                 LEFT JOIN ref_lookup lk ON lk.lookup_name = 'contact_kind' AND lk.lookup_value = pc.kind
                 LEFT JOIN ref_lookup lt ON lt.lookup_name = 'evidence_tier' AND lt.lookup_value = pc.evidence_tier
                ORDER BY pc.retracted_at NULLS FIRST, pc.observed_at DESC, pc.id`,
              [key],
            )
          ).rows
        : [])(),
    q.query<{ method_label: string | null; method: string; tier_label: string | null; evidence_tier: string; so: number }>(
      `WITH RECURSIVE ${CHUOI}
       SELECT r.method, lm.label_vi AS method_label, r.evidence_tier, lt.label_vi AS tier_label, count(DISTINCT r.subject_key)::int AS so
         FROM party_roles r JOIN chuoi c ON c.k = r.party_key
         LEFT JOIN ref_lookup lm ON lm.lookup_name = 'assertion_method' AND lm.lookup_value = r.method
         LEFT JOIN ref_lookup lt ON lt.lookup_name = 'evidence_tier' AND lt.lookup_value = r.evidence_tier
        WHERE r.role = 'nguoi_dang' AND r.retracted_at IS NULL
        GROUP BY r.method, lm.label_vi, r.evidence_tier, lt.label_vi ORDER BY so DESC, r.method`,
      [key],
    ),
    q.query<{ rut: number; su_kien: number | null }>(
      `WITH RECURSIVE ${CHUOI}
       SELECT (SELECT count(*) FROM party_roles r JOIN chuoi c ON c.k = r.party_key
                WHERE r.role = 'nguoi_dang' AND r.retracted_at IS NOT NULL)::int AS rut,
              ${
                coSuKien
                  ? `(SELECT count(*) FROM registry_events e
                WHERE e.object_key IN (SELECT k FROM chuoi) OR e.related_keys && ARRAY(SELECT k FROM chuoi))::int`
                  : "NULL::int"
              } AS su_kien`,
      [key],
    ),
  ])
  return {
    biDanh: bd.rows.map((a) => ({
      kind: a.kind,
      label: a.label ?? a.kind,
      value: a.value,
      source: a.source,
      firstSeen: a.first_seen.toISOString(),
      retired: a.retired_at != null,
      gopTu: a.object_key === key ? null : a.object_key,
    })),
    lienLac: lh.map((c) => ({
      kind: c.kind,
      kindLabel: c.kind_label ?? c.kind,
      value: c.value,
      canCu: nhanCanCu(c.rule_id),
      tierLabel: c.tier_label ?? c.evidence_tier,
      observedAt: c.observed_at.toISOString(),
      rut: c.retracted_at != null,
    })),
    vai: vai.rows.map((v) => ({ methodLabel: v.method_label ?? v.method, tierLabel: v.tier_label ?? v.evidence_tier, so: v.so })),
    soVaiRut: dem.rows[0]?.rut ?? 0,
    soSuKien: coSuKien ? (dem.rows[0]?.su_kien ?? 0) : null,
  }
}
