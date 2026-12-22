import type { PoolClient } from "pg"

import { pool } from "../db"
import { ALIAS_KIND } from "../vocab.generated"
import { NGUONG_MOI_GIOI, PAGE_SIZE, chuanHoaSdtTim } from "./people"
import { KHU_CHUA_BIET, locTheoKhu, type LienHeLoc, type LocMoiGioi } from "./people-loc-url"
import { bangBiDanh, bangTin, docNguon, duAnCuaTin, tinSong, type NguonTin } from "./people-nguon"

/**
 * Danh sách môi giới (`danh-sach-moi-gioi`, NG3) — mọi câu đọc của /ops/people khi đã có số tổng hợp theo người (NG1, bảng
 * `party_activity_stats`). Chỉ đọc. Mọi phép đếm, lọc, tỉ lệ và thứ tự nằm trong SQL ở đây; component hiện đúng số và thứ tự
 * nhận được (luật 10, GS phán 05/12 lối a). Thiết kế: docs/superpowers/specs/2026-12-05-danh-sach-moi-gioi-design.md.
 *
 * Tin của người cuối theo đúng khuôn nối của pipeline/sql/430_party_activity_stats.sql: vai sống của mọi khoá trong chuỗi
 * `merged_into` về người cuối, khoá tin `<S0x>:<khoá gốc>`, mỗi bản ghi tin một lần. Tin sống = `retired_at IS NULL`. Bảng tin, vị từ
 * tin sống và quan hệ dự án lấy theo nguồn (`people-nguon.ts`, NG5): máy thu giữ đúng câu cũ, cloud đọc `sale_offers`, `offer_registry_link`.
 * Phường = vùng `submarket`; tin mang mã thị trường hay không mã là tin không phường.
 */

type Q = Pick<PoolClient, "query">

/** Tin sống của một dòng NG1 (đang bán + trạng thái chưa rõ, cùng nghĩa NG2). */
const TIN_SONG_NG1 = "(s.n_offers_active + s.n_offers_unknown)"
const LA_MOI_GIOI = `${TIN_SONG_NG1} >= ${NGUONG_MOI_GIOI}`

/**
 * «Điểm theo khu» (CONTEXT.md): điểm tiềm năng × tỉ lệ tin sống của người nằm trong phạm vi đã lọc (phường, thị trường, dự án, hay
 * tin thoả cả khu lẫn dự án — một tỉ lệ). Tử và mẫu đếm trên cùng tập tin sống trong cùng câu (`pham_vi`). Viết đúng một chỗ.
 */
export const XEP_DIEM_THEO_KHU = "s.potential_score * pv.trong::numeric / nullif(pv.tong, 0)"

const MUC_LIEN_HE: Record<LienHeLoc, string> = { verified: "xac_minh", inferred: "suy_ra", none: "khong" }

export type LoaiKhu = "phuong" | "thi_truong" | "chua_biet"
export type LocChuan = LocMoiGioi & { loaiKhu: LoaiKhu | null }

export type HangSo = { moiGioi: number; dangHoatDong: number; xacMinh: number; suyRa: number; chuaCoSo: number }

export type MucLienHe = "xac_minh" | "suy_ra" | "khong"

export type MoiGioiHang = {
  partyKey: string
  source: string
  ten: string | null
  taiKhoan: string | null
  /** Số chính: bí danh số gốc sống của chuỗi (xác minh), không có thì số trên tin mới nhất (suy ra). */
  sdt: string | null
  sdtKind: typeof ALIAS_KIND.sdt | typeof ALIAS_KIND.sdt_bam
  sdtMuc: "xac_minh" | "suy_ra" | null
  mucLienHe: MucLienHe | null
  khuChinh: string | null
  duAnChinh: string | null
  tinSong: number | null
  tinMoi30: number | null
  lanCuoi: string | null
  diem: number | null
  diemEvidence: Record<string, unknown> | null
  diemTheoKhu: number | null
  coNg1: boolean
}

export type DanhSachMoiGioi = { rows: MoiGioiHang[]; total: number; page: number; pages: number; theoKhu: boolean }

