/**
 * Lớp chờ của nhãn máy (NB2 xuat-xu-nhan-lop-cho): máy nộp một lô, người chấp thuận thì lô mới thành nhãn. Nhãn còn chờ nằm ở `eval_label_pending`, ngoài
 * `eval_labels`, nên các chỗ đọc nhãn không phải biết tới nó. Chỉ ở máy thu. Mọi việc khoá dòng lô trước, thẻ sau, thẻ theo mã tăng dần.
 * Bản chờ còn nguyên sau khi chấp thuận, trả hay rút: nhãn đã rút dựng lại được từ đó.
 */
import { createHash } from "node:crypto"
import type { PoolClient } from "pg"

import { ghiAuditTrong } from "./audit"
import { LEVEL_2_CELLS } from "./autonomy-levels"
import { chuanHoaLuot, LABEL_FIELDS, LABEL_FIELDS_NHOM, luotRutGon, oCuaLat, type LabelField, type LabelRow, type RawLabels } from "./labels-normalize"
import { baiDeGhi, dongCuaLat, latCuaBai } from "./labels-queries"
import { kiemDanhMuc } from "./labels-s08"

type Q = Pick<PoolClient, "query">
export type TrangThaiLo = "pending" | "approved" | "returned" | "withdrawn"
const TEN_TRANG_THAI: Record<TrangThaiLo, string> = { pending: "đang chờ", approved: "đã chấp thuận", returned: "đã trả", withdrawn: "đã rút" }
const MA_LO_RE = /^[a-z0-9][a-z0-9-]{2,63}$/
const LAT_RE = /^[a-z0-9-]+$/

/** Một lô như tệp nộp mang. Lát có khai ô thì `values` chỉ mang ô của lát; lát khác mang đủ ô như biểu mẫu. */
export type LoVao = {
  batch_id: string
  lat: string
  model: string
  prompt_version: string
  autonomy_level: number
  items: { item_id: number; values: RawLabels; reason?: string }[]
}
export type KetQuaNop = { ok: true; added: number; status: TrangThaiLo } | { ok: false; errors: string[] }
type The = { itemId: number; rows: LabelRow[]; reason: string | null }

/** Lỗi ở phần đầu của lô, chưa đụng DB. */
function loiDauLo(v: LoVao): string[] {
  const loi: string[] = []
  const chu = (x: unknown) => typeof x === "string" && x.trim() !== ""
  if (!chu(v.batch_id)) loi.push("Thiếu batch_id (mã lô)")
  else if (!MA_LO_RE.test(v.batch_id)) loi.push("batch_id chỉ gồm chữ thường, số, gạch nối, 3 đến 64 ký tự")
  if (!chu(v.lat) || !LAT_RE.test(v.lat)) loi.push("Thiếu lat hoặc lat không hợp lệ")
  if (!chu(v.model)) loi.push("Thiếu model")
  if (!chu(v.prompt_version)) loi.push("Thiếu prompt_version (phiên bản lời nhắc)")
  if (v.autonomy_level === undefined || v.autonomy_level === null) loi.push("Thiếu autonomy_level (nấc)")
  else if (v.autonomy_level !== 2) loi.push(`Lớp chờ chỉ nhận nấc 2, lô khai autonomy_level ${v.autonomy_level}`)
  if (!Array.isArray(v.items) || v.items.length === 0) return [...loi, "Lô không có thẻ nào"]
  const ma = v.items.map((t) => t?.item_id)
  for (const m of new Set(ma)) {
    if (!Number.isInteger(m) || m <= 0) loi.push(`Mã thẻ không hợp lệ: ${m}`)
    else if (ma.filter((x) => x === m).length > 1) loi.push(`Thẻ ${m}: có hai lần trong lô`)
  }
  return loi
}

