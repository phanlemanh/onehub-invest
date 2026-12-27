import type { PoolClient } from "pg"

import { boONhapCoTen, cheChu, docSoTenBatBuoc } from "./che-chu-bai"
import { pool } from "./db"
import { docGhep, type GhepHien } from "./labels-anh"
import { docThe } from "./labels-cum"
import { manHienNhap, nhapTuDraft, tachKhoaNhap, type NhapMay } from "./labels-cuon-chieu"
import { BASIS_KHONG_DOI, DA_GAN_CUA_TOI, hienNhap, msgHangSaiLat, oCuaLat, type LabelRow } from "./labels-normalize"
import { maskSourceNames } from "./mask-source-names"

/**
 * Gắn nhãn đánh giá (PL7 `man-gan-nhan-mu`) — truy vấn của trang /ops/labels và route /api/v1/ops/labels.
 * MÙ (AC-4): chỉ đọc eval_label_items, eval_labels, view đồng thuận và chữ gốc của tin ở stg (text, nhóm, giờ đăng, tên và ID người đăng) —
 * và cột ảnh của bài (`media`, `media_files`, không phải kết quả đọc ảnh); không đọc bảng hay cột nào mang giá trị máy đã đọc ra. Bảng chỉ ở máy thu (054_labels.sql); trên cloud trang không gọi.
 */

type Q = Pick<PoolClient, "query">

export type TinGan = {
  itemId: number
  lat: string
  doubleLabel: boolean
  soNguoi: number
  /** Chữ hiện trên thẻ, đã bỏ link, tên nguồn thật đã thành mã S0x (HT95). Chữ gốc chỉ ở máy chủ (`baiDeGhi`). */
  text: string
  /** Đường `/api/zalo-media?nhan=&anh=`, không có URL gốc. */
  anh: string[]
  soLinkKhac: number
  /** Ghép suy ra từ luật PL28. Không có mã bài. Null là bài không ghép. */
  ghep: GhepHien | null
  groupName: string | null
  /** Tên người đăng ở stg, tên nguồn thật đã thành mã S0x. Thẻ ghép: của tin chữ. */
  nguoiDang?: string | null
  /** ID tài khoản người đăng (tầng C, chỉ trong /ops). Tên trùng giữa nhiều người nên ID mới là định danh. */
  nguoiDangId?: string | null
  /** Giờ đăng của cùng bài với người đăng. */
  postedAt: string | null
  /** Nháp máy của lát mẫu soát cuốn chiếu (DO1); lát khác null — lượt một vẫn mù. */
  nhap?: NhapMay | null
}

/** Một nhóm của lát theo nhóm: `stratum` là `unit_code` trong sổ; tiến độ tính riêng cho người gọi. */
export type NhomCuaLat = { unitCode: string; ten: string; cuaToi: number; tong: number; conChoToi: number; choNguoiHai: number }

export type TienDo = { tong: number; cuaToi: number; conChoToi: number; trungDu: number; trungTong: number }
export type DongThuanTruong = { field: string; capDu: number; khop: number; tiLe: number | null }

/** Số người được gắn một tin: tin gắn trùng hai người, tin đơn một. */
const CHO_PHEP = `CASE WHEN i.double_label THEN 2 ELSE 1 END`

/** Tin kế cho người này: chưa do họ gắn, còn chỗ; tin trùng đã có một người đứng trước (cặp mau đủ), rồi tin đơn, tin
 * trùng chưa ai gắn xếp cuối để khi chỉ có một người gắn, chúng không chặn cả nhóm (Mạnh chốt 06/11), rồi theo thứ tự.
 * `nhom` là `unit_code`: chỉ lấy bài của nhóm đó. Không đọc được sổ tên nguồn thì ném lỗi: thẻ trống chữ làm người gắn lưu nhãn sai (HT95). */