export type MucKhu = {
  thiTruong: { id: string; ten: string; soNguoi: number; phuong: { id: string; ten: string; soNguoi: number }[] }[]
  chuaBietKhu: number
}

/**
 * Chạy `fn` với JIT của Postgres tắt (SET LOCAL trong một giao dịch chỉ đọc). Các câu danh sách và mục lọc có cost lớn nên vượt ngưỡng
 * JIT, mà phần dịch tốn tới 730 ms trên câu chạy thật chỉ khoảng 280 ms (E14 trên bản chép DB máy thu, 18/12). Người gọi truyền `q`
 * riêng (test, probe) thì chạy thẳng trên `q`.
 */
async function khongJit<T>(q: Q, fn: (q: Q) => Promise<T>): Promise<T> {
  if (q !== pool) return fn(q)
  const k = await pool.connect()
  try {
    await k.query("BEGIN READ ONLY")
    await k.query("SET LOCAL jit = off")
    const kq = await fn(k)
    await k.query("COMMIT")
    return kq
  } catch (e) {
    await k.query("ROLLBACK").catch(() => {})
    throw e
  } finally {
    k.release()
  }
}

/** Bảng NG1 có ở DB này không — không có thì trang đi đường cũ (`danhSachNguoi`). */
export async function coNg1(q: Q = pool): Promise<boolean> {
  const { rows } = await q.query<{ ok: boolean }>(`SELECT to_regclass('party_activity_stats') IS NOT NULL AS ok`)
  return rows[0]?.ok === true
}

/**
 * Kiểm lọc trên DB: khu, dự án không có thật → bỏ lọc ấy. Vai không xem được số (`xem = false`) → bỏ lọc liên hệ và ô tìm, để
 * tập hiện ra không cho suy ra ai có số.
 */
export async function chuanHoaLoc(loc: LocMoiGioi, xem: boolean, q: Q = pool): Promise<LocChuan> {
  let area = loc.area
  let loaiKhu: LoaiKhu | null = null
  if (area === KHU_CHUA_BIET) loaiKhu = "chua_biet"
  else if (area) {
    const { rows } = await q.query<{ region_type: string }>(`SELECT region_type FROM areas WHERE id = $1`, [area])
    const loai = rows[0]?.region_type
    loaiKhu = loai === "submarket" ? "phuong" : loai === "market" ? "thi_truong" : null
    if (!loaiKhu) area = null
  }
  // «Chưa biết khu» không đi cùng lọc dự án (boLocDuAn): bỏ dự án ở đây để mọi câu, nhãn và URL theo cùng một lọc.
  let project = loaiKhu === "chua_biet" ? null : loc.project
  if (project) {
    const { rows } = await q.query(`SELECT 1 FROM asset_nodes WHERE id = $1::bigint`, [project])
    if (!rows.length) project = null
  }
  return { ...loc, area, project, loaiKhu, contact: xem ? loc.contact : null, q: xem ? loc.q : "" }
}

/** Chuỗi gộp: mỗi khoá (cuối hay đã gộp) nối về người cuối — như 430. */
const CTE_CHUOI = `chuoi (party_key, final_key) AS (
  SELECT party_key, party_key FROM parties WHERE status <> 'merged'
  UNION ALL
  SELECT p.party_key, ch.final_key FROM parties p JOIN chuoi ch ON p.merged_into = ch.party_key WHERE p.status = 'merged'
)`

/** Câu ghép từ mảnh SQL cố định; giá trị người gõ chỉ đi qua tham số `$n`. */
type Cau = { cte: string[]; join: string[]; where: string[]; params: unknown[]; theoKhu: boolean }

function thamSo(c: Cau, v: unknown): string {
  c.params.push(v)
  return `$${c.params.length}`
}

/**
 * Vị từ phạm vi đã lọc trên một bản ghi tin (bí danh `o`: cần `offer_id`, `area_id`). `true` khi không lọc trục ấy. Lọc dự án đọc
 * qua CTE `tin_du_an` (dựng ở `dungCau`); `duAnId` là tham số mã dự án.
 */
