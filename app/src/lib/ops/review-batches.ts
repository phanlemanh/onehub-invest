/**
 * Máy chủ của lô bổ sung tin (NB5 chap-thuan-lo-bo-sung-tin): mở lô, rút mẫu, trộn thẻ cài, tự đếm, chấp thuận, rút. Chỉ ở máy thu. Điều kiện vào lô và hai
 * việc ghi nằm ở migration 195. Mọi hàm chạy trong giao dịch của người gọi, mỗi thao tác ghi một dòng nhật ký cùng giao dịch.
 * Trước khi chốt, không phản hồi nào phân biệt được thẻ cài với dòng thật.
 */
import { randomBytes, randomInt } from "node:crypto"
import type { PoolClient } from "pg"

import { ghiAuditTrong } from "../audit"
import { cellOpen, REVIEW_LEVEL_2_CELLS, type CellClosedReason, type ReviewMeasurement } from "../autonomy-levels"
import { ENRICH_FIELD as O } from "../vocab.generated"
import giaoKem from "./bathrooms-measurement.json"
import { batchVerdict, PAGE_SIZE, SAMPLE_SIZE, seededCount, type Verdict } from "./review-batch-rules"
import { seedRow, type SeededRow } from "./the-cai-loi"

/** Người làm: mã người (cột `*_by`) và mã nhật ký. */
export type Nguoi = { id: string; actor: string }

/** Từ chối có chủ ý: route trả đúng mã và lời này. */
export class TuChoi extends Error {
  constructor(public readonly status: 400 | 404 | 409, message: string, public readonly reason?: string) { super(message) }
}

const FIELDS = [O.bathrooms, O.bedrooms, O.property_type, O.block_raw, O.street_raw] as const
export type LoField = (typeof FIELDS)[number]
const LY_DO: Record<string, string> = {
  "chua-doc": "Chưa đọc đủ hai lần",
  "bai-doi-chu": "Bài đã đổi chữ sau khi đọc",
  "bo-trong": "Hai lần đọc đều bỏ trống",
  "lech-hai-lan": "Hai lần đọc lệch nhau",
  "bac-dong-thuan": "Hai lần đọc cùng ra số khác đề xuất",
  "tin-da-co-gia-tri": "Tin đã có giá trị",
  "tin-chung-bai-da-co-gia-tri": "Tin khác của cùng bài đã có giá trị",
  "gia-tri-khac-tren-the": "Thẻ có hai giá trị khác nhau cho ô này",
  "gia-tri-khac-tin-chung-bai": "Tin khác của cùng bài được đề xuất giá trị khác",
  "tung-bi-danh-sai": "Người đã đánh sai đúng giá trị này",
  "tung-o-lo-tra": "Từng ở lô bị trả",
  "tung-o-lo-rut": "Từng ở lô đã rút",
  "da-soat-khong-ghi": "Ở lô đã duyệt mà không được ghi",
  "chua-ky": "Ô này chưa được duyệt theo lô",
  "chua-do": "Chờ số đo trên các bài không nêu số",
  "do-khong-dat": "Số đo trên các bài không nêu số chưa đạt",
  "khac-phien-ban": "Số đo thuộc bản đọc khác",
  "rut-do-sai": "Đã đóng vì một lô bị rút do sai",
  "da-quyet": "Đề xuất đã được quyết",
  "da-gop": "Tin đã gộp vào tin khác",
  "tin-da-nghi": "Tin đã nghỉ",
  "da-doc-ban-moi": "Đã có lần đọc mới hơn",
  "da-chuyen-tin": "Đề xuất đã chuyển sang tin khác",
  "nguoi-sua-sau": "Đã có người sửa sau đó",
  "tin-chung-con-giu": "Tin chung bài còn giữ số này",
  "tin-giu-gia-tri-khac": "Tin giữ giá trị khác",
}
export const lyDoChu = (ma: string) => LY_DO[ma] ?? ma

type Batch = {
  batch_id: string; field: LoField; prompt_version: string; status: "pending" | "approved" | "returned" | "withdrawn"; round: number; sample_only: boolean
  verdict: Verdict | null; sample_size: number; seeded_count: number; wrong_count: number | null; seeded_caught: number | null; reviewed_pages: number[]; models: string[]
  opened_at: Date; closed_at: Date | null; decided_at: Date | null; withdrawn_at: Date | null
}