export async function tinKe(userId: string, lat: string, q: Q = pool, nhom: string | null = null): Promise<TinGan | null> {
  const sql =
    `SELECT i.item_id::int, i.lat, i.double_label, coalesce(n.so, 0)::int AS so, i.ref_id, i.ghep, to_jsonb(i) -> 'draft' AS draft, p.text, p.group_name, p.posted_at, p.media, p.media_files, p.snapshot_id, p.sender_name, p.sender_id
     FROM eval_label_items i
     LEFT JOIN LATERAL (SELECT count(DISTINCT labeler_id) AS so, bool_or(labeler_id = $1) AS cua_toi
                        FROM eval_labels WHERE item_id = i.item_id) n ON true
     JOIN LATERAL (SELECT text, group_name, posted_at, media, media_files, snapshot_id, sender_name, sender_id FROM stg_zalo_posts
                   WHERE post_id = i.ref_id ORDER BY captured_at DESC LIMIT 1) p ON true
     WHERE i.lat = $2 AND NOT coalesce(n.cua_toi, false) AND coalesce(n.so, 0) < ${CHO_PHEP} AND (i.ghep->>'trung_voi') IS NULL
     ORDER BY (i.double_label AND coalesce(n.so, 0) = 1) DESC, i.double_label, i.item_id
     LIMIT 1`
  // Câu không nhóm giữ nguyên hai tham số: phép đo mù của PL7 rút chính câu này để chạy lại.
  const { rows } = nhom
    ? await q.query(sql.replace("WHERE i.lat = $2", "WHERE i.stratum = $3 AND i.lat = $2"), [userId, lat, nhom])
    : await q.query(sql, [userId, lat])
  const r = rows[0]
  if (!r) return null
  const g = docGhep(r.ghep)
  const [the, so] = await Promise.all([docThe(q, r.item_id, r, g), docSoTenBatBuoc(q)])
  return {
    itemId: r.item_id,
    lat: r.lat,
    doubleLabel: r.double_label,
    soNguoi: r.so,
    text: cheChu(the.text, so) ?? "",
    anh: the.anh,
    soLinkKhac: the.soLinkKhac,
    ghep: the.ghep,
    groupName: cheChu(r.group_name, so),
    nguoiDang: maskSourceNames(the.nguoiDang, so),
    nguoiDangId: the.nguoiDangId,
    postedAt: the.postedAt ? new Date(the.postedAt).toISOString() : null,
    // Lát có khai ô gắn mù: nháp máy không rời máy chủ, ở cả màn lẫn API — trừ lát ngoại lệ có tên (HT21), nháp lọc về ô của lát.
    nhap: boONhapCoTen(nhapChoLat(lat, r.draft), so),
  }
}

/**
 * Nháp gửi ra màn của một bài: lát khai ô gắn mù thì không có; lát ngoại lệ (HT21) chỉ giữ các ô của lát; lát không khai giữ nguyên.
 * Không còn ô nào thì không có nháp.
 */
export function nhapChoLat(lat: string, draft: unknown) {
  if (!hienNhap(lat)) return null
  const nhap = nhapTuDraft(draft)
  const oLat = oCuaLat(lat)
  if (!nhap || !oLat) return nhap
  const o = Object.fromEntries(Object.entries(nhap.o).filter(([f]) => (oLat as readonly string[]).includes(f)))
  return Object.keys(o).length ? { ...nhap, o } : null
}