function viTuPhamVi(c: Cau, loc: LocChuan): { khu: string; duAn: string; duAnId: string | null } {
  let khu = "true"
  if (loc.loaiKhu === "phuong") khu = `o.area_id = ${thamSo(c, loc.area)}`
  if (loc.loaiKhu === "thi_truong")
    khu = `o.area_id IN (SELECT id FROM areas WHERE region_type = 'submarket' AND parent_id = ${thamSo(c, loc.area)})`
  const duAnId = loc.project ? thamSo(c, loc.project) : null
  return { khu, duAn: duAnId ? "o.offer_id IN (SELECT offer_id FROM tin_du_an)" : "true", duAnId }
}

/**
 * Điều kiện chung của danh sách và hàng số. `boLienHe`, `boRong`: hàng số bỏ chính lọc liên hệ và «hiện cả người 0 tin».
 * Lọc khu, dự án: người có ít nhất một tin sống trong phạm vi (`pham_vi`, kèm tử và mẫu của tỉ lệ).
 */
function dungCau(loc: LocChuan, n: NguonTin, o: { boLienHe?: boolean; boRong?: boolean } = {}): Cau {
  const TIN_SONG_O = tinSong(n, "o")
  const TIN = bangTin(n)
  const c: Cau = { cte: [], join: [], where: ["p.status = 'active'"], params: [], theoKhu: false }
  if (loc.source) c.where.push(`p.source = ${thamSo(c, loc.source)}`)
  const tim = loc.q.trim()
  if (tim) {
    const t = thamSo(c, tim)
    const sdt = thamSo(c, chuanHoaSdtTim(tim))
    c.where.push(`(EXISTS (SELECT 1 FROM ${bangBiDanh(n)} a WHERE a.object_key = p.party_key AND a.retired_at IS NULL
        AND a.kind IN ('${ALIAS_KIND.ten}', '${ALIAS_KIND.tai_khoan_nguon}') AND strpos(lower(a.value), lower(${t})) > 0)
      OR (${sdt}::text IS NOT NULL AND EXISTS (SELECT 1 FROM ${bangBiDanh(n)} a WHERE a.object_key = p.party_key
        AND a.retired_at IS NULL AND a.kind = '${ALIAS_KIND.sdt}' AND a.value = ${sdt})))`)
  }
  if (loc.activity) c.where.push("s.n_offers_new_30d >= 1")
  if (loc.contact && !o.boLienHe) c.where.push(`s.contact_level = ${thamSo(c, MUC_LIEN_HE[loc.contact])}`)
  if (loc.brokers) c.where.push(LA_MOI_GIOI)
  if (!loc.empty && !o.boRong) c.where.push(`(s.party_key IS NULL OR ${TIN_SONG_NG1} + s.n_offers_retired > 0)`)

  if (loc.loaiKhu === "chua_biet") {
    // Người có tin sống mà không tin sống nào có phường.
    c.cte.push(CTE_CHUOI, `chua_biet_khu AS (
  SELECT ch.final_key AS party_key
    FROM party_roles r
    JOIN chuoi ch ON ch.party_key = r.party_key
    JOIN ${TIN} o ON o.source = left(r.subject_key, 3) AND o.originating_system_key = substr(r.subject_key, 5)
    LEFT JOIN areas a ON a.id = o.area_id
   WHERE r.retracted_at IS NULL AND ${TIN_SONG_O}
   GROUP BY ch.final_key
  HAVING NOT bool_or(coalesce(a.region_type = 'submarket', false))
)`)
    c.where.push("p.party_key IN (SELECT party_key FROM chua_biet_khu)")
  } else if (locTheoKhu(loc)) {
    const { khu, duAn, duAnId } = viTuPhamVi(c, loc)
    const coKhu = khu !== "true"
    c.theoKhu = true
    // Ứng viên đi từ tin trong phạm vi lên người cuối; tỉ lệ đếm trên mọi tin sống của ứng viên. Có lọc khu: ứng viên là người có
    // tin sống trong khu (rộng hơn khi cùng lọc dự án — `pv.trong > 0` lọc lại), để view offer_project (đệ quy, mig 105) chỉ đọc
    // tin của ứng viên qua `offer_id = ANY (ARRAY(...))` — vị từ trên cột nhóm của view nên đẩy xuống được. Không lọc khu: đọc dự
    // án một lần cho mọi tin. Cả hai cách: view đọc MỘT lần (CTE `tin_du_an`), không gọi lại theo từng tin.
    const ungVien = `ung_vien AS (
  SELECT DISTINCT ch.final_key AS party_key
    FROM ${TIN} o
    JOIN party_roles r ON r.subject_key = o.source || ':' || o.originating_system_key AND r.retracted_at IS NULL
    JOIN chuoi ch ON ch.party_key = r.party_key
   WHERE ${TIN_SONG_O} AND ${khu}${coKhu ? "" : ` AND ${duAn}`}
)`
    const tinUngVien = `tin_ung_vien AS (
  SELECT DISTINCT u.party_key, o.offer_id, o.area_id
    FROM ung_vien u
    JOIN chuoi ch ON ch.final_key = u.party_key
    JOIN party_roles r ON r.party_key = ch.party_key AND r.retracted_at IS NULL
    JOIN ${TIN} o ON o.source = left(r.subject_key, 3) AND o.originating_system_key = substr(r.subject_key, 5)
   WHERE ${TIN_SONG_O}
)`
    const tinDuAn = duAnId
      ? `tin_du_an AS MATERIALIZED (
  SELECT op.offer_id FROM ${duAnCuaTin(n)} op
   WHERE op.status = 'mot_du_an' AND op.project_node_id = ${duAnId}::bigint${coKhu ? "\n     AND op.offer_id = ANY (ARRAY(SELECT offer_id FROM tin_ung_vien))" : ""}
)`
      : null
    c.cte.push(CTE_CHUOI)
    if (tinDuAn && !coKhu) c.cte.push(tinDuAn)
    c.cte.push(ungVien, tinUngVien)
    if (tinDuAn && coKhu) c.cte.push(tinDuAn)
    c.cte.push(
      // trong_khu, trong_du_an: tỉ lệ từng trục, để soát rằng lọc khu cùng dự án dùng MỘT tỉ lệ (trong), không nhân hai lần.
      `pham_vi AS (
  SELECT o.party_key,
         count(*) FILTER (WHERE ${khu} AND ${duAn}) AS trong,
         count(*) FILTER (WHERE ${khu})            AS trong_khu,
         count(*) FILTER (WHERE ${duAn})           AS trong_du_an,
         count(*)                                  AS tong
    FROM tin_ung_vien o GROUP BY o.party_key
)`,
    )
    c.join.push("JOIN pham_vi pv ON pv.party_key = p.party_key AND pv.trong > 0")
  }
  return c
}