const khoaO = (c: PoolClient, field: string) => c.query(`SELECT pg_advisory_xact_lock(hashtext('enrichment_batch'), hashtext($1))`, [field])

/** Một lô theo mã; `khoa` giữ dòng lô tới hết giao dịch. */
async function docLo(c: PoolClient, id: string, khoa = false): Promise<Batch> {
  const { rows: [b] } = await c.query<Batch>(`SELECT * FROM enrichment_batches WHERE batch_id = $1${khoa ? " FOR UPDATE" : ""}`, [id])
  if (!b) throw new TuChoi(404, "Không có lô này")
  return b
}
/** Lô đang soát ở đúng vòng máy khách nói tới, chưa chốt. */
async function loDangSoat(c: PoolClient, id: string, round: unknown): Promise<Batch> {
  const b = await docLo(c, id, true)
  if (b.status !== "pending" || b.closed_at) throw new TuChoi(409, "Vòng soát này đã chốt. Tải lại để xem kết quả.")
  if (b.round !== round) throw new TuChoi(409, "Lô đã sang vòng soát khác. Tải lại để soát tiếp.")
  return b
}

const soDo = giaoKem as ReviewMeasurement | null
/** Ô có mở được lô không, xét ngay lúc gọi. */
async function xetO(c: PoolClient, field: string, promptVersion: string) {
  const { rows: [r] } = await c.query<{ luc: Date | null }>(
    `SELECT max(withdrawn_at) AS luc FROM enrichment_batches WHERE field = $1 AND withdraw_reason_kind = 'wrong'`, [field])
  return cellOpen(REVIEW_LEVEL_2_CELLS.find((x) => x.field === field), soDo, promptVersion, r.luc)
}

/** Khoá chung của mọi dòng nhật ký về lô. */
const chiTiet = (b: Batch) => ({
  lo: b.batch_id, field: b.field, round: b.round, sample_size: b.sample_size, seeded: b.seeded_count, wrong: b.wrong_count, caught: b.seeded_caught,
  models: b.models, prompt_version: b.prompt_version, autonomy_level: 2, opened_at: b.opened_at, closed_at: b.closed_at,
})
const ghiSo = async (c: PoolClient, nguoi: Nguoi, viec: string, id: string, them: Record<string, unknown> = {}) =>
  ghiAuditTrong(c, nguoi.actor, `review.batch.${viec}`, { ...chiTiet(await docLo(c, id)), ...them })

// ---- rút mẫu ----
type DongLo = { proposal_id: string; offer_id: string; post_ids: string[]; value: string; quote: string; basis: string }
type DongCai = { nguon: DongLo; cai: SeededRow }

