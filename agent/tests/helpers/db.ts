// db.ts — tiện ích test DB: mọi ca chạy trong BEGIN…ROLLBACK trên Postgres local,
// nạp lại migration 033 (+ 036, 039 của vòng enrich-hau-ky, 044 của nap-lai-khong-xoa, 045 của phat-bieu-va-phan-xu)
// trong transaction (idempotent) để test không phụ thuộc DB đã áp hay chưa. Không để lại dữ liệu.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const DB_URL =
  process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const MIGRATIONS_DIR = join(import.meta.dirname, "../../../db/migrations");
/** Đường dẫn migration nạp vào mỗi transaction test — theo thứ tự số. */
export const MIGRATIONS: string[] = [
  "033_enrichment_proposals.sql",
  "036_revert_enrichment.sql",
  "039_enrichment_proposals_retain.sql",
  "044_nap_lai_khong_xoa.sql",
  "045_phat_bieu_va_phan_xu.sql",
]
  .map((f) => join(MIGRATIONS_DIR, f))
  .filter((p) => existsSync(p));
// DB đã áp 044 (sale_offers là VIEW): bỏ cả 039 (khoá ngoại của nó trỏ BẢNG sale_offers) lẫn 044 (đã có; áp lại là DDL
// khoá độc quyền trên bảng dùng chung, dễ deadlock với phiên khác đang đọc). DB chưa áp: nạp đủ 033+036+039+044.
// Cùng lẽ với 045: đã áp thì bỏ; nhưng 033/036 nạp lại sẽ đè apply/revert bản 045 → khi có 045, nạp 045 sau cùng là
// CREATE OR REPLACE hàm (không DDL bảng nào khoá độc quyền nhờ IF NOT EXISTS đã có).
const sql = (da044: boolean, da045: boolean) =>
  MIGRATIONS.filter((p) => !(da044 && /\/(039|044)_/.test(p)))
    .map((p) => {
      const t = readFileSync(p, "utf8");
      // 045 đã áp: chỉ nạp lại phần hàm (mục 6–8), không ALTER bảng / tạo lại view
      return da045 && /\/045_/.test(p) ? t.slice(t.indexOf("-- 6. Bộ phân xử")) : t;
    }).join("\n");

// PL19: DB đã áp 059 → nạp lại 045 đè apply_enrichment/resolve_offer_fields bản 059 (observed_at bắt buộc) và dòng sổ
// field_assertions.field → nạp lại phần ấy của 059 ngay sau (dòng sổ + hàm, không DDL bảng).
const TEP_059 = join(MIGRATIONS_DIR, "059_thoi_gian_hieu_luc.sql");
const MIG_059 = existsSync(TEP_059) ? readFileSync(TEP_059, "utf8") : "";
const SAU_045_CUA_059 = MIG_059
  ? MIG_059.slice(MIG_059.indexOf("-- Sổ từ vựng (node pipeline/vocab.mjs --emit-seed, các dòng của trục/cột mới)"),
    MIG_059.indexOf("-- 6. Lịch sử giá"))
  : "";

/** Mở cổng «chưa cắt chuyển» của 045 trong giao dịch test — giá trị gieo được ghi kèm phát biểu legacy (insertOffer). */
// NB10: bảng lô ghi tạm + revert_enrichment/unit_data_level bản 129 — nạp SAU 045/059 (đè bản 045 vừa nạp lại), idempotent.
// DB bản chép chưa áp 129 vẫn chạy được mã mới của bộ làm giàu.
const TEP_129 = join(MIGRATIONS_DIR, "129_ghi_tam_lo.sql");
const MIG_129 = existsSync(TEP_129) ? readFileSync(TEP_129, "utf8") : "";

const MO_CONG = `INSERT INTO ops_audit (actor, action, detail) VALUES ('test:agent', 'phat-bieu:cat-chuyen', '{}'::jsonb)`;

/** Hạn đẩy ra cho lô có sẵn trong giao dịch test — đủ xa để không ngày chạy nào chạm tới. */
export const HAN_XA_NGAY = 3650;

/**
 * NB10: xét hạn lô ghi tạm (xet_han_ghi_tam, gọi ở đầu mọi lượt runEnrich không khô) đọc current_date. Lô THẬT trong DB lượt
 * (chép từ máy thu) mà quá hạn thì mỗi ca gọi runEnrich rút cả lô và dừng ô — 17/12: ba lô hạn 16/12, 2 289 đề xuất, khoảng
 * 12 phút mỗi ca, kết quả ca đổi theo ngày. Trong giao dịch test: lô có sẵn đang ghi chưa đo đẩy hạn ra xa, ô có sẵn về chưa
 * dừng — ca chỉ thấy lô và ô do chính nó dựng. ROLLBACK cuối withTx trả nguyên trạng; không ghi dữ liệu thật.
 */