function cauDay(c: Cau, chon: string, duoi = ""): string {
  const voi = c.cte.length ? `WITH RECURSIVE ${c.cte.join(",\n")}\n` : ""
  return `${voi}SELECT ${chon}
  FROM parties p
  LEFT JOIN party_activity_stats s ON s.party_key = p.party_key
  ${c.join.join("\n  ")}
 WHERE ${c.where.join("\n   AND ")}
 ${duoi}`
}

/**
 * Năm ô trên môi giới của tập lọc (bỏ lọc liên hệ và «hiện cả người 0 tin»). Người chưa có dòng NG1 không vào ô nào. Vai Người xem:
 * người gọi truyền `LOC_TRONG` để ô đếm trên toàn danh bạ.
 */
export async function hangSo(loc: LocChuan, q: Q = pool): Promise<HangSo> {
  const c = dungCau(loc, await docNguon(q), { boLienHe: true, boRong: true })
  c.where.push("s.party_key IS NOT NULL")
  const { rows } = await q.query<HangSo>(
    `SELECT count(*) FILTER (WHERE x.mg)::int                                  AS "moiGioi",
            count(*) FILTER (WHERE x.mg AND x.n_offers_new_30d >= 1)::int      AS "dangHoatDong",
            count(*) FILTER (WHERE x.mg AND x.contact_level = 'xac_minh')::int AS "xacMinh",
            count(*) FILTER (WHERE x.mg AND x.contact_level = 'suy_ra')::int   AS "suyRa",
            count(*) FILTER (WHERE x.mg AND x.contact_level = 'khong')::int    AS "chuaCoSo"
       FROM (${cauDay(c, `s.n_offers_new_30d, s.contact_level, ${LA_MOI_GIOI} AS mg`)}) x`,
    c.params,
  )
  return rows[0] ?? { moiGioi: 0, dangHoatDong: 0, xacMinh: 0, suyRa: 0, chuaCoSo: 0 }
}