function tron<T>(ds: readonly T[]): T[] {
  const a = [...ds]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const bai = (d: DongLo) => [`tin:${d.offer_id}`, ...d.post_ids]

/** `co` dòng thật và đủ thẻ cài cho cỡ ấy. Nguồn thẻ cài không chung bài với dòng nào của mẫu, của nhau, hay của vòng trước. Rỗng khi thiếu nguồn. */
function chonMau(moi: DongLo[], ngoai: DongLo[], daHien: Iterable<string>, co: number): { mau: DongLo[]; cai: DongCai[] } | null {
  const mau = moi.slice(0, co), cai: DongCai[] = [], dung = new Set([...daHien, ...mau.flatMap(bai)]), can = seededCount(co)
  for (const nguon of [...moi.slice(co), ...ngoai]) {
    if (cai.length === can) break
    if (bai(nguon).some((b) => dung.has(b))) continue
    const r = seedRow(nguon)
    if (!r) continue
    cai.push({ nguon, cai: r })
    for (const b of bai(nguon)) dung.add(b)
  }
  return cai.length === can ? { mau, cai } : null
}

/** Đề xuất đủ điều kiện của ô ở một bản đọc, kèm câu trích và căn cứ của lần đọc ấy. */
const DU_DIEU_KIEN = `
  SELECT e.proposal_id::text AS proposal_id, e.offer_id, e.post_ids, e.value, r.quote, r.basis
    FROM enrichment_batch_eligibility($1) e JOIN enrichment_shadow_reads r ON r.proposal_id = e.proposal_id AND r.prompt_version = e.prompt_version
   WHERE e.reason IS NULL AND e.prompt_version = $2 ORDER BY e.proposal_id`

/** Nguồn thẻ cài ngoài lô: giá trị hai lần đọc đã xác nhận trên bài chưa đổi chữ, không có dấu hiệu nào cho thấy nó sai. */
const NGUON_NGOAI = `
  SELECT r.proposal_id::text AS proposal_id, ep.offer_id, o.post_ids, ep.value, r.quote, r.basis
    FROM enrichment_shadow_reads r
    JOIN enrichment_proposals ep ON ep.id = r.proposal_id AND ep.status <> 'rejected' AND assertion_value_key(ep.value) = assertion_value_key(r.proposed_value)
    JOIN sale_offer_records o ON o.offer_id = ep.offer_id
    CROSS JOIN LATERAL (SELECT s.text FROM stg_zalo_posts s WHERE s.post_id = ANY (o.post_ids) ORDER BY s.captured_at DESC NULLS LAST, s.post_id LIMIT 1) b
   WHERE r.field = $1 AND r.prompt_version = $2 AND r.outcome = 'khop' AND NOT r.proposal_id = ANY ($3::bigint[])
     AND encode(sha256(convert_to(b.text, 'UTF8')), 'hex') = r.text_sha256
     AND coalesce(CASE $1 WHEN 'bathrooms' THEN o.bathrooms::text WHEN 'bedrooms' THEN o.bedrooms::text END, ep.value) = ep.value
     AND NOT EXISTS (SELECT 1 FROM enrichment_proposals k WHERE k.offer_id = ep.offer_id AND k.field = ep.field AND k.status IN ('queued', 'applied')
                        AND assertion_value_key(k.value) <> assertion_value_key(ep.value))
     AND NOT EXISTS (SELECT 1 FROM enrichment_batch_rows x JOIN enrichment_batches l ON l.batch_id = x.batch_id AND l.field = r.field
                      WHERE (x.post_ids && o.post_ids OR x.offer_id = ep.offer_id) AND NOT x.is_seeded
                        AND (x.flagged_at IS NOT NULL OR l.status = 'returned' OR l.withdraw_reason_kind = 'wrong'))
   ORDER BY r.proposal_id`

/** Ghi mẫu và thẻ cài của một vòng, trộn đều. Dòng thật của mẫu đã có trong lô. */
async function ghiMau(c: PoolClient, id: string, round: number, chon: { mau: DongLo[]; cai: DongCai[] }) {
  const dong = tron([...chon.mau.map((d) => ({ d, cai: null as SeededRow | null })), ...chon.cai.map((x) => ({ d: x.nguon, cai: x.cai as SeededRow | null }))])
    .map((x, i) => ({ ...x, n: i + 1 }))
  await c.query(
    `UPDATE enrichment_batch_rows r SET round = $2, n = x.n FROM jsonb_to_recordset($3::jsonb) AS x(proposal_id bigint, n int)
      WHERE r.batch_id = $1 AND r.proposal_id = x.proposal_id AND NOT r.is_seeded`,
    [id, round, JSON.stringify(dong.filter((x) => !x.cai).map((x) => ({ proposal_id: x.d.proposal_id, n: x.n })))])
  await c.query(`UPDATE enrichment_batch_rows SET seed_round = $2 WHERE batch_id = $1 AND proposal_id = ANY ($3::bigint[]) AND NOT is_seeded`,
    [id, round, chon.cai.map((x) => x.nguon.proposal_id)])
  await c.query(
    `INSERT INTO enrichment_batch_rows (batch_id, proposal_id, offer_id, post_ids, value, is_seeded, round, n, shown_value, quote, basis)
     SELECT $1, x.proposal_id, x.offer_id, x.post_ids, x.value, true, $2, x.n, x.shown, x.quote, x.basis
       FROM jsonb_to_recordset($3::jsonb) AS x(proposal_id bigint, offer_id text, post_ids text[], value text, n int, shown text, quote text, basis text)`,
    [id, round, JSON.stringify(dong.filter((x) => x.cai).map((x) => ({ ...x.d, n: x.n, shown: x.cai!.shownValue, quote: x.cai!.quote, basis: x.cai!.basis })))])
}

// ---- các đường ----
export type LoMo = {
  field: LoField; promptVersion: string; count: number; closed: string | null
  batch: { batchId: string; status: "pending"; round: number; pages: number; reviewedPages: number; verdict: Verdict | null } | null
}
export type LoDaQuyet = {
  batchId: string; field: LoField; status: "approved" | "returned" | "withdrawn"; at: string; by: string | null; sample: number; wrong: number | null; seeded: number; caught: number | null
  written: number; left: number; skipped: { label: string; count: number }[]; kept: { label: string; count: number }[]
}
export type NgoaiLo = { field: LoField; reason: string; label: string; count: number }

const soTrang = (b: Pick<Batch, "sample_size" | "seeded_count">) => Math.ceil((b.sample_size + b.seeded_count) / PAGE_SIZE)

/** Các lô mở được, lô đã quyết, và mọi đề xuất chờ còn lại kèm lý do. Tổng hai phần bằng số đề xuất đang chờ. */
export async function danhSachLo(c: PoolClient): Promise<{ open: LoMo[]; decided: LoDaQuyet[]; outside: NgoaiLo[]; total: number; lastReadAt: string | null }> {
  const { rows: dem } = await c.query<{ field: LoField; prompt_version: string | null; reason: string | null; count: number }>(
    `SELECT f.field, e.prompt_version, e.reason, count(*)::int AS count FROM unnest($1::text[]) WITH ORDINALITY f(field, i) CROSS JOIN LATERAL enrichment_batch_eligibility(f.field) e
      GROUP BY f.i, f.field, e.prompt_version, e.reason ORDER BY f.i, e.reason NULLS FIRST, e.prompt_version`, [[...FIELDS]])
  const { rows: cho } = await c.query<Batch>(`SELECT * FROM enrichment_batches WHERE status = 'pending' ORDER BY opened_at, batch_id`)
  const open: LoMo[] = [], ngoai = new Map<string, NgoaiLo>()
  const raNgoai = (field: LoField, reason: string, count: number) => {
    const k = `${field}|${reason}`, cu = ngoai.get(k)
    ngoai.set(k, { field, reason, label: lyDoChu(reason), count: (cu?.count ?? 0) + count })
  }
  const loMo = async (field: LoField, promptVersion: string, count: number, b: Batch | undefined) => {
    const o = await xetO(c, field, promptVersion)
    if (!o.open && count) raNgoai(field, o.reason, count)
    if (!o.open && !b) return
    open.push({
      field, promptVersion, count: o.open ? count : 0, closed: o.open ? null : lyDoChu(o.reason),
      batch: b ? { batchId: b.batch_id, status: "pending", round: b.round, pages: soTrang(b), reviewedPages: b.reviewed_pages.length, verdict: b.verdict } : null,
    })
  }
  for (const d of dem) {
    if (d.reason !== null) raNgoai(d.field, d.reason, d.count)
    else await loMo(d.field, d.prompt_version!, d.count, cho.find((b) => b.field === d.field && b.prompt_version === d.prompt_version))
  }
  for (const b of cho) if (!open.some((o) => o.batch?.batchId === b.batch_id)) await loMo(b.field, b.prompt_version, 0, b)
  const { rows: xong } = await c.query(
    `SELECT b.*, u.email AS ten, coalesce(b.withdrawn_at, b.decided_at) AS luc, d.written, d.left_n, d.skipped, d.kept
       FROM enrichment_batches b LEFT JOIN users u ON u.id = coalesce(b.withdrawn_by, b.decided_by)
       CROSS JOIN LATERAL (
         SELECT count(*) FILTER (WHERE r.result IN ('fact', 'model'))::int AS written, count(*) FILTER (WHERE r.result IN ('wrong', 'left'))::int AS left_n,
                (SELECT coalesce(jsonb_object_agg(s.k, s.n), '{}') FROM (SELECT result_reason AS k, count(*) AS n FROM enrichment_batch_rows WHERE batch_id = b.batch_id AND result = 'skipped' GROUP BY 1) s) AS skipped,
                (SELECT coalesce(jsonb_object_agg(s.k, s.n), '{}') FROM (SELECT kept_reason AS k, count(*) AS n FROM enrichment_batch_rows WHERE batch_id = b.batch_id AND kept_reason IS NOT NULL GROUP BY 1) s) AS kept
           FROM enrichment_batch_rows r WHERE r.batch_id = b.batch_id AND NOT r.is_seeded) d
      WHERE b.status = 'approved' OR b.batch_id IN (SELECT x.batch_id FROM enrichment_batches x WHERE x.status IN ('returned', 'withdrawn') ORDER BY coalesce(x.withdrawn_at, x.decided_at) DESC, x.batch_id LIMIT 20)
      ORDER BY luc DESC, b.batch_id`) // lô đã chấp thuận luôn hiện: nút rút nằm ở đó
  const { rows: [doc] } = await c.query<{ luc: Date | null }>(`SELECT max(read_at) AS luc FROM enrichment_shadow_reads`)
  const kem = (o: Record<string, number>) => Object.entries(o).map(([k, count]) => ({ label: lyDoChu(k), count })).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "vi"))
  return {
    open,
    decided: xong.map((b) => ({
      batchId: b.batch_id, field: b.field, status: b.status, at: b.luc.toISOString(), by: b.ten, sample: b.sample_size, wrong: b.wrong_count, seeded: b.seeded_count, caught: b.seeded_caught,
      written: b.written, left: b.left_n, skipped: kem(b.skipped), kept: kem(b.kept),
    })),
    outside: [...ngoai.values()],
    total: dem.reduce((n, d) => n + d.count, 0),
    lastReadAt: doc.luc?.toISOString() ?? null,
  }
}