/** Các nhóm của lát, nhiều bài trước. Lát đời trước không có `stratum` nên trả mảng rỗng: màn dùng đó để giữ biểu mẫu chín trường. */
export async function nhomCuaLat(userId: string, lat: string, q: Q = pool): Promise<NhomCuaLat[]> {
  const { rows } = await q.query(
    `WITH n AS (
       SELECT i.item_id, i.stratum, i.ref_id, i.double_label, count(DISTINCT l.labeler_id) AS so,
              coalesce(bool_or(l.labeler_id = $1), false) AS cua_toi
       FROM eval_label_items i LEFT JOIN eval_labels l USING (item_id)
       WHERE i.lat = $2 AND i.stratum IS NOT NULL AND (i.ghep->>'trung_voi') IS NULL
       GROUP BY i.item_id, i.stratum, i.ref_id, i.double_label
     ), ten AS (
       SELECT DISTINCT ON (n.stratum) n.stratum, p.group_name
       FROM n JOIN stg_zalo_posts p ON p.post_id = n.ref_id
       WHERE p.group_name IS NOT NULL
       ORDER BY n.stratum, p.captured_at DESC
     )
     SELECT n.stratum, ten.group_name, count(*)::int AS tong,
            (count(*) FILTER (WHERE n.cua_toi))::int AS cua_toi,
            (count(*) FILTER (WHERE NOT n.cua_toi AND n.so < CASE WHEN n.double_label THEN 2 ELSE 1 END))::int AS con,
            (count(*) FILTER (WHERE n.cua_toi AND n.double_label AND n.so < 2))::int AS cho
     FROM n LEFT JOIN ten USING (stratum)
     GROUP BY n.stratum, ten.group_name
     ORDER BY tong DESC, n.stratum`,
    [userId, lat],
  )
  // Lát có khai ô gắn mù: nhóm là nhóm so sánh của máy, chỉ mang tên trung tính. `tong` không đổi khi gắn nên số phần giữ nguyên.
  const so = oCuaLat(lat) === null && rows.length > 0 ? await docSoTenBatBuoc(q) : null
  return rows.map((r, i) => ({
    unitCode: r.stratum, ten: so ? (cheChu(r.group_name ?? r.stratum, so) ?? "") : `Phần ${i + 1}`, tong: r.tong, cuaToi: r.cua_toi, conChoToi: r.con, choNguoiHai: r.cho,
  }))
}

/** Chữ bài và nhóm của một tin, để route chuẩn hoá trước khi ghi. Chỉ chữ gốc, của tin chữ đã ghép khi có: lượt một vẫn mù giá trị máy. */
export async function baiDeGhi(itemId: number, q: Q = pool): Promise<{ text: string; stratum: string | null } | null> {
  const { rows } = await q.query(
    `SELECT i.stratum, i.ghep, p.text FROM eval_label_items i
     LEFT JOIN LATERAL (SELECT text FROM stg_zalo_posts WHERE post_id = coalesce(i.ghep->>'chu_ref', i.ref_id) ORDER BY captured_at DESC LIMIT 1) p ON true
     WHERE i.item_id = $1`, [itemId])
  return rows[0] ? { text: rows[0].text ?? "", stratum: rows[0].stratum } : null
}

export type KetQuaGhi = { ok: true } | { ok: false; status: 400 | 409; error: string }

/** Lát của một bài; null khi không có bài. Route lượt hai đọc để đóng lát gắn mù (lat-khai-o-can-gan AC-5). */
export async function latCuaBai(itemId: number, q: Q = pool): Promise<string | null> {
  const { rows } = await q.query(`SELECT lat FROM eval_label_items WHERE item_id = $1`, [itemId])
  return (rows[0]?.lat as string | undefined) ?? null
}

/** 409: người này đã có nhãn ở thẻ, từ một lô họ chấp thuận. Khác câu «đã gắn tin này» để màn báo ra, không coi phần vừa sửa là đã lưu. */
export const DA_CO_NHAN_TU_LO = "Tin này vừa có nhãn từ một lô anh đã chấp thuận"
/** 409: nháp trong DB khác nháp người gắn đang thấy. Màn sang tin kế, tức chính thẻ này với nháp mới. */
export const NHAP_DA_DOI = "Nháp của tin này vừa đổi"
const giongNhap = (a: NhapMay | null, b: NhapMay | null) => {
  if (!a || !b) return a === b
  const [x, y] = [Object.entries(a.o), Object.entries(b.o)]
  return a.cachDoc === b.cachDoc && x.length === y.length && x.every(([f, v]) => f in b.o && b.o[f] === v)
}