type HangDb = {
  party_key: string
  source: string
  co_ng1: boolean
  tin_song: number | null
  n_offers_new_30d: number | null
  last_seen: Date | null
  contact_level: MucLienHe | null
  potential_score: string | null
  potential_evidence: Record<string, unknown> | null
  khu: string | null
  du_an: string | null
  diem_theo_khu: string | null
}

const num = (v: string | number | null): number | null => (v === null ? null : Number(v))

/**
 * Một trang người (100). Thứ tự: người có dòng NG1 trước; vai xem được số — lọc khu, dự án theo `XEP_DIEM_THEO_KHU`, còn lại theo
 * điểm tiềm năng; vai Người xem theo tin sống; hoà thì `party_key`.
 */
export async function danhSachMoiGioi(loc: LocChuan, xem: boolean, q: Q = pool): Promise<DanhSachMoiGioi> {
  return khongJit(q, (k) => docDanhSach(loc, xem, k))
}

async function docDanhSach(loc: LocChuan, xem: boolean, q: Q): Promise<DanhSachMoiGioi> {
  const n = await docNguon(q)
  const c = dungCau(loc, n)
  const theoKhu = xem && c.theoKhu
  const khoa = !xem ? TIN_SONG_NG1 : theoKhu ? XEP_DIEM_THEO_KHU : "s.potential_score"
  const soTham = c.params.length
  // Một câu cho cả trang lẫn tổng (count(*) OVER ()): chuỗi CTE chỉ dựng một lần. Trang vượt số trang → về trang 1, như trước.
  const docTrang = async (page: number) => {
    const d: Cau = { ...c, join: [...c.join], params: c.params.slice(0, soTham) }
    d.join.unshift("LEFT JOIN areas ka ON ka.id = s.main_area_id", "LEFT JOIN asset_nodes da ON da.id = s.main_project_node_id")
    const lim = thamSo(d, PAGE_SIZE)
    const off = thamSo(d, (page - 1) * PAGE_SIZE)
    return (
      await q.query<HangDb & { n_tong: number }>(
        cauDay(
          d,
          `p.party_key, p.source, s.party_key IS NOT NULL AS co_ng1, ${TIN_SONG_NG1} AS tin_song, s.n_offers_new_30d, s.last_seen,
       s.contact_level, s.potential_score, s.potential_evidence, ka.name AS khu, da.name AS du_an,
       ${theoKhu ? XEP_DIEM_THEO_KHU : "NULL::numeric"} AS diem_theo_khu, count(*) OVER ()::int AS n_tong`,
          `ORDER BY (s.party_key IS NULL), ${khoa} DESC NULLS LAST, p.party_key LIMIT ${lim} OFFSET ${off}`,
        ),
        d.params,
      )
    ).rows
  }
  let page = Math.max(1, loc.page)
  let rows = await docTrang(page)
  if (!rows.length && page > 1) {
    page = 1
    rows = await docTrang(1)
  }
  const total = rows[0]?.n_tong ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const lienHe = await docLienHeTrang(rows.map((r) => r.party_key), q, n)
  return {
    total,
    page,
    pages,
    theoKhu,
    rows: rows.map((r) => {
      const lh = lienHe.get(r.party_key)
      return {
        partyKey: r.party_key,
        source: r.source,
        ten: lh?.ten ?? null,
        taiKhoan: lh?.taiKhoan ?? null,
        sdt: lh?.sdt ?? null,
        sdtKind: lh?.sdtKind ?? ALIAS_KIND.sdt,
        sdtMuc: lh?.sdtMuc ?? null,
        mucLienHe: r.contact_level,
        khuChinh: r.khu,
        duAnChinh: r.du_an,
        tinSong: num(r.tin_song),
        tinMoi30: num(r.n_offers_new_30d),
        lanCuoi: r.last_seen ? r.last_seen.toISOString() : null,
        diem: num(r.potential_score),
        diemEvidence: r.potential_evidence,
        diemTheoKhu: num(r.diem_theo_khu),
        coNg1: r.co_ng1,
      }
    }),
  }
}