/** Mở lô: chốt danh sách đề xuất, rút mẫu, trộn thẻ cài, ghi hết rồi mới trả. Đã có lô chờ thì trả đúng lô ấy. */
export async function moLo(c: PoolClient, nguoi: Nguoi, field: unknown, promptVersion: unknown): Promise<{ batchId: string; created: boolean }> {
  if (typeof promptVersion !== "string" || !promptVersion || !FIELDS.includes(field as LoField)) throw new TuChoi(400, "Cần field và promptVersion")
  await khoaO(c, field as LoField)
  const { rows: [cu] } = await c.query(`SELECT batch_id FROM enrichment_batches WHERE field = $1 AND prompt_version = $2 AND status = 'pending'`, [field, promptVersion])
  if (cu) return { batchId: cu.batch_id, created: false }
  const o = await xetO(c, field as LoField, promptVersion)
  if (!o.open) throw new TuChoi(409, lyDoChu(o.reason), o.reason satisfies CellClosedReason)
  const moi = tron((await c.query<DongLo>(DU_DIEU_KIEN, [field, promptVersion])).rows)
  if (!moi.length) throw new TuChoi(409, "Không còn đề xuất nào đủ điều kiện vào lô", "rong")
  const co = Math.min(SAMPLE_SIZE, moi.length)
  const ngoai = tron((await c.query<DongLo>(NGUON_NGOAI, [field, promptVersion, moi.map((d) => d.proposal_id)])).rows)
  const chon = chonMau(moi, ngoai, [], co)
  if (!chon) throw new TuChoi(409, "Chưa đủ dòng để trộn thẻ cài lỗi, nên chưa soát theo lô được. Duyệt từng thẻ.", "khong-nguon")
  const batchId = `${field === "bathrooms" ? "wc" : "pn"}-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(3).toString("hex")}`
  await c.query(
    `INSERT INTO enrichment_batches (batch_id, field, prompt_version, sample_size, seeded_count, opened_by, models)
     SELECT $1, $2, $3, $4, $5, $6, coalesce(array_agg(DISTINCT m ORDER BY m), '{}') FROM enrichment_shadow_reads r CROSS JOIN LATERAL unnest(ARRAY[r.model_1, r.model_2]) m
      WHERE r.prompt_version = $3 AND r.proposal_id = ANY ($7::bigint[])`,
    [batchId, field, promptVersion, co, chon.cai.length, nguoi.id, moi.map((d) => d.proposal_id)])
  await c.query(
    `INSERT INTO enrichment_batch_rows (batch_id, proposal_id, offer_id, post_ids, value, shown_value, quote, basis)
     SELECT $1, x.proposal_id, x.offer_id, x.post_ids, x.value, x.value, x.quote, x.basis
       FROM jsonb_to_recordset($2::jsonb) AS x(proposal_id bigint, offer_id text, post_ids text[], value text, quote text, basis text)`, [batchId, JSON.stringify(moi)])
  await ghiMau(c, batchId, 1, chon)
  await ghiSo(c, nguoi, "open", batchId, { size: moi.length })
  return { batchId, created: true }
}

