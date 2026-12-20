import type { PoolClient } from "pg"

import { pool } from "../db"
import type { SourceNameEntry } from "../mask-source-names"
import { getSourceNameEntries } from "../source-roles"

/**
 * Nguồn tin của danh bạ Người (NG5 `danh-ba-nguoi-len-cloud`): cùng một câu đọc chạy ở máy thu và trên cloud. Máy thu có bảng bản
 * ghi tin `sale_offer_records` (gồm tin nghỉ) và view `offer_project`; cloud chỉ có bảng `sale_offers` (tin sống, sync chép view sống)
 * và bảng `offer_registry_link` (VT1: `project_node_id` có giá trị ⟺ tin gắn đúng một dự án). Ở máy thu mọi mảnh trả đúng chữ SQL
 * trước vòng NG5, nên câu đọc và kết quả không đổi; trên cloud tin nghỉ không có (vùng cần nó hiện «Chỉ ở máy thu»).
 */

type Q = Pick<PoolClient, "query">

/** `coBiDanh`: DB có quan hệ `party_aliases` (máy thu đã áp 177, hay bảng trên cloud). */
export type NguonTin = { cloud: boolean; coBiDanh: boolean }

/** Cloud = DB không có `sale_offer_records` (theo search_path của phiên). Một câu nhỏ mỗi hàm đọc. */
export async function docNguon(q: Q): Promise<NguonTin> {
  const { rows } = await q.query<{ cloud: boolean; co_bi_danh: boolean }>(
    `SELECT to_regclass('sale_offer_records') IS NULL AS cloud, to_regclass('party_aliases') IS NOT NULL AS co_bi_danh`,
  )
  return { cloud: rows[0]?.cloud === true, coBiDanh: rows[0]?.co_bi_danh === true }
}

/**
 * Bí danh của Người, dùng sau FROM/JOIN với bí danh tuỳ ý. Có `party_aliases` → đọc nó. Máy thu chưa áp 177 (khoảng giữa lúc
 * gộp mã và lúc áp migration theo ap.md, hay bản chép DB máy thu cũ dùng chấm test) → đọc bảng khung bí danh với ĐÚNG bộ lọc của
 * view 177, nên kết quả như nhau. Gỡ lối này khi mọi DB máy thu đã có 177 (Known limits của hồ sơ).
 */
export function bangBiDanh(n: NguonTin): string {
  return n.coBiDanh
    ? "party_aliases"
    : `(SELECT id, object_key, kind, value, source, first_seen, retired_at FROM registry_aliases
        WHERE object_key LIKE 'pty\\_%' AND kind IN ('ten', 'tai_khoan_nguon', 'sdt'))`
}

/** Bảng tin để nối vai → tin (khoá `<S0x>:<originating_system_key>`). */
export function bangTin(n: NguonTin): "sale_offer_records" | "sale_offers" {
  return n.cloud ? "sale_offers" : "sale_offer_records"
}

/** Vị từ «tin còn sống» trên bí danh `o`; cloud chỉ chở tin sống nên luôn đúng. */
export function tinSong(n: NguonTin, o: string): string {
  return n.cloud ? "TRUE" : `${o}.retired_at IS NULL`
}

/** Vị từ «tin đã nghỉ» trên bí danh `o`; cloud không có tin nghỉ. */
export function tinNghi(n: NguonTin, o: string): string {
  return n.cloud ? "FALSE" : `${o}.retired_at IS NOT NULL`
}

/**
 * Quan hệ dự án của tin, dùng sau FROM/JOIN với bí danh tuỳ ý: cột `offer_id`, `project_node_id`, `status` (`mot_du_an` là gắn một
 * dự án). Máy thu: view `offer_project` nguyên văn (giữ được vị từ đẩy xuống trong view). Cloud: dòng có dự án của `offer_registry_link`.
 */
export function duAnCuaTin(n: NguonTin): string {
  return n.cloud
    ? `(SELECT offer_id, project_node_id, 'mot_du_an'::text AS status FROM offer_registry_link WHERE project_node_id IS NOT NULL)`
    : "offer_project"
}

/**
 * Dấu «giá trị đã che ở sync-cloud» cho `hienBiDanh`: so bằng danh tính mảng, không phải một mục sổ. Cloud không có sổ tên nguồn
 * (tầng A, không rời máy), nên bộ che «đóng chặt» sẽ hiện «—» cho mọi tên. Bí danh trên cloud đã đi qua bộ che ở bước sync
 * (`cheBiDanhTen` đặt NULL tên mang tên nguồn, bộ che HT26 mọi ô chữ, rồi `assertNoSourceNames` dừng lượt nếu còn sót).
 */
export const CHE_O_SYNC: readonly SourceNameEntry[] = Object.freeze([])

/** Sổ cho bộ che khi hiện bí danh danh bạ Người: máy thu → sổ tên nguồn; cloud → `CHE_O_SYNC`. */
export async function soCheBiDanh(q: Q = pool): Promise<SourceNameEntry[]> {
  return (await docNguon(q)).cloud ? (CHE_O_SYNC as SourceNameEntry[]) : getSourceNameEntries()
}

/** Bảng `registry_events` (sự kiện gộp, tách, nghỉ của danh bạ) chỉ ở máy thu. */
export async function coSuKienDanhBa(q: Q): Promise<boolean> {
  const { rows } = await q.query<{ co: boolean }>(`SELECT to_regclass('registry_events') IS NOT NULL AS co`)
  return rows[0]?.co === true
}