type LienHeTrang = {
  ten: string | null
  taiKhoan: string | null
  sdt: string | null
  sdtKind: typeof ALIAS_KIND.sdt | typeof ALIAS_KIND.sdt_bam
  sdtMuc: "xac_minh" | "suy_ra" | null
}

/**
 * Tên, tài khoản, số chính của các người cuối trên trang. Bí danh lấy trên cả chuỗi gộp (người mang số gộp vào người đăng — khuôn
 * NG0), mới nhất trước, khoá của chính người trước khoá đã gộp. Không có bí danh số gốc → số trên tin mới nhất (số suy ra).
 */
async function docLienHeTrang(keys: string[], q: Q, n: NguonTin): Promise<Map<string, LienHeTrang>> {
  const kq = new Map<string, LienHeTrang>()
  if (!keys.length) return kq
  const { rows: bd } = await q.query<{ final_key: string; kind: string; value: string | null }>(
    `WITH RECURSIVE ch (party_key, final_key) AS (
       SELECT party_key, party_key FROM parties WHERE party_key = ANY($1)
       UNION ALL
       SELECT p.party_key, ch.final_key FROM parties p JOIN ch ON p.merged_into = ch.party_key WHERE p.status = 'merged'
     )
     SELECT ch.final_key, a.kind, a.value
       FROM ch JOIN ${bangBiDanh(n)} a ON a.object_key = ch.party_key AND a.retired_at IS NULL
      ORDER BY (ch.party_key <> ch.final_key), a.first_seen DESC, a.id DESC`,
    [keys],
  )
  const { rows: tin } = await q.query<{ final_key: string; seller_phone: string }>(
    `WITH RECURSIVE ch (party_key, final_key) AS (
       SELECT party_key, party_key FROM parties WHERE party_key = ANY($1)
       UNION ALL
       SELECT p.party_key, ch.final_key FROM parties p JOIN ch ON p.merged_into = ch.party_key WHERE p.status = 'merged'
     )
     SELECT DISTINCT ON (ch.final_key) ch.final_key, btrim(o.seller_phone) AS seller_phone
       FROM ch
       JOIN party_roles r ON r.party_key = ch.party_key AND r.retracted_at IS NULL
       JOIN ${bangTin(n)} o ON o.source = left(r.subject_key, 3) AND o.originating_system_key = substr(r.subject_key, 5)
      WHERE nullif(btrim(o.seller_phone), '') IS NOT NULL
      ORDER BY ch.final_key, o.last_seen DESC, o.offer_id`,
    [keys],
  )
  const soTin = new Map(tin.map((t) => [t.final_key, t.seller_phone]))
  for (const k of keys) {
    const ds = bd.filter((a) => a.final_key === k)
    const dau = (kind: string) => ds.find((a) => a.kind === kind)?.value ?? null
    const sdt = dau(ALIAS_KIND.sdt)
    const bam = dau(ALIAS_KIND.sdt_bam)
    const tren = soTin.get(k) ?? null
    kq.set(k, {
      ten: dau(ALIAS_KIND.ten),
      taiKhoan: dau(ALIAS_KIND.tai_khoan_nguon),
      sdt: sdt ?? (tren ? (chuanHoaSdtTim(tren) ?? tren) : bam),
      sdtKind: sdt || tren ? ALIAS_KIND.sdt : ALIAS_KIND.sdt_bam,
      sdtMuc: sdt ? "xac_minh" : tren ? "suy_ra" : null,
    })
  }
  return kq
}