/** Các dòng của một lượt mà lát này nhận: lát có khai ô chỉ giữ ô của nó, căn cứ và lý do rỗng. Lô nhãn máy (NB2) đi cùng luật. */
export function dongCuaLat(lat: string, rowsVao: LabelRow[], reasonVao: string | null): { ok: true; rows: LabelRow[]; reason: string | null } | { ok: false; status: 400; error: string } {
  // Lát có khai ô: chỉ ghi đúng các ô của lát, căn cứ rỗng. Lát khác không được dùng căn cứ tạm của biểu mẫu rút gọn.
  const cuaLat = oCuaLat(lat)
  if (!cuaLat && rowsVao.some((r) => r.basis === BASIS_KHONG_DOI)) return { ok: false, status: 400, error: msgHangSaiLat(lat) }
  const thieu = cuaLat?.find((f) => !rowsVao.some((r) => r.field === f))
  if (thieu) return { ok: false, status: 400, error: `Thiếu ô ${thieu}` }
  const rows = cuaLat ? rowsVao.filter((r) => cuaLat.includes(r.field)).map((r) => ({ ...r, basis: null })) : rowsVao
  return { ok: true, rows, reason: cuaLat ? null : reasonVao }
}

/** DB đã có các cột xuất xứ (migration 188) chưa. Hỏi mỗi lượt, trong giao dịch lưu: áp hay lùi 188 không cần khởi động lại app. */
async function coCotXuatXu(c: Q): Promise<boolean> {
  const { rows } = await c.query(`SELECT 1 FROM pg_attribute WHERE attrelid = to_regclass('eval_labels') AND attname = 'saved_by' AND NOT attisdropped`)
  if (!rows.length) console.warn("labels: DB chưa áp migration 188 — nhãn lưu không kèm người lưu, nấc, nguồn nháp")
  return rows.length > 0
}

/** Nháp mà màn đang hiện cho thẻ này, tính lại từ DB. Sổ tên chỉ đọc khi thẻ có nháp. */
async function nhapDangHien(c: Q, lat: string, itemId: number): Promise<NhapMay | null> {
  const { rows } = await c.query(
    `SELECT to_jsonb(i) -> 'draft' AS draft,
            EXISTS (SELECT 1 FROM eval_label_items x WHERE x.lat = i.lat AND to_jsonb(x) ->> 'stratum' IS NOT NULL AND to_jsonb(x) -> 'ghep' ->> 'trung_voi' IS NULL) AS co_nhom
     FROM eval_label_items i WHERE i.item_id = $1`, [itemId])
  const the = rows[0]
  return the.draft && manHienNhap(lat, the.co_nhom) ? boONhapCoTen(nhapChoLat(lat, the.draft), await docSoTenBatBuoc(c)) : null
}

/**
 * Ghi một lượt (đủ các trường đã chuẩn hoá, kèm lý do nếu có) trong MỘT giao dịch. Khoá dòng tin (FOR UPDATE) trước khi đếm
 * người đã gắn, nên hai người ghi cùng lúc thì người sau thấy số đã đổi → 409. `c` là client riêng (pool.connect()).
 * `nhapThay` là nháp màn đang hiện lúc bấm Lưu (null: không hiện nháp); vắng thì tin nháp trong DB. Lưu kèm ai lưu, nấc, nguồn nháp, model (NB2).
 */