export type DongSoat = { n: number; page: number; value: string; before: string; quote: string; after: string; basis: string; flagged: boolean }
export type KetQuaSoat = { verdict: Verdict; wrong: number; seeded: number; caught: number; rows?: { n: number; kind: "wrong" | "caught" | "missed" }[]; toWrite?: { reviewed: number; unseen: number } }
export type ChiTietLo = {
  batchId: string; field: LoField; status: Batch["status"]; round: number; size: number; sample: number; total: number; sampleOnly: boolean; pages: number; reviewedPages: number[]
  rows: DongSoat[]; result?: KetQuaSoat
}
const MOT_DONG = /\s+/g
/** Đoạn bài quanh câu trích. Câu trích không còn nằm trong bài thì chỉ hiện chính nó. */
function doan(text: string | null, quote: string) {
  const t = (text ?? "").replace(MOT_DONG, " "), q = quote.replace(MOT_DONG, " ").trim(), i = q ? t.toLowerCase().indexOf(q.toLowerCase()) : -1
  if (i < 0) return { before: "", quote: q, after: "" }
  const dau = Math.max(0, i - 60), cuoi = i + q.length + 80
  return { before: (dau > 0 ? "…" : "") + t.slice(dau, i), quote: t.slice(i, i + q.length), after: t.slice(i + q.length, cuoi) + (cuoi < t.length ? "…" : "") }
}