/** Tin sống của mọi người cuối đang dùng (`p.status = 'active'`), kèm phường hay thị trường của tin. */
const cteTinSongToanBo = (n: NguonTin) => `${CTE_CHUOI},
tin_song AS (
  SELECT DISTINCT ch.final_key AS party_key, o.offer_id, o.area_id
    FROM party_roles r
    JOIN chuoi ch ON ch.party_key = r.party_key
    JOIN parties pc ON pc.party_key = ch.final_key AND pc.status = 'active'
    JOIN ${bangTin(n)} o ON o.source = left(r.subject_key, 3) AND o.originating_system_key = substr(r.subject_key, 5)
   WHERE r.retracted_at IS NULL AND ${tinSong(n, "o")}
)`

/** Mục lọc khu: thị trường → phường, mỗi mục kèm số người có tin sống ở đó; cuối cùng số người chưa biết khu. */
export async function mucLocKhu(q: Q = pool): Promise<MucKhu> {
  return khongJit(q, docMucKhu)
}

async function docMucKhu(q: Q): Promise<MucKhu> {
  const CTE_TIN_SONG_TOAN_BO = cteTinSongToanBo(await docNguon(q))
  const { rows } = await q.query<{ market_id: string; market: string; ward_id: string | null; ward: string | null; n: number }>(
    `WITH RECURSIVE ${CTE_TIN_SONG_TOAN_BO},
     theo_phuong AS (
       SELECT w.parent_id AS market_id, w.id AS ward_id, t.party_key
         FROM tin_song t JOIN areas w ON w.id = t.area_id AND w.region_type = 'submarket'
     )
     SELECT m.id AS market_id, m.name AS market, x.ward_id, w.name AS ward, x.n
       FROM (SELECT market_id, ward_id, count(DISTINCT party_key)::int AS n FROM theo_phuong
              GROUP BY GROUPING SETS ((market_id, ward_id), (market_id))) x
       JOIN areas m ON m.id = x.market_id
       LEFT JOIN areas w ON w.id = x.ward_id
      ORDER BY m.name, m.id, x.ward_id IS NOT NULL, w.name, w.id`,
  )
  const thiTruong: MucKhu["thiTruong"] = []
  for (const r of rows) {
    if (r.ward_id === null) thiTruong.push({ id: r.market_id, ten: r.market, soNguoi: r.n, phuong: [] })
    else thiTruong.at(-1)?.phuong.push({ id: r.ward_id, ten: r.ward ?? r.ward_id, soNguoi: r.n })
  }
  const { rows: cb } = await q.query<{ n: number }>(
    `WITH RECURSIVE ${CTE_TIN_SONG_TOAN_BO}
     SELECT count(*)::int AS n FROM (
       SELECT t.party_key FROM tin_song t LEFT JOIN areas a ON a.id = t.area_id
        GROUP BY t.party_key HAVING NOT bool_or(coalesce(a.region_type = 'submarket', false))) x`,
  )
  return { thiTruong, chuaBietKhu: cb[0]?.n ?? 0 }
}

/** Mục lọc dự án: dự án có người có tin sống thuộc dự án, kèm số người; nhiều người trước. */
export async function mucLocDuAn(q: Q = pool): Promise<{ id: string; ten: string; soNguoi: number }[]> {
  return khongJit(q, docMucDuAn)
}

async function docMucDuAn(q: Q): Promise<{ id: string; ten: string; soNguoi: number }[]> {
  const n = await docNguon(q)
  const CTE_TIN_SONG_TOAN_BO = cteTinSongToanBo(n)
  const { rows } = await q.query<{ id: string; ten: string; so_nguoi: number }>(
    `WITH RECURSIVE ${CTE_TIN_SONG_TOAN_BO}
     SELECT n.id::text AS id, n.name AS ten, count(DISTINCT t.party_key)::int AS so_nguoi
       FROM tin_song t
       JOIN ${duAnCuaTin(n)} op ON op.offer_id = t.offer_id AND op.status = 'mot_du_an'
       JOIN asset_nodes n ON n.id = op.project_node_id
      GROUP BY n.id, n.name
      ORDER BY so_nguoi DESC, n.name, n.id`,
  )
  return rows.map((r) => ({ id: r.id, ten: r.ten, soNguoi: r.so_nguoi }))
}