export async function ghiNhan(c: Q, userId: string, lat: string, itemId: number, rowsVao: LabelRow[], reasonVao: string | null = null, nhapThay?: NhapMay | null): Promise<KetQuaGhi> {
  const loc = dongCuaLat(lat, rowsVao, reasonVao)
  if (!loc.ok) return loc
  const { rows, reason } = loc
  await c.query("BEGIN")
  try {
    const { rows: tin } = await c.query(
      `SELECT lat, double_label FROM eval_label_items WHERE item_id = $1 FOR UPDATE`, [itemId])
    if (!tin[0] || tin[0].lat !== lat) {
      await c.query("ROLLBACK")
      return { ok: false, status: 400, error: "Tin không thuộc lát" }
    }
    const { rows: da } = await c.query(
      `SELECT count(DISTINCT labeler_id)::int AS so, coalesce(bool_or(labeler_id = $2), false) AS cua_toi,
              coalesce(bool_or(labeler_id = $2 AND to_jsonb(l) ->> 'batch_id' IS NOT NULL), false) AS tu_lo
       FROM eval_labels l WHERE item_id = $1`, [itemId, userId])
    if (da[0].cua_toi) {
      await c.query("ROLLBACK")
      return { ok: false, status: 409, error: da[0].tu_lo ? DA_CO_NHAN_TU_LO : DA_GAN_CUA_TOI }
    }
    if (da[0].so >= (tin[0].double_label ? 2 : 1)) {
      await c.query("ROLLBACK")
      return { ok: false, status: 409, error: "Tin này vừa có người gắn" }
    }
    const coCot = await coCotXuatXu(c)
    const nhap = coCot ? await nhapDangHien(c, lat, itemId) : null
    if (coCot && nhapThay !== undefined && !giongNhap(nhapThay, nhap)) {
      await c.query("ROLLBACK")
      return { ok: false, status: 409, error: NHAP_DA_DOI }
    }
    for (const r of rows) {
      await c.query(
        `INSERT INTO eval_labels (item_id, labeler_id, field, value, not_stated, basis) VALUES ($1, $2, $3, $4, $5, $6)`,
        [itemId, userId, r.field, r.value, r.not_stated, r.basis])
    }
    if (coCot) {
      const { model, promptVersion } = nhap ? tachKhoaNhap(nhap.cachDoc) : { model: null, promptVersion: null }
      await c.query(
        `UPDATE eval_labels SET saved_by = 'human', provenance_basis = 'at_save', reviewed_by = labeler_id, reviewed_at = labeled_at,
                autonomy_level = $3, draft_source = $4, model = $5, prompt_version = $6
         WHERE item_id = $1 AND labeler_id = $2`,
        [itemId, userId, nhap ? 1 : 0, nhap?.cachDoc ?? null, model, promptVersion])
    }
    if (reason) {
      await c.query(`INSERT INTO eval_label_reasons (item_id, labeler_id, reason) VALUES ($1, $2, $3)`, [itemId, userId, reason])
    }
    await c.query("COMMIT")
    return { ok: true }
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {})
    throw e
  }
}

export async function tienDo(userId: string, lat: string, q: Q = pool, nhom: string | null = null): Promise<TienDo> {
  const { rows } = await q.query(
    `WITH n AS (
       SELECT i.item_id, i.double_label, count(DISTINCT l.labeler_id) AS so, coalesce(bool_or(l.labeler_id = $1), false) AS cua_toi
       FROM eval_label_items i LEFT JOIN eval_labels l USING (item_id)
       WHERE i.lat = $2 AND (i.ghep->>'trung_voi') IS NULL AND ($3::text IS NULL OR i.stratum = $3) GROUP BY i.item_id, i.double_label)
     SELECT count(*)::int AS tong,
            (count(*) FILTER (WHERE cua_toi))::int AS cua_toi,
            (count(*) FILTER (WHERE NOT cua_toi AND so < CASE WHEN double_label THEN 2 ELSE 1 END))::int AS con,
            (count(*) FILTER (WHERE double_label AND so >= 2))::int AS trung_du,
            (count(*) FILTER (WHERE double_label))::int AS trung_tong
     FROM n`,
    [userId, lat, nhom],
  )
  const r = rows[0]
  return { tong: r.tong, cuaToi: r.cua_toi, conChoToi: r.con, trungDu: r.trung_du, trungTong: r.trung_tong }
}

export async function dongThuan(lat: string, q: Q = pool): Promise<DongThuanTruong[]> {
  const { rows } = await q.query(
    `SELECT field, cap_du, khop, ti_le::float8 AS ti_le FROM eval_label_agreement WHERE lat = $1`, [lat])
  return rows.map((r) => ({ field: r.field, capDu: r.cap_du, khop: r.khop, tiLe: r.ti_le }))
}