/** Lô để soát: các dòng của vòng hiện tại theo đúng thứ tự đã ghi. Dòng nào là thẻ cài chỉ nói ra sau khi chốt, và không nói khi còn phải soát lại. */
export async function chiTietLo(c: PoolClient, id: string): Promise<ChiTietLo> {
  const b = await docLo(c, id)
  const { rows } = await c.query(
    `SELECT r.n, r.shown_value, r.quote, r.basis, r.is_seeded, r.flagged_at IS NOT NULL AS flagged, p.text
       FROM enrichment_batch_rows r LEFT JOIN LATERAL (SELECT s.text FROM stg_zalo_posts s WHERE s.post_id = ANY (r.post_ids) ORDER BY s.captured_at DESC NULLS LAST, s.post_id LIMIT 1) p ON true
      WHERE r.batch_id = $1 AND r.round = $2 ORDER BY r.n`, [id, b.round])
  const { rows: [t] } = await c.query(
    `SELECT count(*)::int AS n, count(*) FILTER (WHERE round = $2 AND flagged_at IS NULL)::int AS reviewed, count(*) FILTER (WHERE round IS DISTINCT FROM $2 AND flagged_at IS NULL)::int AS unseen
       FROM enrichment_batch_rows WHERE batch_id = $1 AND NOT is_seeded`, [id, b.round])
  const hien = b.verdict !== null && (b.verdict === "pass" || b.wrong_count! >= 3)
  return {
    batchId: b.batch_id, field: b.field, status: b.status, round: b.round, size: rows.length, sample: b.sample_size, total: t.n, sampleOnly: b.sample_only, pages: soTrang(b), reviewedPages: b.reviewed_pages,
    rows: rows.map((r) => ({ n: r.n, page: Math.ceil(r.n / PAGE_SIZE), value: r.shown_value, ...doan(r.text, r.quote), basis: r.basis, flagged: r.flagged })),
    ...(b.verdict !== null && {
      result: {
        verdict: b.verdict, wrong: b.wrong_count!, seeded: b.seeded_count, caught: b.seeded_caught!,
        ...(b.verdict === "pass" && { toWrite: { reviewed: t.reviewed, unseen: b.sample_only ? 0 : t.unseen } }),
        ...(hien && { rows: rows.filter((r) => r.flagged || (r.is_seeded && b.verdict === "pass")).map((r) => ({ n: r.n, kind: r.is_seeded ? (r.flagged ? "caught" : "missed") : "wrong" }) as const) }),
      },
    }),
  }
}

/** Chữ bài và tin của một dòng đang hiện, không kèm giá trị hay mã đề xuất. */
export async function baiCuaDong(c: PoolClient, id: string, n: number): Promise<{ text: string; offerId: string }> {
  const b = await docLo(c, id)
  const { rows: [r] } = await c.query(
    `SELECT r.offer_id, p.text FROM enrichment_batch_rows r
       LEFT JOIN LATERAL (SELECT s.text FROM stg_zalo_posts s WHERE s.post_id = ANY (r.post_ids) ORDER BY s.captured_at DESC NULLS LAST, s.post_id LIMIT 1) p ON true
      WHERE r.batch_id = $1 AND r.round = $2 AND r.n = $3`, [id, b.round, n])
  if (!r) throw new TuChoi(404, "Không có dòng này trong vòng soát")
  return { text: r.text ?? "", offerId: r.offer_id }
}

