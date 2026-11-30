// Tiêu đề chuẩn hoá và mô tả đặc trưng của một đơn vị trong sổ collection_units (ON19 `so-nhom-tieu-de-mo-ta`, migration 142).
// Ghi qua action `set-title` của route source-groups: sổ + một dòng lịch sử chỉ-thêm + một dòng ops_audit trong CÙNG giao
// dịch; `meta_version` lệch → 409 (khuôn thẻ địa chỉ nhóm, the-dia-chi-nhom.ts). Tên gốc (`original_name`) không ai ghi —
// trigger collection_units_khoa_ten_goc giữ. Tiêu đề, mô tả không được chứa tên nguồn thật (tầng A, ADR-0007). Chỉ máy thu.
import type { Pool } from "pg"

import type { User } from "./auth"
import { ghiAuditTrong } from "./audit"
import { pool } from "./db"
import { docSourceNameEntriesVoi, findSourceNames } from "./mask-source-names"
import { BAC_VAI, QUYEN_OPS, vaiHieuLuc } from "./ops-access"

export type TieuDe = { title: string | null; description: string | null }
export const TRAN_TIEU_DE = 120
export const TRAN_MO_TA = 2000

type Ket = { status: number; body: Record<string, unknown> }
const TRUONG = [
  { khoa: "title", nhan: "tiêu đề", tran: TRAN_TIEU_DE },
  { khoa: "description", nhan: "mô tả", tran: TRAN_MO_TA },
] as const

/** Đếm theo điểm mã như char_length của Postgres (chữ ngoài BMP là một ký tự, không phải hai). */
const doDai = (s: string) => Array.from(s).length

/**
 * Chuẩn hoá một trường: vắng → undefined (giữ giá trị cũ); null hay chuỗi chỉ khoảng trắng → null (xoá); còn lại cắt hai đầu
 * bằng trim() của JS — cắt cả NBSP, U+3000 mà btrim của Postgres để lại — và đưa về NFC để «trùng giá trị» so đúng chữ có dấu.
 * Xuống dòng bên trong mô tả giữ nguyên.
 */
function chuanHoa(v: unknown): { ok: true; gt: string | null | undefined } | { ok: false } {
  if (v === undefined) return { ok: true, gt: undefined }
  if (v === null) return { ok: true, gt: null }
  if (typeof v !== "string") return { ok: false }
  const s = v.normalize("NFC").trim()
  return { ok: true, gt: s === "" ? null : s }
}

/**
 * Action `set-title`: { unitCode, title?, description?, expectedVersion }. Quyền `unit.title_edit` (vai ops, không bearer)
 * kiểm ở route; hàm này đòi một người thật để ghi actor `user:<id>` — không người (bearer máy) → 401. Thứ tự: chuẩn hoá →
 * chặn tên nguồn thật → BEGIN, khoá dòng → so phiên bản → trùng thì không ghi gì → UPDATE + lịch sử + audit → COMMIT.
 */