/** Một thẻ qua đúng bộ kiểm của màn gắn nhãn, rồi đúng ô mà lát nhận, rồi danh sách ô đã ký nấc 2. */
async function kiemThe(c: Q, lat: string, t: LoVao["items"][number]): Promise<The | string> {
  const sai = (loi: Partial<Record<string, string>>) => `Thẻ ${t.item_id}: ${Object.entries(loi).map(([f, m]) => `${f} — ${m}`).join("; ")}`
  if ((await latCuaBai(t.item_id, c)) !== lat) return `Thẻ ${t.item_id}: không thuộc lát ${lat}`
  const { rows: [an] } = await c.query(`SELECT ghep ->> 'trung_voi' AS trung_voi FROM eval_label_items WHERE item_id = $1`, [t.item_id])
  if (an.trung_voi) return `Thẻ ${t.item_id}: trùng tin với thẻ khác, đang ẩn khỏi màn`
  const bai = await baiDeGhi(t.item_id, c)
  const oLat = oCuaLat(lat)
  const nhan: readonly string[] = oLat ?? (bai?.stratum ? LABEL_FIELDS_NHOM : LABEL_FIELDS)
  const la = Object.keys(t.values ?? {}).filter((f) => !nhan.includes(f))
  if (la.length) return `Thẻ ${t.item_id}: lát ${lat} không nhận ô ${la.join(", ")}`
  const raw = oLat
    ? luotRutGon(lat, Object.fromEntries(Object.entries(t.values ?? {}).map(([f, o]) => [f, { value: String(o?.value ?? ""), unknown: o?.not_stated === true }])) as Partial<Record<LabelField, { value: string; unknown: boolean }>>)
    : t.values
  const chuan = chuanHoaLuot(raw, bai?.stratum ? { text: bai.text, reason: t.reason } : undefined)
  if (!chuan.ok) return sai(chuan.loi)
  const loc = dongCuaLat(lat, chuan.rows, chuan.reason)
  if (!loc.ok) return `Thẻ ${t.item_id}: ${loc.error}`
  const loiCdt = await kiemDanhMuc(loc.rows, c)
  if (Object.keys(loiCdt).length) return sai(loiCdt)
  const chuaKy = loc.rows.filter((r) => !LEVEL_2_CELLS.some((o) => o.lat === lat && o.field === r.field)).map((r) => r.field)
  if (chuaKy.length) return `Thẻ ${t.item_id}: ô chưa được ký nấc 2 ở lát ${lat}: ${chuaKy.join(", ")}`
  return { itemId: t.item_id, rows: loc.rows, reason: loc.reason }
}

/** Băm nội dung đã chuẩn hoá, không phụ thuộc thứ tự thẻ hay ô trong tệp. */
const bamLo = (v: LoVao, the: The[]) =>
  createHash("sha256").update(JSON.stringify([v.lat, v.model, v.prompt_version, v.autonomy_level,
    the.map((t) => [t.itemId, t.rows.map((r) => [r.field, r.value, r.not_stated, r.basis]).sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1)), t.reason])])).digest("hex")

/** Chạy trong một giao dịch: `ok` thì COMMIT, không thì ROLLBACK. */
async function giaoDich<T extends { ok: boolean }>(c: Q, viec: () => Promise<T>): Promise<T> {
  await c.query("BEGIN")
  try {
    const kq = await viec()
    await c.query(kq.ok ? "COMMIT" : "ROLLBACK")
    return kq
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {})
    throw e
  }
}
const khoaThe = (c: Q, itemId: number) => c.query(`SELECT double_label, ghep ->> 'trung_voi' AS trung_voi FROM eval_label_items WHERE item_id = $1 FOR UPDATE`, [itemId])

/**
 * Nộp một lô vào lớp chờ. Một chỗ sai thì cả lô bị từ chối, không ghi dòng nào. Nộp lại y hệt thì không thêm dòng, trả trạng thái hiện tại của lô.
 * `danhTinh` là tên khoá máy đã qua cổng: lô mới vào kèm đúng một dòng sổ kiểm toán mang tên ấy, cùng giao dịch, nên sổ ghi hỏng thì lô không vào.
 */