const laDsSo = (x: unknown): x is number[] => Array.isArray(x) && x.every((v) => Number.isInteger(v)) && new Set(x).size === x.length
/** Lưu dấu Sai của một trang và đánh dấu trang đã soát. `seen`: các dấu máy khách thấy lúc tải; lệch với máy chủ là có người khác vừa sửa. */
export async function luuTrang(c: PoolClient, nguoi: Nguoi, id: string, page: number, body: { round?: unknown; flagged?: unknown; seen?: unknown } | null): Promise<void> {
  if (!body || !laDsSo(body.flagged) || !laDsSo(body.seen)) throw new TuChoi(400, "Cần round, flagged và seen")
  const b = await loDangSoat(c, id, body.round)
  const { rows } = await c.query(
    `SELECT n, flagged_at IS NOT NULL AS flagged FROM enrichment_batch_rows WHERE batch_id = $1 AND round = $2 AND n > $3 AND n <= $3 + $4 ORDER BY n`, [id, b.round, (page - 1) * PAGE_SIZE, PAGE_SIZE])
  const cua = new Set(rows.map((r) => r.n)), dangCo = new Set(rows.filter((r) => r.flagged).map((r) => r.n))
  if (!rows.length || [...body.flagged, ...body.seen].some((n) => !cua.has(n))) throw new TuChoi(400, "Có dòng không thuộc trang này")
  if (dangCo.size !== body.seen.length || body.seen.some((n) => !dangCo.has(n))) throw new TuChoi(409, "Người khác vừa sửa trang này. Tải lại để soát tiếp.")
  await c.query(
    `UPDATE enrichment_batch_rows SET flagged_by = CASE WHEN n = ANY ($3::int[]) THEN $4 END, flagged_at = CASE WHEN n = ANY ($3::int[]) THEN now() END
      WHERE batch_id = $1 AND round = $2 AND n = ANY ($5::int[]) AND (flagged_at IS NOT NULL) <> (n = ANY ($3::int[]))`, [id, b.round, body.flagged, nguoi.id, [...cua]])
  await c.query(`UPDATE enrichment_batches SET reviewed_pages = ARRAY(SELECT DISTINCT p FROM unnest(reviewed_pages || $2::int) p ORDER BY p) WHERE batch_id = $1`, [id, page])
}

/** Chốt vòng soát: máy chủ tự đếm từ dấu đã lưu. */
export async function chotLo(c: PoolClient, nguoi: Nguoi, id: string, body: Record<string, unknown> | null): Promise<KetQuaSoat> {
  if (!body || Object.keys(body).some((k) => k !== "round")) throw new TuChoi(409, "Máy chủ tự đếm từ dấu đã lưu, chỉ nhận round")
  const b = await loDangSoat(c, id, body.round)
  if (b.reviewed_pages.length < soTrang(b)) throw new TuChoi(409, `Còn ${soTrang(b) - b.reviewed_pages.length} trang chưa soát`, "thieu-trang")
  const { rows: [d] } = await c.query(
    `SELECT count(*) FILTER (WHERE round = $2 AND flagged_at IS NOT NULL AND NOT is_seeded)::int AS wrong, count(*) FILTER (WHERE round = $2 AND flagged_at IS NOT NULL AND is_seeded)::int AS caught,
            count(*) FILTER (WHERE round = $2 AND is_seeded)::int AS seeded, count(*) FILTER (WHERE round IS NULL)::int AS unseen FROM enrichment_batch_rows WHERE batch_id = $1`, [id, b.round])
  const verdict = batchVerdict({ full: b.sample_only || (b.round === 1 && d.unseen === 0), wrong: d.wrong, seeded: d.seeded, caught: d.caught, round: b.round })
  await c.query(
    `UPDATE enrichment_batches SET verdict = $2, wrong_count = $3, seeded_caught = $4, closed_by = $5, closed_at = now(), status = CASE WHEN $2 = 'returned' THEN 'returned' ELSE status END,
            decided_by = CASE WHEN $2 = 'returned' THEN $5 END, decided_at = CASE WHEN $2 = 'returned' THEN now() END WHERE batch_id = $1`, [id, verdict, d.wrong, d.caught, nguoi.id])
  await ghiSo(c, nguoi, verdict === "returned" ? "return" : "close", id, { verdict })
  return (await chiTietLo(c, id)).result!
}