export async function datTieuDe(
  body: Record<string, unknown>,
  getUser: () => Promise<User | null>,
  { db = pool }: { db?: Pick<Pool, "connect"> } = {},
): Promise<Ket> {
  const user = await getUser().catch(() => null)
  if (!user) return { status: 401, body: { error: "cần phiên người vận hành để sửa tiêu đề" } }
  if (BAC_VAI[vaiHieuLuc(user)] < BAC_VAI[QUYEN_OPS["unit.title_edit"].vai]) {
    return { status: 403, body: { error: "cần vai người vận hành trở lên để sửa tiêu đề" } }
  }

  const unitCode = typeof body.unitCode === "string" ? body.unitCode : ""
  const ev = body.expectedVersion
  if (!unitCode || !Number.isInteger(ev) || (ev as number) < 0) {
    return { status: 400, body: { error: "cần unitCode và expectedVersion (số nguyên ≥ 0)" } }
  }
  const expectedVersion = ev as number
  const moi: Partial<TieuDe> = {}
  for (const t of TRUONG) {
    const r = chuanHoa(body[t.khoa])
    if (!r.ok) return { status: 400, body: { error: `${t.nhan}: cần chuỗi hoặc null` } }
    if (r.gt === undefined) continue
    if (r.gt !== null && doDai(r.gt) > t.tran) return { status: 400, body: { error: `${t.nhan} quá ${t.tran} ký tự` } }
    moi[t.khoa] = r.gt
  }
  if (!("title" in moi) && !("description" in moi)) {
    return { status: 400, body: { error: "cần ít nhất title hoặc description" } }
  }

  const c = await db.connect()
  try {
    // Tầng A: chữ người gõ chứa tên nguồn thật → 400, câu lỗi chỉ nêu mã S0x (không lặp lại chữ đã gõ).
    const tenNguon = await docSourceNameEntriesVoi(c)
    for (const t of TRUONG) {
      const v = moi[t.khoa]
      if (!v || tenNguon.length === 0) continue
      const ma = [...new Set(findSourceNames(v, tenNguon).map((h) => h.code))]
      if (ma.length) {
        return { status: 400, body: { error: `${t.nhan} chứa tên nguồn thật của ${ma.join(", ")} — gọi nguồn bằng mã` } }
      }
    }

    await c.query("BEGIN")
    const { rows } = await c.query<TieuDe & { meta_version: number }>(
      `SELECT title, description, meta_version FROM collection_units WHERE unit_code = $1 FOR UPDATE`,
      [unitCode],
    )
    const cu = rows[0]
    if (!cu) {
      await c.query("ROLLBACK")
      return { status: 404, body: { error: "không có đơn vị này" } }
    }
    if (cu.meta_version !== expectedVersion) {
      await c.query("ROLLBACK")
      return {
        status: 409,
        body: {
          error: "tiêu đề đã đổi từ lúc anh mở — tải lại rồi sửa lại",
          current: { title: cu.title, description: cu.description, meta_version: cu.meta_version },
        },
      }
    }
    const truoc: TieuDe = { title: cu.title, description: cu.description }
    const sau: TieuDe = {
      title: "title" in moi ? moi.title! : cu.title,
      description: "description" in moi ? moi.description! : cu.description,
    }
    if (sau.title === truoc.title && sau.description === truoc.description) {
      await c.query("ROLLBACK")
      return { status: 200, body: { ok: true, unchanged: true, version: cu.meta_version } }
    }

    let version: number
    try {
      version = (
        await c.query<{ meta_version: number }>(
          `UPDATE collection_units SET title = $2, description = $3, meta_version = meta_version + 1, updated_at = now()
            WHERE unit_code = $1 RETURNING meta_version`,
          [unitCode, sau.title, sau.description],
        )
      ).rows[0].meta_version
    } catch (e) {
      await c.query("ROLLBACK")
      // CHECK của 142 (collection_units_title_chk / _description_chk): chữ lỗi của DB nêu tên ràng buộc, không nêu giá trị.
      if ((e as { code?: string }).code === "23514") return { status: 400, body: { error: (e as Error).message } }
      throw e
    }
    const actor = `user:${user.id}`
    await c.query(
      `INSERT INTO collection_unit_meta_history (unit_code, version, actor, before, after) VALUES ($1, $2, $3, $4::jsonb, $5::jsonb)`,
      [unitCode, version, actor, JSON.stringify(truoc), JSON.stringify(sau)],
    )
    await ghiAuditTrong(c, actor, "unit.update_meta", { thao_tac: "set-title", unit_code: unitCode, version, from: truoc, to: sau })
    await c.query("COMMIT")
    return { status: 200, body: { ok: true, version, title: sau.title, description: sau.description } }
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {})
    console.error("set-title failed:", e instanceof Error ? e.message : e)
    return { status: 500, body: { error: "không ghi được tiêu đề" } }
  } finally {
    c.release()
  }
}

/**
 * Mọi phiên bản tiêu đề, mô tả của một đơn vị, mới trước cũ — «bản trước còn đọc được». null khi không có đơn vị (route
 * trả 404); mảng rỗng nghĩa là có đơn vị nhưng chưa ai sửa.
 */
export async function docLichSuTieuDe(
  unitCode: string,
  db: Pick<Pool, "query"> = pool,
): Promise<{ version: number; actor: string; at: string; before: TieuDe; after: TieuDe }[] | null> {
  const co = await db.query(`SELECT 1 FROM collection_units WHERE unit_code = $1`, [unitCode])
  if (co.rows.length === 0) return null
  const { rows } = await db.query<{ version: number; actor: string; at: Date; before: TieuDe; after: TieuDe }>(
    `SELECT version, actor, at, before, after FROM collection_unit_meta_history WHERE unit_code = $1 ORDER BY version DESC`,
    [unitCode],
  )
  return rows.map((r) => ({ ...r, at: new Date(r.at).toISOString() }))
}