export async function trungLapGhiTam(c: pg.Client): Promise<void> {
  const { rows: [r] } = await c.query(
    `SELECT to_regclass('public.ghi_tam_lo') IS NOT NULL AND to_regclass('public.ghi_tam_o') IS NOT NULL AS co`);
  if (!r.co) return;
  await c.query(
    `UPDATE ghi_tam_lo SET han_do_bu = current_date + $1::int
      WHERE trang_thai = 'dang-ghi' AND ket_qua_do_bu = 'chua-do' AND han_do_bu < current_date + $1::int`, [HAN_XA_NGAY]);
  await c.query(`UPDATE ghi_tam_o SET dung = false WHERE dung`);
}

export type WithTxOpts = {
  /** Chỉ cho ca chứng: chạy trong giao dịch TRƯỚC bước trung lập lô ghi tạm — giả lập dữ liệu đã nằm sẵn trong DB. */
  gieoTruoc?: (c: pg.Client) => Promise<void>;
};

export async function withTx<T>(fn: (c: pg.Client) => Promise<T>, opts: WithTxOpts = {}): Promise<T> {
  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  try {
    await c.query("BEGIN");
    // node --test chạy các tệp song song; nạp migration (CREATE OR REPLACE FUNCTION) trong
    // hai transaction cùng lúc là deadlock → mọi ca DB xếp hàng sau một advisory lock.
    await c.query("SELECT pg_advisory_xact_lock(33033)");
    const { rows } = await c.query(
      `SELECT to_regclass('sale_offer_records') IS NOT NULL AS ok, to_regclass('field_assertions') IS NOT NULL AS pb`);
    await c.query(sql(rows[0].ok, rows[0].pb));
    const { rows: [m] } = await c.query("SELECT to_regclass('history_transactional') IS NOT NULL AS co");
    if (m.co && SAU_045_CUA_059) await c.query(SAU_045_CUA_059);
    if (MIG_129) await c.query(MIG_129);
    await c.query(MO_CONG);
    if (opts.gieoTruoc) await opts.gieoTruoc(c);
    await trungLapGhiTam(c);
    return await fn(c);
  } finally {
    await c.query("ROLLBACK").catch(() => {});
    await c.end();
  }
}

export type OfferFixture = {
  offer_id: string;
  source?: string;
  property_type?: string | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  street_raw?: string | null;
  block_raw?: string | null;
  post_ids?: string[];
};

/** Gieo một tin như DB sau cắt chuyển (PL15): giá trị gieo thẳng có phát biểu legacy đỡ, nên phân xử giữ nguyên chúng. */
export async function insertOffer(c: pg.Client, o: OfferFixture): Promise<void> {
  const source = o.source ?? "S03";
  const osk = o.post_ids?.[0] ?? o.offer_id;
  await c.query(
    `INSERT INTO sale_offers (offer_id, kind, confidence, first_seen, last_seen, source,
       property_type, bedrooms, bathrooms, street_raw, block_raw, post_ids, originating_system_key)
     VALUES ($1, 'sale', 'high', now(), now(), $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      o.offer_id, source, o.property_type ?? null, o.bedrooms ?? null,
      o.bathrooms ?? null, o.street_raw ?? null, o.block_raw ?? null, o.post_ids ?? [], osk,
    ],
  );
  const legacy = Object.entries({
    property_type: o.property_type && o.property_type !== "unknown" ? o.property_type : null,
    bedrooms: o.bedrooms, bathrooms: o.bathrooms, street_raw: o.street_raw, block_raw: o.block_raw,
  }).filter(([, v]) => v !== null && v !== undefined);
  for (const [field, value] of legacy) {
    await c.query(
      `INSERT INTO field_assertions (subject_key, field, value, evidence_tier, method, method_version, evidence, observed_at)
       VALUES ($1, $2, $3, 'observed', 'legacy', '045', jsonb_build_object('note', 'gieo test', 'offer_id', $4::text), now())`,
      [`${source}:${osk}`, field, String(value), o.offer_id],
    );
  }
  await c.query(`SELECT resolve_offer_fields(ARRAY[$1])`, [o.offer_id]);
}

/** Tạo một căn (properties) gắn với offer; trả id căn. */
export async function insertProperty(c: pg.Client, offerId: string): Promise<string> {
  const { rows } = await c.query(`INSERT INTO properties DEFAULT VALUES RETURNING id::text AS id`);
  await c.query(`INSERT INTO property_offers (property_id, offer_id) VALUES ($1, $2)`, [
    rows[0].id, offerId,
  ]);
  return rows[0].id;
}

/** Chèn một đề xuất thẳng (dùng cho test hàm SQL); trả id. */
export async function insertProposal(
  c: pg.Client,
  p: { offer_id: string; field: string; value: string; source?: string; route?: string; review_id?: number | null },
): Promise<number> {
  const { rows } = await c.query(
    `INSERT INTO enrichment_proposals (run_id, offer_id, field, value, value_key, source, route, review_id)
     VALUES ('test', $1, $2, $3, lower($3), $4, $5, $6) RETURNING id`,
    [p.offer_id, p.field, p.value, p.source ?? "e2_llm", p.route ?? "review", p.review_id ?? null],
  );
  return Number(rows[0].id);
}