/** Soát lại một vòng: mẫu mới từ phần chưa lên màn, thẻ cài mới. Không còn dòng nào để soát thì lô bị trả. */
export async function soatLai(c: PoolClient, nguoi: Nguoi, id: string): Promise<{ status: "pending" | "returned" }> {
  const dau = await docLo(c, id)
  await khoaO(c, dau.field)
  const b = await docLo(c, id, true)
  if (b.status !== "pending" || b.verdict !== "again") throw new TuChoi(409, "Lô này không ở bước soát lại")
  const { rows } = await c.query<DongLo & { con: boolean; hien: boolean }>(
    `SELECT r.proposal_id::text AS proposal_id, r.offer_id, r.post_ids, r.value, r.quote, r.basis, r.round IS NOT NULL OR r.seed_round IS NOT NULL OR r.is_seeded AS hien, e.proposal_id IS NOT NULL AS con
       FROM enrichment_batch_rows r LEFT JOIN enrichment_batch_eligibility($2) e ON e.proposal_id = r.proposal_id AND e.reason IS NULL AND e.prompt_version = $3
      WHERE r.batch_id = $1 ORDER BY r.row_id`, [id, b.field, b.prompt_version])
  const daHien = rows.filter((r) => r.hien).flatMap(bai)
  const tranh = new Set(daHien)
  const moi = tron(rows.filter((r) => !r.hien && r.con && !bai(r).some((x) => tranh.has(x))))
  const ngoai = tron((await c.query<DongLo>(NGUON_NGOAI, [b.field, b.prompt_version, rows.map((r) => r.proposal_id)])).rows)
  let chon: ReturnType<typeof chonMau> = null
  for (let co = Math.min(SAMPLE_SIZE, moi.length); co > 0 && !chon; co--) chon = chonMau(moi, ngoai, daHien, co)
  if (!chon) {
    await c.query(`UPDATE enrichment_batches SET verdict = 'returned', status = 'returned', decided_by = $2, decided_at = now() WHERE batch_id = $1`, [id, nguoi.id])
    await ghiSo(c, nguoi, "return", id, { verdict: "returned", ly_do: "het-dong-de-soat-lai" })
    return { status: "returned" }
  }
  await ghiMau(c, id, 2, chon)
  await c.query(
    `UPDATE enrichment_batches SET round = 2, sample_only = $2, sample_size = $3, seeded_count = $4, verdict = NULL, wrong_count = NULL, seeded_caught = NULL, reviewed_pages = '{}', closed_by = NULL, closed_at = NULL
      WHERE batch_id = $1`, [id, chon.mau.length < SAMPLE_SIZE, chon.mau.length, chon.cai.length])
  await ghiSo(c, nguoi, "recheck", id)
  return { status: "pending" }
}

/** Chấp thuận: xét lại chữ ký của ô rồi để hàm SQL xét lại từng dòng và ghi. */
export async function chapThuanLo(c: PoolClient, nguoi: Nguoi, id: string): Promise<Record<string, unknown>> {
  const dau = await docLo(c, id)
  await khoaO(c, dau.field)
  const b = await docLo(c, id, true)
  if (b.status !== "pending" || b.verdict !== "pass") throw new TuChoi(409, "Lô chưa đạt hoặc đã được quyết")
  const o = await xetO(c, b.field, b.prompt_version)
  if (!o.open) throw new TuChoi(409, lyDoChu(o.reason), o.reason)
  const { rows: [r] } = await c.query(`SELECT approve_enrichment_batch($1, $2) AS kq`, [id, nguoi.id])
  await ghiSo(c, nguoi, "approve", id, r.kq)
  return r.kq
}

/** Rút cả lô đã chấp thuận. Gọi lần nữa thì không đổi gì, nhật ký vẫn có một dòng. */
export async function rutLo(c: PoolClient, nguoi: Nguoi, id: string, body: { kind?: unknown; note?: unknown } | null): Promise<Record<string, unknown>> {
  const note = typeof body?.note === "string" ? body.note.trim() : ""
  if ((body?.kind !== "wrong" && body?.kind !== "other") || !note || note.length > 1000) throw new TuChoi(400, "Cần kind (wrong hoặc other) và lý do 1–1.000 ký tự")
  const b = await docLo(c, id)
  if (b.status !== "approved" && b.status !== "withdrawn") throw new TuChoi(409, "Chỉ rút được lô đã chấp thuận")
  const { rows: [r] } = await c.query(`SELECT withdraw_enrichment_batch($1, $2, $3, $4) AS kq`, [id, nguoi.id, body.kind, note])
  await ghiSo(c, nguoi, "withdraw", id, { kind: body.kind, ly_do: note, ...r.kq })
  return r.kq
}