export async function nopLo(c: Q, vao: LoVao, danhTinh: string): Promise<KetQuaNop> {
  const dau = loiDauLo(vao)
  if (dau.length) return { ok: false, errors: dau }
  return giaoDich<KetQuaNop>(c, async () => {
    const kiem: (The | string)[] = []
    for (const t of [...vao.items].sort((a, b) => a.item_id - b.item_id)) kiem.push(await kiemThe(c, vao.lat, t))
    const errors = kiem.filter((k): k is string => typeof k === "string")
    if (errors.length) return { ok: false, errors }
    const the = kiem as The[]
    const bam = bamLo(vao, the)
    const them = await c.query(
      `INSERT INTO eval_label_batches (batch_id, lat, model, prompt_version, autonomy_level, content_sha256) VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT DO NOTHING`,
      [vao.batch_id, vao.lat, vao.model, vao.prompt_version, vao.autonomy_level, bam])
    if (!them.rowCount) {
      const { rows: [cu] } = await c.query(`SELECT content_sha256, status FROM eval_label_batches WHERE batch_id = $1`, [vao.batch_id])
      return cu.content_sha256 === bam ? { ok: true, added: 0, status: cu.status } : { ok: false, errors: [`Lô ${vao.batch_id} đã có với nội dung khác`] }
    }
    for (const t of the) await khoaThe(c, t.itemId)
    const { rows: ban } = await c.query(
      `SELECT DISTINCT p.item_id::int AS item_id, p.batch_id FROM eval_label_pending p JOIN eval_label_batches b USING (batch_id)
        WHERE b.status = 'pending' AND p.item_id = ANY ($1) ORDER BY 1`, [the.map((t) => t.itemId)])
    if (ban.length) return { ok: false, errors: ban.map((b) => `Thẻ ${b.item_id}: đang ở lô chờ ${b.batch_id}`) }
    for (const t of the) {
      for (const r of t.rows) {
        await c.query(`INSERT INTO eval_label_pending (batch_id, item_id, field, value, not_stated, basis) VALUES ($1, $2, $3, $4, $5, $6)`,
          [vao.batch_id, t.itemId, r.field, r.value, r.not_stated, r.basis])
      }
      if (t.reason) await c.query(`INSERT INTO eval_label_pending_reasons (batch_id, item_id, reason) VALUES ($1, $2, $3)`, [vao.batch_id, t.itemId, t.reason])
    }
    await ghiAuditTrong(c as PoolClient, `machine:${danhTinh}`, "label.batch_submit", { batch_id: vao.batch_id, lat: vao.lat, model: vao.model, prompt_version: vao.prompt_version, items: the.length })
    return { ok: true, added: the.length, status: "pending" }
  })
}

export type KetQuaLo =
  | { ok: true; labeled?: number[]; skipped?: number[]; removed?: number }
  | { ok: false; status: 404 | 409; error: string }

type DongLo = { model: string; prompt_version: string; autonomy_level: number }
/** Khoá dòng lô, đòi đúng trạng thái, rồi làm việc của lô trong cùng giao dịch. */
const voiLo = (c: Q, batchId: string, can: TrangThaiLo, viec: (lo: DongLo) => Promise<KetQuaLo>) =>
  giaoDich<KetQuaLo>(c, async () => {
    const { rows: [lo] } = await c.query(`SELECT status, model, prompt_version, autonomy_level FROM eval_label_batches WHERE batch_id = $1 FOR UPDATE`, [batchId])
    if (!lo) return { ok: false, status: 404, error: "Không có lô này" }
    if (lo.status !== can) return { ok: false, status: 409, error: `Lô ${TEN_TRANG_THAI[lo.status as TrangThaiLo]}, việc này cần lô ${TEN_TRANG_THAI[can]}` }
    return viec(lo)
  })

/**
 * Chấp thuận: mọi ô của lô thành nhãn mang tên người chấp thuận. Thẻ đã đủ người gắn, hay chính người này đã gắn, thì giữ nhãn đang có; thẻ vừa bị ẩn vì trùng tin thì không
 * nhận nhãn. Cả hai nêu mã ở `skipped`.
 */
export const chapThuanLo = (c: Q, userId: string, batchId: string) =>
  voiLo(c, batchId, "pending", async (lo) => {
    const { rows: the } = await c.query(`SELECT DISTINCT item_id::int AS id FROM eval_label_pending WHERE batch_id = $1 ORDER BY 1`, [batchId])
    const labeled: number[] = [], skipped: number[] = []
    for (const { id } of the) {
      const { rows: [tin] } = await khoaThe(c, id)
      const { rows: [da] } = await c.query(
        `SELECT count(DISTINCT labeler_id)::int AS so, coalesce(bool_or(labeler_id = $2), false) AS cua_toi FROM eval_labels WHERE item_id = $1`, [id, userId])
      if (tin.trung_voi || da.cua_toi || da.so >= (tin.double_label ? 2 : 1)) {
        skipped.push(id)
        continue
      }
      await c.query(
        `INSERT INTO eval_labels (item_id, labeler_id, field, value, not_stated, basis, saved_by, model, prompt_version, autonomy_level, reviewed_at, reviewed_by, batch_id, provenance_basis)
         SELECT item_id, $3, field, value, not_stated, basis, 'machine', $4, $5, $6, now(), $3, batch_id, 'at_save' FROM eval_label_pending WHERE batch_id = $1 AND item_id = $2`,
        [batchId, id, userId, lo.model, lo.prompt_version, lo.autonomy_level])
      await c.query(
        `INSERT INTO eval_label_reasons (item_id, labeler_id, reason) SELECT item_id, $3, reason FROM eval_label_pending_reasons WHERE batch_id = $1 AND item_id = $2`, [batchId, id, userId])
      labeled.push(id)
    }
    await c.query(`UPDATE eval_label_batches SET status = 'approved', decided_by = $2, decided_at = now() WHERE batch_id = $1`, [batchId, userId])
    return { ok: true, labeled, skipped }
  })

/** Trả lô đang chờ: lô không bao giờ thành nhãn. */
export const traLo = (c: Q, userId: string, batchId: string) =>
  voiLo(c, batchId, "pending", async () => {
    await c.query(`UPDATE eval_label_batches SET status = 'returned', decided_by = $2, decided_at = now() WHERE batch_id = $1`, [batchId, userId])
    return { ok: true }
  })

/** Rút lô đã chấp thuận: đúng các nhãn mang mã lô rời bảng nhãn, cùng lý do của đúng các cặp (thẻ, người) ấy. */
export const rutLo = (c: Q, userId: string, batchId: string) =>
  voiLo(c, batchId, "approved", async () => {
    await c.query(`SELECT 1 FROM eval_label_items WHERE item_id IN (SELECT item_id FROM eval_label_pending WHERE batch_id = $1) ORDER BY item_id FOR UPDATE`, [batchId])
    const { rows: bo } = await c.query(`DELETE FROM eval_labels WHERE batch_id = $1 RETURNING item_id, labeler_id`, [batchId])
    await c.query(
      `DELETE FROM eval_label_reasons r USING unnest($1::bigint[], $2::text[]) AS x(item_id, labeler_id) WHERE r.item_id = x.item_id AND r.labeler_id = x.labeler_id`,
      [bo.map((b) => b.item_id), bo.map((b) => b.labeler_id)])
    await c.query(`UPDATE eval_label_batches SET status = 'withdrawn', withdrawn_by = $2, withdrawn_at = now() WHERE batch_id = $1`, [batchId, userId])
    return { ok: true, removed: bo.length }
  })
