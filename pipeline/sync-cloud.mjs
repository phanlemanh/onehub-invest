// sync-cloud.mjs — C4: đồng bộ outbound local → Supabase QUA HTTPS THUẦN, NGUYÊN TỬ.
//
// Bối cảnh mạng (2026-10-20): máy này KHÔNG có IPv6 (direct Supabase chết)
// và middlebox cắt TLS Postgres tới pooler (5432/6543 đều EOF). Kênh sống:
// Management API https://api.supabase.com/.../database/query (cổng 443) —
// MỘT kết nối mỗi lời gọi, thân > ~2,5MB bị 413.
//
// Cách tráo (cloud-sync-atomic, 2026-10-23 — docs/superpowers/specs/2026-10-23-cloud-sync-atomic-design.md):
//   1. đọc catalog cloud (cột, khoá chính, FK) → kế hoạch topo
//   2. đọc local trong MỘT snapshot REPEATABLE READ (pipeline có thể đang ghi)
//   3. che tên nguồn thật ở mọi ô của mọi bảng (HT26), soát MỌI bảng trước khi gửi, chặn tụt
//   4. nạp vào sync_stage.rows (migration 038 — schema riêng, anon không đọc được)
//   5. MỘT lời gọi chứa BEGIN … COMMIT: DELETE bảng thay-trọn → UPSERT bảng giữ-chỗ
//      (bảng FILL bị bảng ngoài FILL tham chiếu, vd areas ← saved_markets) → INSERT
//      → xoá dòng giữ-chỗ không còn ở local. Prod đọc thấy bản cũ tới đúng lúc COMMIT.
// KHÔNG còn TRUNCATE (TRUNCATE CASCADE areas từng xoá sạch saved_markets mỗi 15').
// Script không gửi DDL nào lên cloud; schema cloud đổi qua migration do Mạnh áp.
//
// Ranh giới dữ liệu (ADR-0007, luật Mạnh chốt 2026-10-23 — AGENTS.md luật 6): định danh
// người bán trên tin rao (tên, SĐT, ID tài khoản) là TẦNG C — công khai. Tầng A chỉ còn:
// tên nguồn thật (kể cả lẫn trong giá trị cột), hồ sơ người dùng app, user_events/
// user_profile, review_queue. Vì vậy:
//   - bảng thô/registry (source_registry, stg_*, airbnb_snapshots, raw) KHÔNG sync — chúng
//     mang tên nguồn thật (mapping S0x↔nguồn, payload gốc theo nguồn) nên là tầng A, không phải
//     vì SĐT/tên người bán; leak gate kiểm 0 dòng sau mỗi lần chạy; airdna_* lên dưới tên
//     trung tính ref_calib_*;
//   - bảng người bán chỉ gửi cột trong CLOUD_ALLOW (cột mới mặc định ở lại máy);
//   - seller_ref lên dạng «<mã S0x>:<dãy số cuối>» — giá trị gốc mang tiền tố/tên nguồn;
//   - mọi ô chữ/json/mảng của mọi bảng FILL được che bằng pipeline/lib/che-ten-nguon-gia-tri.mjs (HT26, 25/11): chữ → mã
//     S0x, URL đứng riêng → NULL, phần tử URL trong mảng bị bỏ, khoá/giá trị json → mã; tên cột (airdna_id…) giữ nguyên;
//   - payload MỌI bảng được soát ở local với tên + định danh nguồn đọc từ source_registry local (danh sách này không rời
//     máy) — trúng sau che là dừng, không gửi (fail-closed);
//   - tên, SĐT người bán của sale_offers lên cloud (Mạnh chốt 02/11, tin-rao-tren-invest); giá trị
//     mang định danh nguồn được che thành NULL ngay trong câu đọc, nên không rời máy và không
//     làm dừng lượt; bộ soát phía sau vẫn là lưới cuối. sellers.name, properties.seller_name ở lại.
//     Nhãn seller_phone_inferred (070) đi cùng; field_provenance ở lại máy, nhãn là thứ duy nhất của xuất xứ lên cloud.
// Env: ~/.oneinvest/cloud.env (chmod 600): SUPABASE_MGMT_TOKEN
import { randomBytes } from "node:crypto";
import { realpathSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";
import { BANG_NHAN_MAY_THU } from "./lib/bang-cam-cloud.mjs";
import { cheO, docJson } from "./lib/che-ten-nguon-gia-tri.mjs";
import { cheNguoiBan, FOLD_MAP, maskedSourceExpr } from "./lib/che-nguoi-ban.mjs";
import { tachDong } from "./lib/dong-json.mjs";
import {
  bienGio, bienKieu, bienSo, boDauChay, bamTuDien, chonKieu, COT_GIO_CHUNG, danhDauChay, danhDauHong, docCauHinhTep, docCotRieng, docSo, docSoRieng, ghiChan, ghiCotRieng, ghiHong, ghiSo, gioVn,
  khoaCoTrongSo, khoaVaBam, quaNhieu, soSanh, tangThuLai,
} from "./lib/so-bam-cloud.mjs";
import { nameVariants } from "./lib/mask-source-names.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import { entriesFromTokens, guardValues, tokensFromEntries } from "./lib/tier-a-guard.mjs";
import { kiemBangDay, soatDuLieu, thongDiepS16, tokenS16 } from "./lib/s16-soat.mjs";
import { ALIAS_KIND } from "./lib/vocab.generated.mjs";
import { KENH_NGUON, SQL as SQL_NGUOI, khoaBiDanh, nguoiCuoi, rutDinhDanh } from "./lib/danh-ba-nguoi.mjs";
import { demXoaTheoSo, dongChan, lenhMo, xetChan } from "./lib/chan-xoa-cloud.mjs";
import { MAU_COT_CAM, MAU_COT_CAM_RE, NHANH_COT_CAM } from "./lib/cot-cam-cloud.mjs";

export { MAU_COT_CAM, MAU_COT_CAM_RE, NHANH_COT_CAM };

const REF = "smqpqiigzulwpmrsrhci";
export const MGMT = `https://api.supabase.com/v1/projects/${REF}/database/query`;
const LOCAL_URL =
  process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

// local → cloud: bảng airdna_* đổi tên trung tính ref_calib_* (C4 SPL —
// không tên nguồn tầng A trong DB chia sẻ; app đọc qua rewriter db.ts)
export const RENAME = (t) => t.replace(/^airdna_/, "ref_calib_");
// NG5 danh-ba-nguoi-len-cloud: sáu bảng danh bạ Người lên cloud cho /ops/people (vai ops trở lên). parties đứng trước năm bảng con.
// party_aliases ở máy thu là VIEW của migration 177 (bí danh Người trên registry_aliases), trên cloud là bảng.
export const BANG_NGUOI = Object.freeze(["parties", "party_aliases", "party_roles", "party_contacts", "party_activity_stats", "party_activity_weeks"]);
/** Tệp DDL cloud của sáu bảng Người — áp sau lời riêng của Mạnh (_acceptance/danh-ba-nguoi-len-cloud/ap.md). */
export const DDL_NGUOI = "docs/ops/cloud-schema-catchup-2026-12-20-danh-ba-nguoi.sql";
/** Migration máy thu dựng view party_aliases — máy thu chưa áp thì lượt bỏ qua đúng bảng ấy với một dòng. */
export const MIGRATION_PARTY_ALIASES = "db/migrations/177_party_aliases.sql";
export const FILL = [
  "areas",
  "listings",
  "market_metrics",
  "listing_stats",
  "area_breakdowns",
  "market_asset_stats",
  "nights",
  "sale_offers",
  "sellers",
  "asset_nodes",
  "registry_buildings",
  // DN4 (173): bản chiếu danh bạ cho /v1/properties — máy thu là view, cloud là bảng; mã nguồn chỉ ở dạng HMAC.
  "registry_building_names",
  "registry_units",
  "registry_code_hashes",
  "registry_building_listing_counts",
  ...BANG_NGUOI,
  "properties",
  "property_offers",
  "area_sources",
  "dq_check_results",
  "offer_price_rank",
  "offer_area_band",   // GC3 (158): dải diện tích suy ra theo tin — máy thu là view, cloud là bảng
  "offer_registry_link",
  // DA13: hồ sơ công khai dự án (view migration 164 ở máy thu, bảng trên cloud); thông tin dự án công khai theo mục 38.
  "project_public_profiles",
  "registry_projects", // PB41 (180): sổ dự án từng công bố, kèm trạng thái và giờ đổi — máy thu là view, cloud là bảng
  "media_public", // AC1 (157): ảnh đầu công khai — khoá mờ, mã S0x, object_key .webp; không cột nào mang URL hay tên nguồn
  "airdna_markets",
  "airdna_scores",
  "airdna_market_metrics",
  "airdna_sub_monthly",
  "airdna_future_daily",
  "airdna_listings",
  "airdna_submarket_metrics",
];

// Cột loại tường minh (nguyên tắc 2026-10-21, docs/research/investment-pipeline-4-stages.md).
// sale_offers đã mở tên, SĐT theo quyết định 02/11; hai bảng dưới chưa có việc sản phẩm cần.
export const PII_EXCLUDE = {
  sellers: ["name"], // sellers: hash + aggregate lên cloud; name ở lại máy
  // 031 thêm properties.seller_name (copy từ sale_offers).
  properties: ["seller_name"],
};

// Cột mà GIÁ TRỊ mang tên miền nguồn thật (tầng A theo .claude/rules/pii-spl.md: «listing_url
// theo domain nguồn») — ở lại máy dù định danh người bán là tầng C. Hiện rỗng ở local.
export const SOURCE_EXCLUDE = {
  sale_offers: ["listing_url"],
  properties: ["photos"], // URL ảnh trỏ CDN của nguồn
};

// Cột CHO PHÉP của bảng người bán: cột local mới mặc định KHÔNG lên cloud (chặn tên nguồn
// lọt qua cột mới) — thêm vào đây là một quyết định có người duyệt.
export const CLOUD_ALLOW = {
  sale_offers: [
    "offer_id", "area_id", "kind", "price_vnd", "area_m2", "price_perm2", "bedrooms",
    "phuong_raw", "confidence", "first_seen", "last_seen", "n_reposts", "post_ids", "source",
    "price_tier", "district_raw", "seller_phone_hash", "seller_ref", "bait_gap_pct",
    "property_type", "street_raw", "block_raw", "floor_raw", "bathrooms",
    "seller_name", "seller_phone", "stories", "frontage_length", "seller_phone_inferred",
    // PL37 (hien-toa-phan-khu-nguyen-van): toà, phân khu theo tin đăng — chữ đọc từ bài nên che tên nguồn như tên người bán.
    "building_name_post", "subdivision_name_post",
    // TS1 (thuoc-tinh-nguon-s06): hướng, nội thất, pháp lý theo tin đăng — mã của trục đóng (direction_faces, furnished_level,
    // documents_available), không chữ tự do. Chỉ lên khi cloud có cột (sync gửi cột chung); DDL theo ap-cloud/ của hồ sơ.
    "direction_faces", "furnished", "documents_available",
    // CG12 huong-view-noi-that (170): cột view lọc /ops/deals — mảng mã trục, không mang tên nguồn; bằng chứng (field_provenance) ở lại
    // máy. Cloud chưa có cột (chưa áp tệp catch-up 2026-12-02-huong-view) thì sync bỏ cột kèm một dòng «lệch schema».
    "view",
    // NG5 (Plan Task 2): khoá tin tại nguồn để party_roles.subject_key (<S0x>:<khoá>) nối được sang tin trên cloud. Chỉ lên khi cloud có
    // cột (ALTER trong DDL_NGUOI); ô đi qua bộ che HT26 như mọi ô chữ.
    "originating_system_key",
  ],
  sellers: ["phone_hash", "sources", "n_ads", "first_seen", "last_seen", "flags"],
  properties: [
    "id", "geo", "area_id", "project_node", "property_type", "kind", "cluster_key",
    "n_evidence", "first_seen", "last_seen", "created_at", "resolved_by", "verification",
    "verified_by", "verified_at", "bedrooms", "bathrooms", "street", "current_price_vnd",
    "price_history", "seller_phone_hash", "features", "enrichment_log",
    "confidence", "n_sources", "stable_key",
  ],
  // NG5: sáu bảng Người — cột mới của bảng Người mặc định ở lại máy. run_id (mã lượt nội bộ) của party_roles, party_contacts ở lại.
  parties: ["party_key", "status", "merged_into", "source", "created_at"],
  party_aliases: ["id", "object_key", "kind", "value", "source", "first_seen", "retired_at"],
  party_roles: ["id", "party_key", "role", "subject_key", "evidence_tier", "method", "evidence", "observed_at", "retracted_at", "retract_reason"],
  party_contacts: ["id", "party_key", "kind", "value", "evidence_tier", "method", "rule_id", "evidence", "observed_at", "created_at",
    "retracted_at", "retract_reason"],
  // Hai bảng NG1 (migration 151): trọn cột, không cột nào khớp mẫu cấm.
  party_activity_stats: ["party_key", "source", "n_offers_active", "n_offers_unknown", "n_offers_retired", "n_sale_active", "n_rent_active",
    "n_offers_new_30d", "first_seen", "last_seen", "main_area_id", "main_area_offers", "n_areas", "main_project_node_id",
    "main_project_offers", "n_projects", "sale_price_p25", "sale_price_p50", "sale_price_p75", "rent_price_p25", "rent_price_p50",
    "rent_price_p75", "active_weeks_13", "contact_level", "potential_score", "potential_evidence", "as_of", "run_id"],
  party_activity_weeks: ["party_key", "week_start", "n_new_offers", "n_new_sale", "n_new_rent", "as_of", "run_id"],
};
// Cột KHÔNG BAO GIỜ lên cloud dù ai thêm vào CLOUD_ALLOW: xuất xứ phân xử trỏ phát biểu, trích chữ bài, quy tắc nguồn (CG12 AC-7).
export const COT_CAM_CLOUD = { sale_offers: ["field_provenance"] };
/** Cột cấm đang nằm trong danh sách cho phép, dạng «bảng.cột» — rỗng là sạch. */
export function cotCamTrongAllow(allow = CLOUD_ALLOW) {
  return Object.entries(COT_CAM_CLOUD).flatMap(([t, cam]) => cam.filter((c) => (allow[t] ?? []).includes(c)).map((c) => `${t}.${c}`));
}
if (cotCamTrongAllow().length) throw new Error(`CLOUD_ALLOW chứa cột cấm lên cloud: ${cotCamTrongAllow().join(",")}`);
for (const [t, allow] of Object.entries(CLOUD_ALLOW)) {
  const both = allow.filter((c) => [...(PII_EXCLUDE[t] ?? []), ...(SOURCE_EXCLUDE[t] ?? [])].includes(c));
  if (both.length) throw new Error(`CLOUD_ALLOW giao danh sách loại ở ${t}: ${both.join(",")}`);
}

export const CHUNK_BYTES = 1_800_000; // thân yêu cầu mỗi mẻ nạp (413 đo ở ~2,5–4MB)
export const SHRINK_MIN = 0.5; // local < 50% số dòng đang có trên cloud → dừng (local đang dựng dở)
// Bảng được co dưới ngưỡng khi một lượt dọn xác định ghi audit giải thích đúng số dòng còn lại
// (canonical-khong-tin-gia AC-10). Từ SD3 (060) sellers là view trên tin — không còn lượt dọn người bán mồ côi
// nào ghi audit `bait-gap:sellers-orphan`, nên mục sellers bỏ; cơ chế giữ cho bảng khác khai sau.
// HT64 (sync-khong-ket-vi-dai AC-2): bước dải diện tích suy ra ghi một dòng `dtsr:dai` mỗi lượt --write, detail.remaining = số dòng
// view offer_area_band sau giao dịch ghi — bảng co vì luật chặn (sự cố 11/12: 2.948 → 460) thì sync tráo thay vì dừng cả lượt.
export const SHRINK_AUDIT = { offer_area_band: "dtsr:dai" };
export const SHRINK_AUDIT_HOURS = 24;
// Action đọc theo DÒNG MỚI NHẤT và so có sai lệch: view offer_area_band đổi giữa lượt nạp ghi sổ và lượt sync đọc (nạp 15 phút một
// lần), nên đạt khi local ≥ tỉ lệ × remaining. Action không khai ở đây giữ cách cũ (một dòng bất kỳ trong cửa sổ, so bằng).
export const SHRINK_AUDIT_LECH = { "dtsr:dai": 0.9 };

/**
 * Dòng audit có giải thích được số dòng local của bảng không (bỏ qua ngưỡng SHRINK_MIN — chặn xoá tăng dần cũng dùng).
 * @returns {{ ok: boolean, reason: string }}
 */
export function soGiaiThich({ table, local, audits, now, auditMap = SHRINK_AUDIT, lech = SHRINK_AUDIT_LECH }) {
  const action = auditMap[table];
  if (!action) return { ok: false, reason: "" };
  const since = new Date(now).getTime() - SHRINK_AUDIT_HOURS * 3600_000;
  const trongCua = audits.filter((r) => r.action === action && new Date(r.at).getTime() >= since);
  const tiLe = lech[action];
  if (tiLe === undefined) {
    return trongCua.some((r) => Number(r.detail?.remaining) === local)
      ? { ok: true, reason: `tụt ${table} có audit ${action} khớp ${local} dòng` } : { ok: false, reason: "" };
  }
  // Chỉ dòng mới nhất của action — kể cả khi nó đã quá cửa sổ thì dòng cũ hơn cũng không thay được.
  const moiNhat = audits.filter((r) => r.action === action).sort((a, b) => new Date(b.at) - new Date(a.at))[0];
  if (!moiNhat || new Date(moiNhat.at).getTime() < since) return { ok: false, reason: "" };
  // Dòng thiếu số (bước dải ghi lúc thiếu view → remaining null) không giải thích được gì: Number(null) = 0 sẽ cho qua mọi local.
  const tho = moiNhat.detail?.remaining;
  const remaining = tho === null || tho === undefined || tho === "" ? NaN : Number(tho);
  if (!(remaining >= 0) || local < tiLe * remaining) return { ok: false, reason: "" };
  const at = new Date(moiNhat.at).toISOString();
  return { ok: true, reason: `tụt ${table} có sổ ${action} mới nhất (${at}, remaining ${remaining}) — local ${local} ≥ ${tiLe * 100}%` };
}

/**
 * Quyết định chặn tụt cho một bảng. Co dưới SHRINK_MIN chỉ được qua khi bảng có trong
 * SHRINK_AUDIT và có dòng audit trong SHRINK_AUDIT_HOURS mà detail.remaining = số dòng gửi.
 * @param {{ table: string, local: number, cloud: number, audits: { action: string, at: Date|string, detail: any }[], now: Date|string, auditMap?: Record<string, string> }} a
 * @returns {{ ok: boolean, reason: string }}
 */
export function shrinkVerdict({ table, local, cloud, audits, now, auditMap = SHRINK_AUDIT, lech = SHRINK_AUDIT_LECH }) {
  if (!(cloud > 0) || local >= SHRINK_MIN * cloud) return { ok: true, reason: "" };
  const g = soGiaiThich({ table, local, audits, now, auditMap, lech });
  if (g.ok) return g;
  return {
    ok: false,
    reason: `local tụt ${table}: ${local} < ${SHRINK_MIN * 100}% của ${cloud} dòng trên cloud — local đang dựng dở? không tráo`,
  };
}
/**
 * Dòng audit giải thích bảng co (HT64: tách từ thân lượt để đo được). Đọc trong cùng snapshot với số dòng; DB không có ops_audit
 * (DB mô phỏng) → [] → không miễn trừ nào. Lấy mọi dòng trong cửa sổ, kể cả action đọc theo dòng mới nhất: dòng mới nhất quá cửa sổ
 * thì soGiaiThich không có dòng nào để dùng, đúng nghĩa «dòng cũ không thay được dòng mới».
 */
export async function docSoCo(local) {
  if (!(await local.query("SELECT to_regclass('public.ops_audit') IS NOT NULL AS ok")).rows[0].ok) return [];
  const { rows } = await local.query(
    `SELECT action, at, detail FROM ops_audit
     WHERE action = ANY($1) AND at > transaction_timestamp() - make_interval(hours => $2)`,
    [Object.values(SHRINK_AUDIT), SHRINK_AUDIT_HOURS],
  );
  return rows;
}

/**
 * HT10 AC-7 (M5.MSA S4 vòng 1 #5): lượt tăng dần dừng khi số khoá XOÁ của một bảng vượt 50 % số dòng sổ của bảng đó — tổng dòng hai
 * phía không thấy được (4 tin nghỉ + 4 tin mới: xoá 67 % mà tổng không tụt). HT64 AC-3: bảng có trong SHRINK_AUDIT mà dòng sổ giải
 * thích được số dòng local (soGiaiThich) thì đi tiếp. Trả các lý do đã miễn (để in cảnh báo); không miễn được thì ném PhaseError.
 */
export function chanXoaTangDan({ bangSo, so, counts, audits, now }) {
  const daMien = [];
  for (const [t, b] of bangSo) {
    const nSo = so.bang.get(t)?.size ?? 0;
    if (!(nSo > 0 && b.xoa.length > SHRINK_MIN * nSo)) continue;
    const g = soGiaiThich({ table: t, local: counts[t] ?? 0, audits, now });
    if (g.ok) {
      daMien.push(`xoá ${t}: ${b.xoa.length} khoá > ${SHRINK_MIN * 100}% của ${nSo} dòng sổ — ${g.reason}`);
      continue;
    }
    throw new PhaseError("shrink", `xoá ${t}: ${b.xoa.length} khoá > ${SHRINK_MIN * 100}% của ${nSo} dòng sổ — không tráo (CLOUD_SYNC_KIEU=tron để chạy trọn có soát audit)`);
  }
  return daMien;
}
// sellers-view-len-cloud: bảng đích cloud phải là bảng thường — tráo bảng xoá rồi chèn vào public.<t>, view/materialized
// view/bảng ngoại không nhận được (060 làm sellers máy thu thành view; cloud giữ bảng, sync đổ từ view).
export const KIEU_DICH_CHO_QUA = ["r", "p"];
export const CATCHUP_060 = "docs/ops/cloud-schema-catchup-2026-10-31-060.sql";
export const kieuBangSql = (names) => `SELECT c.relname AS t, c.relkind::text AS kind
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relname = ANY(ARRAY[${names.map(lit).join(",")}])`;
/** Tên bảng đích có kiểu ngoài KIEU_DICH_CHO_QUA. Bảng vắng không xét ở đây — «cloud thiếu bảng» bắt. */
export const dichKhongPhaiBang = (rows) => rows.filter((r) => !KIEU_DICH_CHO_QUA.includes(r.kind)).map((r) => r.t);
/** Cột khoá người bán (`*phone_hash`) lên cloud ở bảng ngoài FILL — khoá ở đó không đổi cùng lượt tráo, thành mồ côi. */
export function khoaNguoiBanNgoaiFill(allow = CLOUD_ALLOW, fill = FILL) {
  return Object.entries(allow).flatMap(([t, cols]) =>
    fill.includes(t) ? [] : cols.filter((c) => /phone_hash$/.test(c)).map((c) => `${t}.${c}`),
  );
}

export const STALE_STAGE_HOURS = 2; // staging của lượt chết quá ngần này thì dọn
export const ADVISORY_KEY = 74210231; // hai lượt tráo chồng nhau xếp hàng
export const SELLER_REF_RE = "^S0[1-9]:[0-9]+$";
const STAGE_PARALLEL = 3;

// seller_ref gốc mang tiền tố nguồn (vd «ct:<id>», «author-<id>», hằng tên nguồn) →
// cloud chỉ nhận mã S0x của dòng + dãy số cuối; không có số → NULL.
const SELLER_REF_EXPR = `CASE WHEN substring("seller_ref" from '([0-9]+)$') IS NULL THEN NULL
  ELSE "source" || ':' || substring("seller_ref" from '([0-9]+)$') END AS "seller_ref"`;

// Mọi kiểu thời gian (và mảng của chúng) giữ nguyên chuỗi Postgres: mặc định node-pg dựng
// Date theo giờ máy (+07) rồi JSON hoá sang UTC → cột date lùi một ngày; Date của JS
// cũng cắt micro-giây của timestamptz.
// date 1082/1182 · timestamp 1114/1115 · timestamptz 1184/1185 · time 1083/1183 · timetz 1266/1270
const RAW_OIDS = new Set([1082, 1182, 1114, 1115, 1184, 1185, 1083, 1183, 1266, 1270]);
export const localTypes = {
  getTypeParser: (oid, format) => (RAW_OIDS.has(oid) ? (v) => v : pg.types.getTypeParser(oid, format)),
};

const q = (id) => `"${String(id).replace(/"/g, '""')}"`;
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;
const SAFE = /^[A-Za-z0-9_-]+$/;

// Cột được che theo token nguồn trong câu đọc (tin-rao-tren-invest AC-2).
const MASKED_COLS = { sale_offers: ["seller_name", "seller_phone", "building_name_post", "subdivision_name_post"] };

// Bản SQL của bộ che người bán và bảng gập nằm ở pipeline/lib/che-nguoi-ban.mjs, cạnh bản JS (HT10 AC-3), để hai bản không lệch.
export { chonKieu, COT_GIO_CHUNG, maskedSourceExpr, tachDong };

/** Số giá trị bị che ở sale_offers, chỉ đếm, không đọc giá trị. */
export async function countMaskedSeller(local, sourceTokens) {
  const n = (c) => `count(*) FILTER (WHERE ${q(c)} IS NOT NULL AND ${maskedSourceExpr(c, sourceTokens)} IS NULL)::int`;
  const { rows } = await local.query(`SELECT ${n("seller_name")} AS name, ${n("seller_phone")} AS phone FROM sale_offers`);
  return rows[0];
}

/** HT10 AC-3: che tại chỗ hai cột người bán của các dòng JSON (row_to_json) bằng cheNguoiBan — cùng luật maskedSourceExpr,
 *  không tốn câu SQL che (401 s) và câu đếm (360 s). Ô trúng thành `null`, ô khác giữ nguyên từng byte. Trả { name, phone } số ô
 *  đã che. Từ điển rỗng → che hết (đóng chặt, như maskedSourceExpr). */
export function cheCotNguoiBan(rows, entries) {
  const dem = { name: 0, phone: 0 };
  const ten = { seller_name: "name", seller_phone: "phone" };
  for (let i = 0; i < rows.length; i++) {
    const j = rows[i];
    let out = null;
    let at = 0;
    for (const { k, a, b } of tachDong(j)) {
      if (!ten[k] || j.charCodeAt(a) !== 34) continue;
      if (cheNguoiBan(JSON.parse(j.slice(a, b)), entries) !== null) continue;
      out = (out ?? "") + j.slice(at, a) + "null";
      at = b;
      dem[ten[k]]++;
    }
    if (out !== null) rows[i] = out + j.slice(at);
  }
  return dem;
}

/**
 * NG5 AC-3: giá trị bí danh `ten` của party_aliases chứa tên nguồn thật thành `null` (luật 6, lời 02/11 — cùng luật tên người bán
 * của sale_offers, cùng bộ cheNguoiBan). Che tại chỗ trên dòng JSON đã đọc; bí danh loại khác để bộ che HT26 lo. Trả số ô đã che.
 * Từ điển rỗng → che hết bí danh tên (đóng chặt, như cheCotNguoiBan).
 */
export function cheBiDanhTen(rows, entries) {
  let n = 0;
  for (let i = 0; i < rows.length; i++) {
    const o = JSON.parse(rows[i]);
    if (o.kind !== "ten" || o.value == null || cheNguoiBan(o.value, entries) !== null) continue;
    o.value = null;
    rows[i] = JSON.stringify(o);
    n++;
  }
  return n;
}

/** NG5: migration máy thu của từng bảng Người — bảng vắng ở máy thu thì lượt bỏ qua nó với một dòng nêu tệp. */
export const MIGRATION_BANG_NGUOI = Object.freeze({
  parties: "db/migrations/055_danh_ba_nguoi.sql",
  party_aliases: MIGRATION_PARTY_ALIASES,
  party_roles: "db/migrations/055_danh_ba_nguoi.sql",
  party_contacts: "db/migrations/079_lien_lac_nguoi.sql",
  party_activity_stats: "db/migrations/151_party_activity_stats.sql",
  party_activity_weeks: "db/migrations/151_party_activity_stats.sql",
});
/** Bảng Người trong danh sách đẩy mà máy thu chưa có (chưa áp migration). */
export async function bangNguoiVangMayThu(local, fill = FILL) {
  const can = BANG_NGUOI.filter((t) => fill.includes(t));
  if (!can.length || !local) return [];
  const { rows } = await local.query(`SELECT t FROM unnest($1::text[]) t WHERE to_regclass(t) IS NULL`, [can]);
  return rows.map((r) => r.t);
}

// ---- NG5 AC-10: công tắc nhóm bảng Người (dòng ops_audit ở máy thu, mặc định TẮT, cùng nếp danh-ba:gop-sdt) ----

/** action của dòng công tắc trong ops_audit; detail = { bat: boolean, ly_do }. Bật là lượt đẩy đầu — cần lời riêng của Mạnh (ap.md). */
export const CONG_TAC_NGUOI = "cloud-sync:danh-ba-nguoi";
/** Công tắc đang bật? Dòng id lớn nhất thắng; chỉ `detail.bat === true` là bật — không bảng, không dòng, giá trị lạ đều là tắt. */
export async function congTacNguoi(local) {
  if (!(await local.query("SELECT to_regclass('ops_audit') IS NOT NULL AS co")).rows[0]?.co) return false;
  const { rows } = await local.query("SELECT detail FROM ops_audit WHERE action = $1 ORDER BY id DESC LIMIT 1", [CONG_TAC_NGUOI]);
  return rows[0]?.detail?.bat === true;
}
/** Ghi một dòng công tắc ở máy thu. Tắt chỉ dừng gửi: dòng đã ở cloud giữ nguyên tới khi có người xoá (ap.md «Cách lùi»). */
export async function ghiCongTacNguoi(local, { bat, lyDo }) {
  if (typeof bat !== "boolean") throw new Error("--cong-tac-nguoi chỉ nhận bat | tat");
  if (typeof lyDo !== "string" || !lyDo.trim() || lyDo.startsWith("--")) throw new Error("--cong-tac-nguoi cần --ly-do «…» (ghi vào ops_audit)");
  await local.query("INSERT INTO ops_audit (actor, action, env, detail) VALUES ('sync-cloud', $1, 'local', $2::jsonb)",
    [CONG_TAC_NGUOI, JSON.stringify({ bat, ly_do: lyDo.trim() })]);
}

/** Cảnh báo một dòng cho lượt sync; null khi không che gì. Không bao giờ chứa giá trị. */
export function maskedSellerWarning({ name, phone }) {
  return name || phone ? `che định danh nguồn ở sale_offers: ${name} tên, ${phone} số` : null;
}

/** Danh sách biểu thức SELECT cho một bảng local: loại PII_EXCLUDE/SOURCE_EXCLUDE, chỉ
 * CLOUD_ALLOW với bảng người bán, chuẩn hoá seller_ref, cột geometry/geography → hex EWKB
 * (`geoCols`), che cột người bán theo `sourceTokens`. `unapproved` = cột local chưa duyệt lên cloud. `cheJs` (HT10 AC-3): đọc hai cột
 * người bán nguyên văn để cheCotNguoiBan che bằng JS sau khi đọc — chỉ syncOnce đặt, và nó luôn che trước khi gửi. */
export function selectList(table, localCols, geoCols = [], sourceTokens = [], { cheJs = false } = {}) {
  const exclude = [...(PII_EXCLUDE[table] ?? []), ...(SOURCE_EXCLUDE[table] ?? [])];
  const allow = CLOUD_ALLOW[table];
  const cols = localCols.filter((c) => !exclude.includes(c) && (!allow || allow.includes(c)));
  const unapproved = allow ? localCols.filter((c) => !allow.includes(c) && !exclude.includes(c)) : [];
  const sql = cols
    .map((c) =>
      table === "sale_offers" && c === "seller_ref"
        ? SELLER_REF_EXPR
        : MASKED_COLS[table]?.includes(c) && !cheJs
          ? `${maskedSourceExpr(c, sourceTokens)} AS ${q(c)}`
          : geoCols.includes(c)
            ? `${q(c)}::text AS ${q(c)}`
            : q(c),
    )
    .join(", ");
  return { sql, cols, unapproved };
}

/** PL14 (044): sale_offers/listings ở local là VIEW chỉ gồm dòng sống; bảng con chỉ chép dòng có cha còn sống — cloud
 * giữ lược đồ cũ (khoá ngoại tới hai bảng ấy) nên dòng trỏ cha đã nghỉ không được lên. Bảng → [cột con, view cha, khoá]. */
export const CHILD_OF_LIVE = {
  nights: ["listing_id", "listings", "id"],
  listing_stats: ["listing_id", "listings", "id"],
  property_offers: ["offer_id", "sale_offers", "offer_id"],
  offer_price_rank: ["offer_id", "sale_offers", "offer_id"],
  offer_area_band: ["offer_id", "sale_offers", "offer_id"],
  // VT1 gan-tin-len-cloud: nơi gắn danh bạ của tin chỉ lên cùng tin sống. Mỗi bảng con của sale_offers ở đây phải có mục trong
  // IMAGE_ONLY_ROWS (tin đọc từ ảnh ở lại máy thu) — test HT69-AC-2 đỏ khi thiếu.
  offer_registry_link: ["offer_id", "sale_offers", "offer_id"],
  // AC1 anh-tin-cong-khai: ảnh công khai chỉ lên cùng tin sống (tin rút, gộp, nghỉ thì dòng ảnh không lên).
  media_public: ["resource_record_key", "sale_offers", "offer_id"],
};

/**
 * Bảng FILL được phép vắng trên cloud: cloud chưa áp DDL của nó thì lượt sync bỏ qua đúng bảng ấy với một dòng, các bảng khác
 * chép như cũ (CG9 Hỏi-5 — gộp mã không chờ lịch áp DDL cloud). Bảng ngoài tập này vắng vẫn dừng «cloud thiếu bảng».
 */
export const BANG_TUY_CHON = new Map([
  ["offer_price_rank", "docs/ops/cloud-schema-catchup-2026-11-14-offer-price-rank.sql"],
  ["offer_area_band", "docs/ops/cloud-schema-catchup-2026-12-02-offer-area-band.sql"],
  // VT1: hai bảng chờ DDL cloud (lời riêng của Mạnh); trước lượt áp, sync bỏ qua với một dòng.
  ["registry_buildings", "docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql"],
  ["offer_registry_link", "docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql"],
  // DA13: chờ DDL cloud (lời 1 của Mạnh, _acceptance/trang-du-an-invest/ap.md); trước lượt áp, sync bỏ qua với một dòng.
  ["project_public_profiles", "docs/ops/cloud-schema-catchup-2026-12-05-trang-du-an.sql"],
  ["registry_projects", "docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql"], // PB41
  ["media_public", "docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql"],
  // DN4: bốn bảng chiếu danh bạ chờ DDL cloud (lời riêng của Mạnh, _acceptance/danh-ba-len-cloud/ap.md).
  ["registry_building_names", "docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql"],
  ["registry_units", "docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql"],
  ["registry_code_hashes", "docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql"],
  ["registry_building_listing_counts", "docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql"],
  // NG5: sáu bảng Người chờ DDL cloud (lời riêng của Mạnh, Hỏi-4); trước lượt áp, sync bỏ qua đúng chúng với một dòng.
  ...BANG_NGUOI.map((t) => [t, DDL_NGUOI]),
]);

// ── DN4: bản chiếu danh bạ ────────────────────────────────────────────────────────────────────────────────────────────
/** Cột được phép của năm bảng chiếu (migration 173). Cột ngoài danh sách → soát bản chiếu dừng lượt (AC-2). */
export const COT_BAN_CHIEU = Object.freeze({
  registry_buildings: ["building_key", "universal_property_id", "region_node_id", "building_name", "iso_region", "catalog_tier"],
  registry_building_names: ["building_key", "name"],
  registry_units: ["unit_key", "building_key", "floor", "status", "merged_into", "living_area", "bedrooms", "bathrooms", "property_type"],
  registry_code_hashes: ["code_hmac", "unit_code_hmac", "object_key", "building_key"],
  registry_building_listing_counts: ["building_key", "active_listing_count"],
});
/** Bảng chiếu MỚI của DN4: máy thu chưa áp 173 thì lượt bỏ qua với một dòng (registry_buildings của 148 vẫn chép như cũ). */
export const BAN_CHIEU_MOI = Object.freeze(["registry_building_names", "registry_units", "registry_code_hashes", "registry_building_listing_counts"]);
/** Cột chữ tự do của bản chiếu — nơi mã nguồn chữ rõ có thể lọt (khoá bld_/unt_ là ULID của kho, băm là hex). */
export const COT_CHU_BAN_CHIEU = Object.freeze({
  registry_buildings: ["building_name"],
  registry_building_names: ["name"],
  registry_units: ["floor"],
});

/** Bảng chiếu mới chưa có ở máy thu (chưa áp 173) trong danh sách đẩy. */
export async function banChieuVangMayThu(local, fill = FILL) {
  const can = BAN_CHIEU_MOI.filter((t) => fill.includes(t));
  if (!can.length || !local) return [];
  const { rows } = await local.query(`SELECT t FROM unnest($1::text[]) t WHERE to_regclass(t) IS NULL`, [can]);
  return rows.map((r) => r.t);
}

// ── DN8: bản chiếu tính sẵn (migration 175) ─────────────────────────────────────────────────────────────────────────────
/** Bản chiếu cũ hơn ngưỡng này thì lượt in thêm một dòng cảnh báo (bước làm tươi của cloud-sync đã hỏng nhiều lượt). */
export const TUOI_CANH_BAO_GIAY = 48 * 3600;

/**
 * Trạng thái bốn bảng chiếu ở máy thu, đọc theo registry_units (search_path của phiên):
 *   view          — còn là view tính của 173 (chưa áp 175): tính lúc đọc quá trần 1.500 s, KHÔNG đọc;
 *   chua-lam-tuoi — bảng của 175 nhưng danh_ba_chieu_phien rỗng: bảng còn rỗng, không tráo bảng rỗng lên cloud;
 *   rong          — lần làm tươi cuối ra 0 căn: không tráo bản chiếu rỗng (cloud giữ dòng cũ);
 *   tuoi          — đọc và gửi như bảng FILL thường; `tuoiGiay` để cảnh báo bản chiếu cũ.
 * `vang` khi registry_units chưa có (chưa áp 173 — dòng bỏ qua của DN4 lo).
 */
export async function trangThaiBanChieu(local) {
  const { rows: [r] } = await local.query(
    `SELECT (SELECT c.relkind::text FROM pg_class c WHERE c.oid = to_regclass('registry_units')) AS kind,
            to_regclass('danh_ba_chieu_phien') IS NOT NULL AS co_phien`);
  if (!r.kind) return { kieu: "vang", lamLuc: null, tuoiGiay: null };
  if (r.kind === "v") return { kieu: "view", lamLuc: null, tuoiGiay: null };
  if (!r.co_phien) return { kieu: "chua-lam-tuoi", lamLuc: null, tuoiGiay: null };
  const { rows: [p] } = await local.query(
    `SELECT lam_luc, extract(epoch FROM now() - lam_luc)::float8 AS tuoi, (so_dong->>'registry_units')::bigint AS can
       FROM danh_ba_chieu_phien`);
  if (!p) return { kieu: "chua-lam-tuoi", lamLuc: null, tuoiGiay: null };
  if (Number(p.can) === 0) return { kieu: "rong", lamLuc: p.lam_luc, tuoiGiay: p.tuoi };
  return { kieu: "tuoi", lamLuc: p.lam_luc, tuoiGiay: p.tuoi };
}

/** Dòng nhật ký «bỏ qua» theo trạng thái bản chiếu (một dòng cho cả bốn bảng). */
export const LY_DO_BO_BAN_CHIEU = Object.freeze({
  view: "máy thu chưa áp db/migrations/175 (view chiếu tính lúc đọc quá trần)",
  "chua-lam-tuoi": "bản chiếu chưa làm tươi (chạy pipeline/lam-tuoi-ban-chieu.mjs)",
  rong: "bản chiếu rỗng (lần làm tươi cuối ra 0 căn)",
});

/**
 * Soát bản chiếu trước khi gửi (DN4 AC-2, AC-8), chạy trong snapshot đọc của lượt. Dừng (PhaseError «ban-chieu») khi: cột ngoài
 * COT_BAN_CHIEU; code_hmac NULL (máy thu thiếu khoá onehub.danh_ba_khoa); cột chữ tự do trùng một mã nguồn sống đã chuẩn hoá;
 * toà L4 có mặt trong registry_buildings. Thông điệp nêu bảng.cột và số dòng, không bao giờ nêu giá trị.
 */
// `mienTang`: luật miễn ở registry_units.floor — "hep" (luật thật, Hỏi-1); "moi-so" và "khong" chỉ để test dựng chiều đỏ.
export async function soatBanChieu(local, fill = FILL, { mienTang = "hep" } = {}) {
  if (!(mienTang in MIEN_TANG)) throw new Error(`soatBanChieu: mienTang không biết «${mienTang}»`);
  const bang = Object.keys(COT_BAN_CHIEU).filter((t) => fill.includes(t));
  if (!bang.length) return;
  const { rows: cot } = await local.query(
    `SELECT table_name AS t, column_name AS c FROM information_schema.columns
      WHERE table_name = ANY ($1) AND table_schema = ANY (current_schemas(false)) ORDER BY 1, ordinal_position`, [bang]);
  const la = cot.filter((r) => !COT_BAN_CHIEU[r.t].includes(r.c)).map((r) => `${r.t}.${r.c}`);
  if (la.length) throw new PhaseError("ban-chieu", `bản chiếu có cột ngoài danh sách cho phép: ${[...new Set(la)].join(", ")} — dừng trước khi gửi`);
  if (bang.includes("registry_code_hashes")) {
    const { rows: [{ n }] } = await local.query("SELECT count(*)::int AS n FROM registry_code_hashes WHERE code_hmac IS NULL");
    if (n > 0) throw new PhaseError("ban-chieu", `registry_code_hashes.code_hmac: ${n} dòng NULL — máy thu thiếu khoá onehub.danh_ba_khoa, dừng trước khi gửi`);
  }
  // Bảng chiếu rỗng thì không có chữ nào để lọt — bỏ qua bảng ấy (lược đồ thử của bộ khác chỉ có bảng rỗng, không có registry_aliases).
  // Bảng có dòng mà máy thu không có registry_aliases thì câu dưới lỗi và lượt dừng: không soát được thì không gửi.
  const coDong = [];
  for (const t of Object.keys(COT_CHU_BAN_CHIEU).filter((x) => bang.includes(x))) {
    const { rows: [{ co }] } = await local.query(`SELECT EXISTS (SELECT 1 FROM ${q(t)}) AS co`);
    if (co) coDong.push(t);
  }
  const chu = Object.entries(COT_CHU_BAN_CHIEU).filter(([t]) => coDong.includes(t)).flatMap(([t, cs]) => cs.map((c) => [t, c]));
  if (chu.length) {
    // DN8: tập so gồm cả dạng bỏ tiền tố «du_an/» (đúng chuỗi khách gõ — cùng luật 174), để tên toà và bí danh bắt được mã dự án viết
    // trần. Riêng registry_units.floor (Hỏi-1, Mạnh 17/12): miễn mã toàn chữ số dài ≤ N, N = số chữ số của tầng số lớn nhất KHÔNG
    // trùng mã sống (tính trên mọi giá trị thì một mã dài cấy vào cột tầng tự đẩy N lên và tự miễn chính nó). Mã số dài hơn N và mọi
    // mã có chữ cái vẫn chặn. N tính trên bảng gốc `units` của máy thu, không trên lát bảng chiếu đang đọc: lát nhỏ (3 căn ở tầng một
    // chữ số) làm N tụt và chặn oan tầng hai chữ số trùng mã (M5 S4 17/12, dn4_sync 5 ca; bản chép thật N = 2, 107.180 căn trùng mã).
    const { rows } = await local.query(`WITH m AS MATERIALIZED (${MA_NGUON_SONG}),
      ${coTang(chu) ? `nt AS (SELECT coalesce(max(length(f::numeric::text)), 0) AS n FROM (SELECT DISTINCT btrim(floor) AS f FROM units
          WHERE btrim(floor) ~ '^[0-9]{1,9}$') x WHERE upper(f) NOT IN (SELECT ma FROM m)),` : ""}
      _ AS (SELECT 1)
      ${chu.map(([t, c]) => `SELECT ${lit(`${t}.${c}`)} AS cot, count(*)::int AS n FROM ${q(t)} v JOIN m ON m.ma = upper(btrim(v.${q(c)}))${
        t === "registry_units" && c === "floor" ? MIEN_TANG[mienTang] : ""}`).join(" UNION ALL ")}`);
    const trung = rows.filter((r) => r.n > 0);
    if (trung.length) throw new PhaseError("ban-chieu", `mã nguồn ở chữ rõ trong bản chiếu: ${trung.map((r) => `${r.cot} ${r.n} dòng`).join(", ")} — dừng trước khi gửi`);
  }
  await soDongKhopPhien(local, bang);
  if (bang.includes("registry_buildings")) {
    const { rows: [{ co }] } = await local.query("SELECT to_regclass('v_toa_l4') IS NOT NULL AS co");
    if (co) {
      const { rows: [{ n }] } = await local.query("SELECT count(*)::int AS n FROM registry_buildings rb JOIN v_toa_l4 l USING (building_key)");
      if (n > 0) throw new PhaseError("ban-chieu", `registry_buildings: ${n} toà vi phạm luật L4 (khu thấp tầng) — dừng trước khi gửi`);
    }
  }
}

/** Mã nguồn sống đã chuẩn hoá (hoa, cắt trắng), cả dạng bỏ tiền tố «du_an/»: một câu cho soát bản chiếu và soát sổ dự án. */
const MA_NGUON_SONG = `SELECT DISTINCT upper(btrim(x)) AS ma FROM registry_aliases a
          CROSS JOIN LATERAL (VALUES (a.value), (regexp_replace(btrim(a.value), '^du_an/', '', 'i'))) v(x)
         WHERE a.kind = 'ma_nguon' AND a.retired_at IS NULL AND btrim(x) <> ''`;
const coTang = (chu) => chu.some(([t, c]) => t === "registry_units" && c === "floor");
const MIEN_TANG = Object.freeze({
  hep: ` WHERE NOT (btrim(v.floor) ~ '^[0-9]+$' AND length(btrim(v.floor)) <= (SELECT n FROM nt))`,
  "moi-so": ` WHERE NOT (btrim(v.floor) ~ '^[0-9]+$')`,
  khong: "",
});

/**
 * DN8: trong snapshot đọc của lượt, số dòng mỗi bảng chiếu phải bằng số lần làm tươi cuối ghi ở danh_ba_chieu_phien. Lệch nghĩa là
 * bản chiếu bị đổi tên giữa lúc mở snapshot và lúc đọc bảng (bảng mới tạo sau snapshot đọc ra 0 dòng) — gửi đi là xoá trắng cloud.
 * Chỉ áp khi bảng phiên cùng lược đồ với registry_units (lược đồ phủ của test không có bảng phiên thì bỏ qua).
 */
async function soDongKhopPhien(local, bang) {
  const can = BAN_CHIEU_MOI.filter((t) => bang.includes(t));
  if (!can.length) return;
  // Bảng chiếu vừa đổi tên có dòng pg_class tạo SAU snapshot của lượt nên câu đọc pg_class không thấy nó; to_regclass đi theo catalog
  // hiện hành. Vì thế so lược đồ bằng to_regclass: registry_units (tên trần) phải là registry_units trong lược đồ của bảng phiên.
  const { rows: [r] } = await local.query(
    `SELECT to_regclass(format('%I.registry_units', n.nspname)) = to_regclass('registry_units') AS ap
       FROM pg_class p JOIN pg_namespace n ON n.oid = p.relnamespace
      WHERE p.oid = to_regclass('danh_ba_chieu_phien')`);
  if (!r?.ap) return;
  const { rows: [ph] } = await local.query("SELECT so_dong FROM danh_ba_chieu_phien");
  if (!ph) return;
  const lech = [];
  for (const t of can) {
    const { rows: [{ n }] } = await local.query(`SELECT count(*)::int AS n FROM ${q(t)}`);
    const ghi = Number(ph.so_dong?.[t]);
    if (Number.isFinite(ghi) && ghi !== n) lech.push(`${t} đọc ${n} dòng, lần làm tươi ghi ${ghi}`);
  }
  if (lech.length) throw new PhaseError("ban-chieu", `bản chiếu đổi giữa lượt: ${lech.join("; ")} — dừng trước khi gửi, lượt kế đọc lại`);
}

// ── PB41: sổ dự án (migration 180) ──────────────────────────────────────────────────────────────────────────────────────
/** Cột được phép của registry_projects. Hằng riêng, không nới COT_BAN_CHIEU: hằng ấy phủ đúng năm bảng chiếu của DN4. */
export const COT_SO_DU_AN = Object.freeze(["project_node_id", "name", "slug", "alternate_names", "iso_region", "city", "building_count",
  "subzone_count", "unit_count", "investor", "legal_status", "project_scale", "development_status", "sales_status", "catalog_tier", "status",
  "merged_into", "modified_at"]);

/** Trạng thái sổ ở máy thu: `vang` (chưa áp 180) · `chua-lam-tuoi` · `rong` (lượt làm tươi cuối ra 0 dự án) · `tuoi`. */
export async function trangThaiSoDuAn(local) {
  const { rows: [r] } = await local.query(
    "SELECT to_regclass('registry_projects') IS NOT NULL AND to_regclass('danh_ba_so_du_an_phien') IS NOT NULL AS co");
  if (!r?.co) return { kieu: "vang", tuoiGiay: null };
  const { rows: [p] } = await local.query("SELECT so_dong, extract(epoch FROM now() - lam_luc)::float8 AS tuoi FROM danh_ba_so_du_an_phien");
  if (!p) return { kieu: "chua-lam-tuoi", tuoiGiay: null };
  return { kieu: Number(p.so_dong) === 0 ? "rong" : "tuoi", tuoiGiay: p.tuoi };
}

/** Lý do bỏ qua registry_projects theo trạng thái sổ. */
const LY_DO_BO_SO_DU_AN = Object.freeze({
  vang: "máy thu chưa áp db/migrations/180_so_du_an_cong_khai.sql",
  "chua-lam-tuoi": "sổ dự án chưa làm tươi (chạy pipeline/lam-tuoi-so-du-an.mjs)",
  rong: "sổ rỗng (lần làm tươi cuối ra 0 dự án)",
});

/** Chỗ có mã nguồn sống ở tên hay tên khác của sổ: «registry_projects.<cột>: <n> dòng», rỗng là sạch. Không nêu giá trị. */
async function maNguonTrongSo(local) {
  const { rows } = await local.query(`WITH m AS MATERIALIZED (${MA_NGUON_SONG}),
      t AS (SELECT 'name' AS cot, project_node_id, name AS chu FROM registry_projects
            UNION ALL SELECT 'alternate_names', project_node_id, unnest(alternate_names) FROM registry_projects)
    SELECT t.cot, count(DISTINCT t.project_node_id)::int AS n FROM t JOIN m ON m.ma = upper(btrim(t.chu)) GROUP BY 1 ORDER BY 1`);
  return rows.map((r) => `registry_projects.${r.cot}: ${r.n} dòng`).join(", ");
}

/**
 * Soát sổ dự án trước khi gửi, trong snapshot đọc của lượt: cột ngoài COT_SO_DU_AN, hay tên và tên khác trùng một mã nguồn sống thì
 * dừng. Lưới cuối: lượt sync đã soát mã nguồn từ pha catalog và bỏ riêng bảng này (boSoDuAn). Không soát `slug`: slug sinh từ tên, vài slug trùng chữ với mã của nguồn cũng sinh từ tên, và slug đã công khai từ DN4.
 */
export async function soatSoDuAn(local, fill = FILL) {
  if (!fill.includes("registry_projects")) return;
  const { rows: cot } = await local.query(`SELECT DISTINCT column_name AS c FROM information_schema.columns
    WHERE table_name = 'registry_projects' AND table_schema = ANY (current_schemas(false)) ORDER BY 1`);
  const la = cot.map((r) => r.c).filter((x) => !COT_SO_DU_AN.includes(x));
  if (la.length) throw new PhaseError("ban-chieu", `sổ dự án có cột ngoài danh sách cho phép: ${la.map((x) => `registry_projects.${x}`).join(", ")} — dừng trước khi gửi`);
  const trung = await maNguonTrongSo(local);
  if (trung) throw new PhaseError("ban-chieu", `mã nguồn ở chữ rõ trong sổ dự án: ${trung} — dừng trước khi gửi`);
}

// Bảng KHÔNG BAO GIỜ vào FILL (AC1 AC-6): media mang URL ảnh S06 theo tên miền nguồn và đường kho thô; media_anh_kiem là sổ kiểm
// của cổng ảnh, chỉ máy thu (Hỏi-5 Mạnh 02/12). Chặn lúc nạp mô-đun.
export const BANG_CAM_FILL = Object.freeze(["media", "media_anh_kiem"]);
/** Bảng cấm (gồm bảng nhãn của lib/bang-cam-cloud.mjs) đang nằm trong FILL — rỗng là sạch. */
export const bangCamTrongFill = (fill = FILL) => [...BANG_CAM_FILL, ...BANG_NHAN_MAY_THU].filter((t) => fill.includes(t));
if (bangCamTrongFill().length) throw new Error(`FILL chứa bảng cấm lên cloud: ${bangCamTrongFill().join(",")}`);

/** Dòng ở lại máy thu dù bảng có trong FILL. SM1: số mốc S03 lên cloud trong khối `dataFlow`, không màn cloud nào đọc dòng này (Hỏi-4, Mạnh 18/11). */
export const LOCAL_ONLY_ROWS = {
  dq_check_results: `${q("check_name")} IS DISTINCT FROM 's03-moc-ngay'`,
  // NG5: liên hệ chỉ lên dòng SĐT; hồ sơ chat (chat_profile, sau là hồ sơ Zalo của NG4) ở lại máy thu (AGENTS.md luật 6).
  party_contacts: `${q("kind")} = 'sdt'`,
  // NG5 Hỏi-8 lối c (Mạnh 19/12): view giữ mã tài khoản S03 cho máy thu; dòng ấy không rời máy.
  party_aliases: `NOT (${q("kind")} = 'tai_khoan_nguon' AND ${q("source")} = 'S03')`,
};

/**
 * GT9 bai-anh-thanh-tin-s03 (ADR-0018, Hỏi-1 Mạnh 19/11): tin S03 đọc từ bài chỉ có ảnh ở lại máy thu, kéo theo dòng con của nó, nhà chỉ
 * gắn tin đó và người bán chỉ có tin đó. Chỉ bật khi DB có view của migration 119 (`coAnh`), để mã gộp trước lượt áp 119 vẫn chạy.
 */
const TIN_ANH = `SELECT ${q("offer_id")} FROM ${q("s03_image_offer_ids")}`;
export const IMAGE_ONLY_ROWS = {
  sale_offers: `${q("offer_id")} NOT IN (${TIN_ANH})`,
  property_offers: `${q("offer_id")} NOT IN (${TIN_ANH})`,
  offer_price_rank: `${q("offer_id")} NOT IN (${TIN_ANH})`,
  // VT1 (offer_registry_link, con của tin sống): dòng gắn căn của tin đọc từ ảnh ở lại máy thu cùng tin (d-…-45).
  offer_registry_link: `${q("offer_id")} NOT IN (${TIN_ANH})`,
  // HT69 (chan-tin-anh-len-cloud): ảnh công khai và dải diện tích của tin đọc từ ảnh ở lại máy thu cùng tin.
  media_public: `${q("resource_record_key")} NOT IN (${TIN_ANH})`,
  offer_area_band: `${q("offer_id")} NOT IN (${TIN_ANH})`,
  // Nhà ở lại khi gắn ít nhất một tin đọc từ ảnh mà không gắn tin SỐNG nào khác. Vế «tin khác» chỉ đếm tin sống: dòng
  // property_offers trỏ tin đã nghỉ không kéo nhà lên cloud (S4 vòng 1, rò nhà chỉ có tin ảnh + tin nghỉ). Nhà không gắn tin ảnh
  // nào giữ nguyên đường cũ, kể cả nhà chỉ còn tin nghỉ.
  properties: `NOT (EXISTS (SELECT 1 FROM ${q("property_offers")} po WHERE po.${q("property_id")} = ${q("properties")}.${q("id")}
                     AND po.${q("offer_id")} IN (${TIN_ANH}))
    AND NOT EXISTS (SELECT 1 FROM ${q("property_offers")} po WHERE po.${q("property_id")} = ${q("properties")}.${q("id")}
                    AND po.${q("offer_id")} IN (SELECT ${q("offer_id")} FROM ${q("sale_offers")})
                    AND po.${q("offer_id")} NOT IN (${TIN_ANH})))`,
  sellers: `${q("phone_hash")} NOT IN (SELECT ${q("seller_phone_hash")} FROM ${q("sale_offers")}
    WHERE ${q("seller_phone_hash")} IS NOT NULL GROUP BY 1 HAVING bool_and(${q("offer_id")} IN (${TIN_ANH})))`,
};

/** HT69: bảng con của tin được phép lên cloud cả dòng của tin đọc từ ảnh — bảng → lý do. Rỗng theo Hỏi-1 (Mạnh 21/12). */
export const NGOAI_LE_TIN_ANH = Object.freeze({});

/**
 * HT69: bảng con của sale_offers trong FILL mà mục IMAGE_ONLY_ROWS thiếu, rỗng hay so sai cột — rỗng là sạch. Hàm thuần, chạy trong
 * `npm test` nên bảng con thêm sau này mà quên bộ lọc thì CI đỏ.
 * @param {{ con?: Record<string, string[]>, loc?: Record<string, string>, fill?: string[], ngoaiLe?: Record<string, string> }} [o]
 * @returns {string[]}
 */
export function bangConThieuLocTinAnh({ con = CHILD_OF_LIVE, loc = IMAGE_ONLY_ROWS, fill = FILL, ngoaiLe = NGOAI_LE_TIN_ANH } = {}) {
  return Object.entries(con)
    .filter(([t, [cot, cha]]) => cha === "sale_offers" && fill.includes(t) && !ngoaiLe[t] && loc[t] !== `${q(cot)} NOT IN (${TIN_ANH})`)
    .map(([t]) => t)
    .sort();
}

/**
 * GT9: bộ lọc tin đọc từ ảnh cho câu đọc local, dò view 119 trên chính DB sắp đọc. syncOnce và thước AC-8 cùng gọi hàm này, để
 * thước đi qua đúng đường quyết `coAnh` của lượt thật.
 * @param {{ query: (sql: string) => Promise<{ rows: { ok: boolean }[] }> }} local
 * @returns {Promise<{ coAnh: boolean }>}
 */
export async function locTinAnh(local) {
  const { rows: [anh] } = await local.query(
    "SELECT to_regclass('s03_image_offer_ids') IS NOT NULL AS ok, to_regclass('s03_image_post_reads') IS NOT NULL AS so");
  // Đóng khi hỏng (S4 vòng 3, AC-8): có sổ bài ảnh (119 đã áp) mà mất view lọc — vd DROP VIEW sale_offers CASCADE hay lùi sai thứ
  // tự — thì tin đọc từ ảnh có thể đang sống trong sale_offers; dừng lượt thay vì đẩy chúng lên cloud không một tiếng báo.
  if (anh?.ok !== true && anh?.so === true) {
    throw new Error("GT9: có sổ s03_image_post_reads mà thiếu view s03_image_offer_ids — dừng đồng bộ, không đẩy tin đọc từ ảnh lên cloud");
  }
  return { coAnh: anh?.ok === true };
}

/**
 * HT69: điều kiện SQL «tin này là tin đọc từ ảnh» cho các bộ chạy ở máy thu (dựng ảnh công khai, thước, lô mẫu, lệnh dọn), dựng từ
 * CHÍNH mệnh đề IMAGE_ONLY_ROWS.sale_offers để luật có một chỗ. Đi qua locTinAnh nên có sổ bài ảnh mà thiếu view thì ném; DB chưa áp
 * 119 thì điều kiện là `false`. Chỉ tính tin sống (sale_offers là view tin sống).
 * @param {{ query: (sql: string) => Promise<{ rows: any[] }> }} local
 * @returns {Promise<{ laTinAnh: (cot: string) => string }>} `cot`: biểu thức SQL mang mã tin
 */
export async function dieuKienTinAnh(local) {
  const { coAnh } = await locTinAnh(local);
  return {
    laTinAnh: (cot) => (coAnh ? `${cot} IN (SELECT ${q("offer_id")} FROM ${q("sale_offers")} WHERE NOT (${IMAGE_ONLY_ROWS.sale_offers}))` : "false"),
  };
}

// ---- NG5 AC-9: dữ liệu Người suy từ tin S03 đọc từ ảnh ở lại máy thu (ADR-0018 mục 6) ----
// Mặc định là Ở LẠI: người và từng dòng nguồn S03 chỉ lên cloud khi chỉ ra được một nguồn ngoài tin ảnh. Không đi tìm dấu tin ảnh để chặn:
// dấu ấy mất khi số trên tin đổi hay vai bị rút, nên người chỉ từng có tin ảnh lọt lên (S4 vòng 4).

/** Tin S03 của máy thu, cả tin nghỉ; `anh` = mọi bài của tin là bài ảnh đã nhận (định nghĩa view 119, mở sang tin nghỉ). */
const SQL_TIN_S03 = `SELECT o.offer_id, o.source, o.originating_system_key, o.seller_ref, o.seller_name, o.seller_phone, o.post_ids, o.field_provenance,
    (cardinality(o.post_ids) > 0 AND NOT EXISTS (SELECT 1 FROM unnest(o.post_ids) AS p(post_id)
       WHERE NOT EXISTS (SELECT 1 FROM s03_image_post_reads r WHERE r.post_id = p.post_id AND r.outcome = 'accepted'))) IS TRUE AS anh
  FROM sale_offer_records o WHERE o.source = 'S03'`;
/** Bài trong bằng chứng liên hệ còn thấy ở stg và không phải bài ảnh đã nhận: nguồn chữ của số ghi trong bài. */
const SQL_BAI_CHU = `SELECT DISTINCT e.id FROM party_contacts c
    CROSS JOIN LATERAL jsonb_array_elements_text(CASE WHEN jsonb_typeof(c.evidence->'post_ids') = 'array' THEN c.evidence->'post_ids' ELSE '[]' END) e(id)
    JOIN stg_zalo_posts s ON s.post_id = e.id
    LEFT JOIN s03_image_post_reads r ON r.post_id = e.id AND r.outcome = 'accepted' WHERE r.post_id IS NULL`;
const khoaChuThe = (t) => `${t.source}:${t.originating_system_key}`;
/** Bảng Người mà mỗi dòng thuộc đúng một người, và cột mang khoá người. */
const COT_NGUOI = Object.freeze({ parties: "party_key", party_aliases: "object_key", party_roles: "party_key", party_contacts: "party_key",
  party_activity_stats: "party_key", party_activity_weeks: "party_key" });

/**
 * Danh sách ĐÓNG mọi cột của sáu bảng Người lên cloud. `json`: khoá được khai của ô JSON trên dòng nguồn S03. Mọi ô chữ của mọi cột đều được
 * soát mã tin, mã bài, khoá chủ thể của tin ảnh; ô JSON còn được gỡ mã trước khi gửi. Cột hay khoá JSON mới chưa khai ở đây thì bộ soát dừng
 * lượt: người thêm phải nói nó có mang dấu tin hay không.
 */
export const COT_SOAT_NGUOI = Object.freeze({
  parties: { cot: ["party_key", "status", "merged_into", "source", "created_at"], json: {} },
  party_aliases: { cot: ["id", "object_key", "kind", "value", "source", "first_seen", "retired_at"], json: {} },
  party_roles: { cot: ["id", "party_key", "role", "subject_key", "evidence_tier", "method", "observed_at", "retracted_at", "retract_reason"],
    json: { evidence: ["offer_id", "field", "post_ids"] } },
  party_contacts: { cot: ["id", "party_key", "kind", "value", "evidence_tier", "method", "rule_id", "observed_at", "created_at", "retracted_at", "retract_reason"],
    json: { evidence: ["post_ids", "n_bai", "n_bai_ngan", "offer_ids"] } },
  party_activity_stats: { cot: ["party_key", "source", "n_offers_active", "n_offers_unknown", "n_offers_retired", "n_sale_active", "n_rent_active",
    "n_offers_new_30d", "first_seen", "last_seen", "main_area_id", "main_area_offers", "n_areas", "main_project_node_id", "main_project_offers",
    "n_projects", "sale_price_p25", "sale_price_p50", "sale_price_p75", "rent_price_p25", "rent_price_p50", "rent_price_p75", "active_weeks_13",
    "contact_level", "potential_score", "as_of", "run_id"],
    json: { potential_evidence: ["luat", "evidence_tier", "method", "hoat_dong", "lien_he", "n_offers_new_30d", "active_weeks_13", "contact_level"] } },
  party_activity_weeks: { cot: ["party_key", "week_start", "n_new_offers", "n_new_sale", "n_new_rent", "as_of", "run_id"], json: {} },
});

/**
 * Chứng cứ «có nguồn ngoài tin ảnh», đọc trong snapshot của lượt. Đơn vị của người là người cuối chuỗi gộp.
 * `ngoai`: người có ít nhất một nguồn ngoài tin ảnh (tin S03 khác khớp định danh hiện tại, vai sống ghi từ tin khác, nguồn khác S03).
 * Bốn tập còn lại là chứng cứ của từng dòng: vai (chủ thể × người), số, tên, liên hệ. `maAnh`: mã không được có trong ô nào của payload.
 */
export async function nguonNguoi(local) {
  const { rows: tins } = await local.query(SQL_TIN_S03);
  const { rows: nguoi } = await local.query("SELECT party_key, source, status, merged_into FROM parties");
  const gopVao = new Map(nguoi.filter((r) => r.status === "merged" && r.merged_into).map((r) => [r.party_key, r.merged_into]));
  const cuoi = (k) => nguoiCuoi(gopVao, k);
  const nguonCua = new Map(nguoi.map((r) => [r.party_key, r.source]));
  const biDanh = new Map((await local.query(
    `SELECT object_key, kind, value FROM registry_aliases WHERE retired_at IS NULL AND source = 'S03' AND object_key LIKE 'pty\\_%' AND kind = ANY($1)`,
    [[ALIAS_KIND.tai_khoan_nguon, ALIAS_KIND.sdt]])).rows.map((a) => [khoaBiDanh("S03", a.kind, a.value, a.object_key), a.object_key]));
  const baiTheoId = new Map((await local.query(SQL_NGUOI.bai, [[...new Set(tins.flatMap((t) => t.post_ids ?? []))], Object.keys(KENH_NGUON)])).rows
    .map((b) => [b.post_id, { source: KENH_NGUON[b.agent_id], sender_id: b.sender_id, sender_name: b.sender_name }]));
  const n = { cuoi, nguonCua, ngoai: new Set(), vaiNgoai: new Set(), sdtNgoai: new Set(), tenNgoai: new Set(), lienHeNgoai: new Set(),
    tinNgoai: new Set(tins.filter((t) => !t.anh).map((t) => t.offer_id)),
    baiChu: new Set((await local.query(SQL_BAI_CHU)).rows.map((r) => r.id)), maAnh: new Set() };
  for (const t of tins.filter((x) => !x.anh)) {
    const d = rutDinhDanh(t, baiTheoId);
    for (const tk of d.taiKhoan) {
      const k = biDanh.get(khoaBiDanh("S03", ALIAS_KIND.tai_khoan_nguon, tk.value));
      if (!k) continue;
      n.ngoai.add(cuoi(k));
      n.vaiNgoai.add(`${khoaChuThe(t)}|${cuoi(k)}`);
      if (tk.ten) n.tenNgoai.add(`${cuoi(k)}|${tk.ten}`);
      if (d.sdt) n.lienHeNgoai.add(`${cuoi(k)}|${d.sdt}`);
    }
    if (!d.sdt) continue;
    n.sdtNgoai.add(d.sdt);
    const k = biDanh.get(khoaBiDanh("S03", ALIAS_KIND.sdt, d.sdt));
    if (!k) continue;
    n.ngoai.add(cuoi(k));
    if (!d.taiKhoan.length) n.vaiNgoai.add(`${khoaChuThe(t)}|${cuoi(k)}`);
  }
  // Nguồn khác S03 (người, bí danh, vai) và vai sống mà bộ dựng ghi từ một tin không phải tin ảnh.
  for (const r of nguoi) if (r.source !== "S03") n.ngoai.add(cuoi(r.party_key));
  for (const r of (await local.query("SELECT DISTINCT object_key FROM registry_aliases WHERE source <> 'S03' AND object_key LIKE 'pty\\_%'")).rows) n.ngoai.add(cuoi(r.object_key));
  for (const r of (await local.query(`SELECT party_key, subject_key LIKE 'S03:%' AS s03, evidence->>'offer_id' AS offer_id FROM party_roles WHERE retracted_at IS NULL`)).rows) {
    if (!r.s03 || n.tinNgoai.has(r.offer_id)) n.ngoai.add(cuoi(r.party_key));
  }
  // Khoá chủ thể vào danh sách cấm chỉ khi mọi bản ghi của nó là tin ảnh (tin chữ nghỉ có thể giữ cùng khoá).
  const chuTheNgoai = new Set(tins.filter((t) => !t.anh).map(khoaChuThe));
  for (const t of tins.filter((x) => x.anh)) {
    for (const m of [t.offer_id, ...t.post_ids]) n.maAnh.add(m);
    if (t.originating_system_key != null && !chuTheNgoai.has(khoaChuThe(t))) n.maAnh.add(khoaChuThe(t)).add(t.originating_system_key);
  }
  return n;
}

const danhSach = (x) => (Array.isArray(x) ? x : []);
/** Dòng `o` của bảng Người `t` phải ở lại máy thu: người, hay chính dòng nguồn S03 ấy, không chứng được nguồn ngoài tin ảnh. */
export function dongChiTuTinAnh(t, o, n) {
  const k = o[COT_NGUOI[t]];
  const cuoi = n.cuoi(k);
  if (!n.ngoai.has(cuoi)) return true;
  if (t === "party_roles" && o.subject_key.startsWith("S03:")) return !(n.vaiNgoai.has(`${o.subject_key}|${cuoi}`) || n.tinNgoai.has(o.evidence?.offer_id));
  if (t === "party_aliases" && o.source === "S03") {
    if (o.kind === ALIAS_KIND.sdt) return !n.sdtNgoai.has(o.value);
    if (o.kind === ALIAS_KIND.ten) return o.value != null && !n.tenNgoai.has(`${cuoi}|${o.value}`); // tên mang tên nguồn đã về NULL
    // Mã tài khoản S03 không bao giờ lên: LOCAL_ONLY_ROWS và leakGate giữ, không phải luật này.
  }
  if (t === "party_contacts" && n.nguonCua.get(k) === "S03") {
    return !(n.lienHeNgoai.has(`${cuoi}|${o.value}`) || danhSach(o.evidence?.offer_ids).some((x) => n.tinNgoai.has(x))
      || danhSach(o.evidence?.post_ids).some((x) => n.baiChu.has(x)));
  }
  return false;
}

const TACH_MA = /[\s,;|"'()[\]{}]+/;
const laMaAnh = (v, n) => n.maAnh.has(v) || (TACH_MA.test(v) && v.split(TACH_MA).some((x) => n.maAnh.has(x)));
/** Mã của tin ảnh ở bất kỳ cấp nào của một ô (chữ, số, khoá JSON). */
function coMaAnh(v, n) {
  if (v == null || typeof v === "boolean") return false;
  if (typeof v !== "object") return laMaAnh(String(v), n);
  if (Array.isArray(v)) return v.some((x) => coMaAnh(x, n));
  return Object.entries(v).some(([k, x]) => laMaAnh(k, n) || coMaAnh(x, n));
}
/** Ô JSON sau khi gỡ mọi phần tử và khoá mang mã tin ảnh. */
function boMaAnh(v, n) {
  if (Array.isArray(v)) return v.filter((x) => typeof x === "object" || !coMaAnh(x, n)).map((x) => boMaAnh(x, n));
  if (v == null || typeof v !== "object") return v;
  return Object.fromEntries(Object.entries(v).filter(([k, x]) => !laMaAnh(k, n) && (typeof x === "object" || !coMaAnh(x, n))).map(([k, x]) => [k, boMaAnh(x, n)]));
}
/** Cột của dòng còn mang mã tin ảnh. Cột số đếm và khoá số không phải ô chữ nên chỉ soát trong ô JSON. */
const cotMangMaAnh = (o, n) => Object.keys(o).filter((c) => (typeof o[c] === "string" || typeof o[c] === "object") && coMaAnh(o[c], n));
const laDongS03 = (t, o, n) => (t === "party_roles" ? o.subject_key.startsWith("S03:") : t === "party_activity_stats" ? o.source === "S03" : n.nguonCua.get(o[COT_NGUOI[t]]) === "S03");
/** Cột, khoá JSON của dòng chưa khai trong COT_SOAT_NGUOI. */
function chuaKhai(t, o, n) {
  const { cot, json } = COT_SOAT_NGUOI[t];
  const ra = Object.keys(o).filter((c) => !cot.includes(c) && !(c in json));
  for (const [c, khoa] of Object.entries(json)) {
    if (o[c] && typeof o[c] === "object" && laDongS03(t, o, n)) ra.push(...Object.keys(o[c]).filter((k) => !khoa.includes(k)).map((k) => `${c}.${k}`));
  }
  return ra;
}

/** Bỏ khỏi payload các dòng phải ở lại; dòng còn đi thì ô JSON gỡ mã tin, mã bài ảnh. Trả số dòng ở lại theo bảng. */
export function locNguoiTinAnh(data, n) {
  const oLai = {};
  for (const t of Object.keys(COT_NGUOI)) {
    const rows = data.get(t);
    if (!rows?.length) continue;
    const di = [];
    for (const j of rows) {
      const o = JSON.parse(j);
      if (dongChiTuTinAnh(t, o, n)) continue;
      const mang = cotMangMaAnh(o, n);
      if (mang.some((c) => !(c in COT_SOAT_NGUOI[t].json))) continue; // mã ở ô chữ: không gỡ từng phần được, cả dòng ở lại
      for (const c of mang) o[c] = boMaAnh(o[c], n);
      di.push(mang.length ? JSON.stringify(o) : j);
    }
    if (di.length < rows.length) oLai[t] = rows.length - di.length;
    data.set(t, di);
  }
  return oLai;
}
/** Bộ soát trước khi gửi, chạy trên dòng sắp nạp: «bảng = số dòng» phải ở lại, «bảng.cột = số dòng» còn mã tin ảnh, «bảng.cột chưa khai». */
export function soatNguoiTinAnh(data, n) {
  const loi = [];
  for (const t of Object.keys(COT_NGUOI)) {
    let so = 0;
    const theoCot = new Map();
    const la = new Set();
    for (const j of data.get(t) ?? []) {
      const o = JSON.parse(j);
      for (const c of chuaKhai(t, o, n)) la.add(c);
      if (dongChiTuTinAnh(t, o, n)) { so++; continue; }
      for (const c of cotMangMaAnh(o, n)) theoCot.set(c, (theoCot.get(c) ?? 0) + 1);
    }
    if (so) loi.push(`${t} = ${so}`);
    for (const [c, k] of theoCot) loi.push(`${t}.${c} = ${k}`);
    for (const c of la) loi.push(`${t}.${c} chưa khai`);
  }
  return loi;
}

/** PL22: đường đẩy riêng gửi ba bảng này, chỉ dòng của tin S03. Bảng con khác của tin (căn, hạng giá, ảnh) để lượt thường lo. */
export const BANG_RIENG = Object.freeze(["sale_offers", "offer_area_band", "offer_registry_link"]);
const TIN_S03 = `SELECT ${q("offer_id")} FROM ${q("sale_offers")} WHERE ${q("source")} = 'S03'`;

/** Lõi của childFilterSql: bảng con theo cha sống, dòng chỉ ở máy thu, tin đọc từ ảnh khi `coAnh`, riêng tin S03 khi `chiS03` (PL22). */
function locDongDoc(table, { coAnh = false, chiS03 = false } = {}) {
  const p = CHILD_OF_LIVE[table];
  const dk = [
    p && `${q(p[0])} IN (SELECT ${q(p[2])} FROM ${q(p[1])})`,
    LOCAL_ONLY_ROWS[table],
    coAnh && IMAGE_ONLY_ROWS[table],
    chiS03 && `${q("offer_id")} IN (${TIN_S03})`,
  ].filter(Boolean);
  return dk.length ? ` WHERE ${dk.join(" AND ")}` : "";
}

/** Mệnh đề WHERE của câu đọc local: bảng con theo cha sống, bảng có dòng chỉ ở máy thu thì loại dòng đó (rỗng với bảng khác). */
export function childFilterSql(table, opts = {}) {
  return locDongDoc(table, opts);
}

/** Câu đọc local của một bảng sync: danh sách cột đã lọc + lọc cha sống. */
export function localReadSql(table, list, opts = {}) {
  // Tên bọc trùng hàm mô-đun có chủ ý: dòng dưới giữ nguyên văn bản trước GT9, vì đột biến SDT-AC-5
  // (scripts/sdt-trong-duong.itest.mjs) thay đúng chuỗi ấy trên bản sao.
  const childFilterSql = (t) => locDongDoc(t, opts);
  return `SELECT row_to_json(x)::text AS j FROM (SELECT ${list || "1 AS _"} FROM ${q(table)}${childFilterSql(table)}) x`;
}

/** Kế hoạch tráo trên tên cloud: thứ tự INSERT cha trước con, DELETE ngược lại; `keep` =
 * bảng FILL bị một bảng NGOÀI FILL tham chiếu → UPSERT theo khoá chính + xoá dòng thừa. */
export function planTables({ fill, fks, pks }) {
  const inFill = new Set(fill);
  const parents = new Map(fill.map((t) => [t, new Set()]));
  const keep = {};
  for (const { src, dst } of fks) {
    if (!inFill.has(dst)) continue;
    if (!inFill.has(src)) {
      if (!pks[dst]?.length) throw new Error(`bảng giữ-chỗ ${dst} không có khoá chính`);
      keep[dst] = pks[dst];
    } else if (src !== dst) {
      parents.get(src).add(dst);
    }
  }
  const insertOrder = [];
  const done = new Set();
  while (insertOrder.length < fill.length) {
    const next = fill.find((t) => !done.has(t) && [...parents.get(t)].every((p) => done.has(p)));
    if (!next) {
      const left = fill.filter((t) => !done.has(t));
      throw new Error(`vòng FK giữa các bảng sync: ${left.join(", ")}`);
    }
    insertOrder.push(next);
    done.add(next);
  }
  return { insertOrder, deleteOrder: [...insertOrder].reverse(), keep };
}

/** Chia dòng (chuỗi JSON hoặc object) thành các mảng JSON sao cho thân yêu cầu (SQL đã
 * JSON hoá) ≤ maxBytes. */
export function chunkRows(rows, maxBytes) {
  const out = [];
  let cur = [];
  let size = 2;
  for (const row of rows) {
    const s = typeof row === "string" ? row : JSON.stringify(row);
    const b = Buffer.byteLength(JSON.stringify(s)) + 1;
    if (b + 2 > maxBytes) throw new Error(`dòng quá lớn: ${b} byte > ${maxBytes}`);
    if (size + b > maxBytes && cur.length) {
      out.push(`[${cur.join(",")}]`);
      cur = [];
      size = 2;
    }
    cur.push(s);
    size += b;
  }
  if (cur.length) out.push(`[${cur.join(",")}]`);
  return out;
}

export const dollarTag = (runId) => `$sync_${runId.replace(/[^A-Za-z0-9]/g, "")}$`;
export function assertNoTag(text, tag) {
  if (text.includes(tag)) throw new Error(`dữ liệu chứa thẻ dollar-quote ${tag} — dừng`);
}

export function stageInsertSql(runId, tbl, json, tag) {
  if (!SAFE.test(runId) || !SAFE.test(tbl)) throw new Error(`run_id/tbl không hợp lệ: ${runId} ${tbl}`);
  assertNoTag(json, tag);
  return `INSERT INTO sync_stage.rows (run_id, tbl, payload)
SELECT ${lit(runId)}, ${lit(tbl)}, x FROM jsonb_array_elements(${tag}${json}${tag}::jsonb) x`;
}

/** HT47: hạn của giao dịch tráo (giây) — một hàm cho cả hai đường; đường mgmt vẫn bị cổng cắt ở ~100 s. */
export const SWAP_TIMEOUT_S = 300;
/** HT47 AC-6: tráo quá ngưỡng này (giây) thì WARN và ghi vào trạng thái tráo cho ops_heartbeat. */
export const SWAP_CHAM_S = 75;

/**
 * HT10 AC-6: câu cuối trước COMMIT. `statement_timeout` tính lại ở từng câu, nên câu chờ khoá và các câu dọn ngoài khối DO không cộng
 * vào nhau; câu này đo từ đầu giao dịch tới đây và ném 57014 khi tổng vượt hạn — cả giao dịch lùi.
 */
export function kiemHanSql(timeoutS) {
  return `DO $han$ BEGIN
  IF clock_timestamp() - transaction_timestamp() > interval '${Number(timeoutS)} seconds' THEN
    RAISE EXCEPTION 'tổng thời gian tráo vượt ${Number(timeoutS)} s' USING ERRCODE = '57014';
  END IF;
END $han$;`;
}

/** MỘT chuỗi BEGIN … COMMIT tráo toàn bộ bảng sync (tên cloud). `columns[t]` = cột chung
 * local∩cloud đã gửi; `counts[t]` = số dòng đã nạp; `pause` > 0 = móc thử giữ giao dịch mở;
 * `timeoutS` chỉ cho lối thử (ca quá hạn của AC-6) — đường chạy thật dùng SWAP_TIMEOUT_S. */
export function buildSwapSql({ runId, readAt, plan, counts, columns, pause = 0, timeoutS = SWAP_TIMEOUT_S }) {
  if (!SAFE.test(runId)) throw new Error(`run_id không hợp lệ: ${runId}`);
  const src = (t) =>
    `FROM sync_stage.rows s, jsonb_populate_record(NULL::public.${q(t)}, s.payload) r
     WHERE s.run_id = ${lit(runId)} AND s.tbl = ${lit(t)}`;
  const lines = [
    "BEGIN;",
    `SET LOCAL statement_timeout = '${Number(timeoutS)}s';`,
    `SELECT pg_advisory_xact_lock(${ADVISORY_KEY});`,
  ];
  const checks = plan.insertOrder
    .map(
      (t) => `  SELECT count(*) INTO n FROM sync_stage.rows WHERE run_id = ${lit(runId)} AND tbl = ${lit(t)};
  IF n <> ${Number(counts[t] ?? 0)} THEN RAISE EXCEPTION 'staging lệch ${t}: % ≠ ${Number(counts[t] ?? 0)}', n; END IF;`,
    )
    .join("\n");
  // HT10 AC-6 (M5.MSA S4 vòng 1 #2): kiểm, xoá, chèn, xoá bù nằm trong MỘT khối DO để `statement_timeout` (trần còn lại) tính
  // trên cả thân — câu rời thì trần tính từng câu và tổng vượt trần vẫn COMMIT. Chữ từng câu giữ nguyên, chỉ thụt vào khối.
  const than = [];
  for (const t of plan.deleteOrder) if (!plan.keep[t]) than.push(`DELETE FROM public.${q(t)};`);
  if (pause > 0) than.push(`PERFORM pg_sleep(${Number(pause)});`);
  for (const t of plan.insertOrder) {
    const cols = columns[t];
    if (!cols?.length) continue;
    const list = cols.map(q).join(", ");
    const sel = cols.map((c) => `r.${q(c)}`).join(", ");
    let stmt = `INSERT INTO public.${q(t)} (${list}) SELECT ${sel} ${src(t)}`;
    const pk = plan.keep[t];
    if (pk) {
      const rest = cols.filter((c) => !pk.includes(c));
      stmt += ` ON CONFLICT (${pk.map(q).join(", ")}) DO ${
        rest.length ? `UPDATE SET ${rest.map((c) => `${q(c)} = EXCLUDED.${q(c)}`).join(", ")}` : "NOTHING"
      }`;
    }
    than.push(`${stmt};`);
  }
  for (const t of plan.insertOrder) {
    const pk = plan.keep[t];
    if (!pk) continue;
    const match = pk.map((c) => `r.${q(c)} = d.${q(c)}`).join(" AND ");
    than.push(`DELETE FROM public.${q(t)} d WHERE NOT EXISTS (SELECT 1 ${src(t)} AND ${match});`);
  }
  lines.push(`DO $chk$ DECLARE n bigint; BEGIN
  IF EXISTS (SELECT 1 FROM sync_stage.swaps WHERE read_at > ${lit(readAt)}::timestamptz) THEN
    RAISE EXCEPTION 'lượt ${runId} cũ hơn lượt đã tráo — bỏ';
  END IF;
${checks}
${than.map((x) => `  ${x}`).join("\n")}
END $chk$;`);
  lines.push(
    `INSERT INTO sync_stage.swaps (run_id, read_at) VALUES (${lit(runId)}, ${lit(readAt)}::timestamptz);`,
    "DELETE FROM sync_stage.swaps WHERE swapped_at < now() - interval '7 days';",
    `DELETE FROM sync_stage.rows WHERE run_id = ${lit(runId)};`,
    kiemHanSql(timeoutS),
    "COMMIT;",
  );
  return lines.join("\n");
}

/** HT10 AC-6: trần riêng của leak gate sau COMMIT (giây). */
export const LEAK_GATE_TRAN_S = 45;
/** HT115: cổng soát không được trả lời thì chờ ngần này giây rồi soát lại; số phần tử là số lần thử lại. */
export const SOAT_LAI_CHO_S = [2, 4];

/** HT10: khoá của bảng mà cloud không khai khoá chính (ở máy thu là view; bảng cloud của chúng giữ cột này làm khoá). Tên cloud. */
export const KHOA_VIEW = Object.freeze({ sale_offers: ["offer_id"], listings: ["id"], sellers: ["phone_hash"], party_aliases: ["id"] });

/** HT10: khoá chính theo catalog MÁY THU cho lượt khô (không đọc catalog cloud); view lấy KHOA_VIEW. Trả { bảng cloud: [cột] }. */
export async function khoaMayThu(local, fill, cloudOf) {
  const { rows } = await local.query(
    `SELECT c.relname AS t, a.attname AS c FROM pg_index i JOIN pg_class c ON c.oid = i.indrelid
       JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
      WHERE i.indisprimary AND c.relnamespace = 'public'::regnamespace AND c.relname = ANY($1)
      ORDER BY c.relname, array_position(i.indkey::int2[], a.attnum)`,
    [fill],
  );
  const o = {};
  for (const r of rows) (o[cloudOf.get(r.t)] ??= []).push(r.c);
  return o;
}

/**
 * HT10 AC-2: dòng cha ĐỔI (có trong sổ, băm khác) bị xoá rồi chèn lại — CASCADE kéo dòng con đi theo, NO ACTION thì chặn. Nên mọi
 * dòng con (bảng FILL có khoá ngoại tới cha) trỏ vào cha đổi cũng được gửi lại. Đi theo thứ tự cha trước con để cháu theo con.
 * Sửa `bangSo` tại chỗ (thêm vào gui/guiPk); trả số dòng con đã thêm. Khoá ngoại không trỏ đúng khoá chính của cha → ném.
 * `giu` = plan.keep: bảng giữ-chỗ sửa tại chỗ (ON CONFLICT DO UPDATE), dòng cha không bị xoá nên con không phải gửi lại (HT85: sửa một khu mà kéo
 * mọi tin và đêm của khu ấy thì lượt nào cũng quá N).
 */
export function keoCon({ bangSo, day, so, fkCot, thuTu, giu = {} }) {
  let them = 0;
  for (const cha of thuTu) {
    const bc = bangSo.get(cha);
    if (!bc || giu[cha]) continue;
    const coSo = so.bang.get(cha) ?? new Map();
    const doi = new Set(bc.guiPk.filter((pk) => coSo.has(pk)));
    if (!doi.size) continue;
    // Tự trỏ chạy trước: con thêm vào `doi` qua nó cũng kéo dòng con ở bảng khác.
    for (const f of [...fkCot].sort((x, y) => Number(y.src === cha) - Number(x.src === cha))) {
      if (f.dst !== cha || !bangSo.has(f.src)) continue;
      if (f.cotCha.join("\u0000") !== bc.pkCols.join("\u0000")) {
        throw new PhaseError("read", `khoá ngoại ${f.src} → ${cha} không trỏ đúng khoá chính — không gửi lại dòng con được`);
      }
      const b = bangSo.get(f.src);
      const da = new Set(b.guiPk);
      // Khoá ngoại tự trỏ (asset_nodes.parent_id, NO ACTION): con của nút đổi cũng gửi lại, và con của con — lặp tới khi không
      // thêm. Cha, con, cháu cùng bị xoá trong MỘT câu DELETE và chèn lại trong MỘT câu INSERT, nên kiểm khoá ngoại cuối câu qua
      // (M5.MSA, HT10 S4 vòng 1 #1: bỏ tự trỏ thì sửa một nút cha có con → 23503, mọi lượt sau lặp lỗi).
      const tuTro = f.src === cha;
      for (let lap = true; lap; ) {
        lap = false;
        for (const j of day.get(f.src) ?? []) {
          const o = {};
          for (const { k, a, b: e } of tachDong(j)) o[k] = j.slice(a, e);
          if (f.cotCon.some((c) => o[c] === undefined || o[c] === "null")) continue;
          const khoa = `{${f.cotCha.map((c, i) => `${JSON.stringify(c)}:${o[f.cotCon[i]]}`).join(",")}}`;
          if (!doi.has(khoa)) continue;
          const { pk } = khoaVaBam(j, b.pkCols, COT_GIO_CHUNG[f.src] ?? []);
          if (da.has(pk)) continue;
          b.gui.push(j);
          b.guiPk.push(pk);
          da.add(pk);
          them++;
          if (tuTro) {
            doi.add(pk);
            lap = true;
          }
        }
      }
    }
  }
  return them;
}

/** HT85 AC-4: mã lượt gần nhất cloud đã nhận (câu tráo ghi nó trong cùng giao dịch với dữ liệu). */
export const DAU_CLOUD_SQL = "SELECT run_id FROM sync_stage.swaps ORDER BY read_at DESC LIMIT 1";

/**
 * HT10: MỘT chuỗi BEGIN … COMMIT tráo theo khoá cho lượt tăng dần. Thân (kiểm lượt, kiểm staging, xoá, chèn) gói trong MỘT khối
 * `DO` để `statement_timeout` (= `timeoutS`, phần trần còn lại) tính trên cả thân. Xoá theo thứ tự con trước cha: bảng thường xoá
 * khoá vắng (`-<bảng>`) và khoá dòng gửi (`<bảng>`); bảng giữ-chỗ chỉ xoá khoá vắng rồi chèn `ON CONFLICT … DO UPDATE` như đường
 * trọn. Chèn cha trước con. `gui[t]`, `xoa[t]` = số dòng đã nạp dưới hai tên; `pks[t]` = cột khoá; `pause` = móc thử trong khối.
 * `dauTruoc` (HT85 AC-4): mã lượt cloud đang giữ lúc lượt này bắt đầu. Câu ghi của một lượt cũ có thể COMMIT muộn, sau khi lượt này đã so sổ:
 * mã đổi thì phần đổi tính trên sổ cũ không còn đúng → lùi. `undefined` = bên gọi không hỏi mã.
 */
export function buildDeltaSwapSql({ runId, readAt, plan, columns, pks, gui, xoa, pause = 0, timeoutS, dauTruoc }) {
  if (!SAFE.test(runId)) throw new Error(`run_id không hợp lệ: ${runId}`);
  const n = (o, t) => Number(o[t] ?? 0);
  const src = (t, dk) =>
    `FROM sync_stage.rows s, jsonb_populate_record(NULL::public.${q(t)}, s.payload) r
       WHERE s.run_id = ${lit(runId)} AND s.tbl ${dk}`;
  const than = [
    `  IF EXISTS (SELECT 1 FROM sync_stage.swaps WHERE read_at > ${lit(readAt)}::timestamptz) THEN
    RAISE EXCEPTION 'lượt ${runId} cũ hơn lượt đã tráo — bỏ';
  END IF;`,
  ];
  if (dauTruoc !== undefined) {
    than.push(`  IF (${DAU_CLOUD_SQL}) IS DISTINCT FROM ${dauTruoc === null ? "NULL" : lit(dauTruoc)} THEN
    RAISE EXCEPTION 'mã lượt trên cloud đổi từ lúc bắt đầu — bỏ';
  END IF;`);
  }
  for (const t of plan.insertOrder) {
    for (const [ten, so] of [[t, n(gui, t)], [`-${t}`, n(xoa, t)]]) {
      than.push(`  SELECT count(*) INTO n FROM sync_stage.rows WHERE run_id = ${lit(runId)} AND tbl = ${lit(ten)};
  IF n <> ${so} THEN RAISE EXCEPTION 'staging lệch ${ten}: % ≠ ${so}', n; END IF;`);
    }
  }
  for (const t of plan.deleteOrder) {
    const keep = !!plan.keep[t];
    const pk = pks[t];
    // HT10 vòng 4: bảng không khoá (không phải giữ-chỗ — giữ-chỗ luôn có khoá) tráo trọn riêng: xoá hết, rồi chèn mọi dòng đã nạp.
    if (!pk?.length) {
      if (keep) throw new Error(`bảng giữ-chỗ ${t} không có khoá — không tráo được`);
      if (!Object.hasOwn(gui, t)) continue;   // lượt không đọc bảng này → không đụng
      than.push(`  DELETE FROM public.${q(t)};`);
      continue;
    }
    if (!(n(xoa, t) || (!keep && n(gui, t)))) continue;
    const dk = keep ? `= ${lit(`-${t}`)}` : `IN (${lit(t)}, ${lit(`-${t}`)})`;
    than.push(`  DELETE FROM public.${q(t)} d USING sync_stage.rows s, jsonb_populate_record(NULL::public.${q(t)}, s.payload) r
   WHERE s.run_id = ${lit(runId)} AND s.tbl ${dk} AND ${pk.map((c) => `d.${q(c)} = r.${q(c)}`).join(" AND ")};`);
  }
  if (pause > 0) than.push(`  PERFORM pg_sleep(${Number(pause)});`);
  for (const t of plan.insertOrder) {
    const cols = columns[t];
    if (!cols?.length || !n(gui, t)) continue;
    let stmt = `  INSERT INTO public.${q(t)} (${cols.map(q).join(", ")}) SELECT ${cols.map((c) => `r.${q(c)}`).join(", ")} ${src(t, `= ${lit(t)}`)}`;
    const pk = plan.keep[t];
    if (pk) {
      const rest = cols.filter((c) => !pk.includes(c));
      stmt += ` ON CONFLICT (${pk.map(q).join(", ")}) DO ${rest.length ? `UPDATE SET ${rest.map((c) => `${q(c)} = EXCLUDED.${q(c)}`).join(", ")}` : "NOTHING"}`;
    }
    than.push(`${stmt};`);
  }
  return [
    "BEGIN;",
    `SET LOCAL statement_timeout = '${Number(timeoutS)}s';`,
    `SELECT pg_advisory_xact_lock(${ADVISORY_KEY});`,
    `DO $tang$ DECLARE n bigint; BEGIN\n${than.join("\n")}\nEND $tang$;`,
    `INSERT INTO sync_stage.swaps (run_id, read_at) VALUES (${lit(runId)}, ${lit(readAt)}::timestamptz);`,
    "DELETE FROM sync_stage.swaps WHERE swapped_at < now() - interval '7 days';",
    `DELETE FROM sync_stage.rows WHERE run_id = ${lit(runId)};`,
    kiemHanSql(timeoutS),
    "COMMIT;",
  ].join("\n");
}

/**
 * HT10 AC-4: lỗi của câu tráo chứng chắc Postgres đã LÙI giao dịch? Có mã SQLSTATE 5 ký tự thì thường là có — trừ ba lớp mà kết nối
 * có thể đứt sau COMMIT: 08xxx (lỗi kết nối), 57P01/57P02/57P03 (máy chủ tắt, khởi động lại), XXxxx (lỗi nội bộ, kể cả của pooler).
 * Không chắc → lượt kế so mã lượt trên cloud với sổ (HT85 AC-4; M5.MSA S4 vòng 1 #8). 57014 (statement_timeout) vẫn là đã lùi.
 */
export function daLuiChac(code) {
  const c = String(code ?? "");
  return /^[0-9A-Z]{5}$/.test(c) && !/^(08|57P|XX)/.test(c);
}

/** Thay mọi lần xuất hiện của mật khẩu bằng *** (thông điệp lỗi của pg có thể nhắc lại chuỗi đã nhận). */
export function anMatKhau(s, matKhau) {
  const t = String(s ?? "");
  return matKhau ? t.split(matKhau).join("***") : t;
}

/** HT47: gốc chứng chỉ của pooler Supabase («Supabase Root 2021 CA», sha256 80:70:25:AD:…:CA:FA — hồ sơ áp mục 6). Pooler trình chuỗi
 *  riêng tự ký; CA hệ thống không kiểm được. Nối luôn kiểm chuỗi + tên máy theo gốc này (hoặc SYNC_SWAP_CA nếu khai). */
export const SWAP_CA_MAC_DINH = path.join(path.dirname(fileURLToPath(import.meta.url)), "certs/supabase-root-2021.crt");

/** HT47: khoá kết nối đường tráo từ nội dung cloud.env. Đủ ba khoá → { host, port, user, password, ca }; thiếu → { vang: lý do }.
 *  Không ráp chuỗi kết nối ở đâu (thông điệp lỗi của pg không bao giờ mang nguyên chuỗi). */
export function swapKhoa(envText = "", envProc = {}) {
  const doc = (k) => envProc[k] ?? envText.match(new RegExp(`^${k}=(\\S+)`, "m"))?.[1];
  const host = doc("SYNC_SWAP_HOST");
  const user = doc("SYNC_SWAP_USER");
  const password = doc("SYNC_SWAP_PASSWORD");
  const thieu = [["SYNC_SWAP_HOST", host], ["SYNC_SWAP_USER", user], ["SYNC_SWAP_PASSWORD", password]].filter(([, v]) => !v).map(([k]) => k);
  if (thieu.length) return { vang: `cloud.env chưa có ${thieu.join(", ")}` };
  return { host, port: Number(doc("SYNC_SWAP_PORT") ?? 5432), user, password, ca: doc("SYNC_SWAP_CA") ?? SWAP_CA_MAC_DINH };
}

/** HT47: kết nối Postgres cho riêng bước tráo — một kết nối mỗi lượt, đóng ngay sau bước tráo. `connect()` ném (đã ẩn mật khẩu)
 *  khi nối hay xác thực hỏng: lúc ấy CHƯA có BEGIN nào, lượt rơi về mgmt. `ssl`: mặc định TLS kiểm chứng chỉ (kèm CA từ
 *  SYNC_SWAP_CA nếu có); `ssl: false` chỉ cho DB thử ở máy. `ghi(sql)` (thử) nhận đúng câu đã gửi phía kết nối. */
export function swapPgConn(khoa, { Client = pg.Client, ssl, readCa = (f) => readFile(f, "utf8"), connectTimeoutMs = 15000, ghi = null } = {}) {
  const pw = khoa.password;
  // Che mật khẩu trong thông điệp nhưng GIỮ mã SQLSTATE: nhánh tráo phân biệt «Postgres đã lùi» (có mã) với «không rõ đã COMMIT»
  // (không mã), và nhận 57014 là quá trần — mất mã thì lỗi SQL thường cũng đánh sổ hỏng (HT10 M5 vòng 1: AC-4, AC-6 đỏ).
  const an = (e) => {
    const x = new Error(anMatKhau(e?.message ?? e, pw));
    if (e?.code) x.code = e.code;
    return x;
  };
  return {
    async connect() {
      const tls = ssl !== undefined ? ssl : { rejectUnauthorized: true, ...(khoa.ca ? { ca: await readCa(khoa.ca) } : {}) };
      const c = new Client({
        host: khoa.host, port: khoa.port, user: khoa.user, password: pw, database: khoa.database ?? "postgres",
        ssl: tls, connectionTimeoutMillis: connectTimeoutMs, application_name: "onehub-sync-swap",
      });
      c.on?.("error", () => {});
      try {
        await c.connect();
      } catch (e) {
        await c.end().catch(() => {});
        throw an(e);
      }
      return {
        async query(sql) {
          ghi?.(sql);
          try {
            return await c.query(sql);
          } catch (e) {
            throw an(e);
          }
        },
        /** Nhánh lỗi: ROLLBACK (giao dịch đã hỏng thì không sao) rồi đóng — không để phiên idle in transaction giữ khoá. */
        async lui() {
          await c.query("ROLLBACK").catch(() => {});
          await c.end().catch(() => {});
        },
        async dong() {
          await c.end().catch(() => {});
        },
      };
    },
  };
}

/** Token định danh nguồn đầu tiên xuất hiện trong text, hoặc null. Đi qua bộ soát tầng A chung (pipeline/lib/tier-a-guard.mjs,
 * NT2) — cùng lõi khớp với push-ops-facts: gập dấu, bản viết liền, token ngắn (< 4 ký tự) chỉ trúng khi đứng riêng một từ. */
export function scanSourceNames(text, tokens) {
  const hit = guardValues(text, entriesFromTokens(tokens))[0];
  return hit ? hit.code : null;
}

/** Mọi khoá (mọi tầng) của một giá trị JSON đã giải — để bộ soát giá trị đi qua cả khoá của cột jsonb. */
const khoaLong = (v) =>
  Array.isArray(v) ? v.flatMap(khoaLong) : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => [k, ...khoaLong(x)]) : [];

// ───── Che + soát mọi bảng FILL (HT26 sync-cloud-che-ten-nguon-moi-cot, Mạnh duyệt 25/11) ─────
// Đo 25/11: cloud giữ 3.743 ô mang tên nguồn ở 8 bảng.cột ngoài ba bảng người bán, và một ô S06 ở sale_offers.street_raw làm bộ chặn
// dừng 17 lượt liền. Nay: che MỌI ô của MỌI bảng FILL bằng hàm dùng chung của HT18 (pipeline/lib/che-ten-nguon-gia-tri.mjs), rồi bộ
// chặn soát MỌI bảng (fail-closed giữ nguyên). Khoá cấp dòng là TÊN CỘT lấy từ catalog — không che, không tính (airdna_id… ngoài phạm
// vi đổi tên, AC-8); khoá json lồng vẫn che và vẫn soát.

const NGOAI_ASCII = /[^\x00-\x7f]/;
const DAU_TACH_LOC = /(%[0-9a-f]{2}|[^\p{L}\p{N}])+/gu;

// AC2 che-nguon-chua-khoa-anh (Mạnh duyệt 11/12, Hỏi-1): khoá công khai và tên tệp do lệnh dựng ảnh sinh ngẫu nhiên. Che một đoạn
// của chúng là gãy khoá (CHECK cloud đỏ, cả lượt lùi) và gãy tên tệp (ảnh hỏng im lặng). Ô ĐÚNG khuôn máy sinh ở đúng hai cột này:
// bước che không sửa; bộ chặn cho qua khi mọi đoạn trùng tên nguồn dài tối đa TRAN_DOAN_CHUA ký tự, có đoạn dài hơn thì dừng lượt.
// Ô lệch khuôn, cột cùng tên ở bảng khác, mọi ô khác: che và soát như cũ. Import đặt trong mục này (ranh giới AC-7).
import { findSourceNames } from "./lib/mask-source-names.mjs";

export const TRAN_DOAN_CHUA = 5;
export const CHUA_KHUON = Object.freeze({
  media_public: Object.freeze({ media_key: /^[A-Za-z0-9_-]{22}$/, object_key: /^[A-Za-z0-9_-]{22}\.webp$/ }),
});
const dungKhuonChua = (chua, ct, k, v) => typeof v === "string" && Object.hasOwn(chua[ct] ?? {}, k) && chua[ct][k].test(v);

/** Bản soát của một dòng cho bộ chặn: ô đúng khuôn chừa mà mọi đoạn trùng ≤ TRAN_DOAN_CHUA → `null` (để lọc thô và khớp cụm qua
 *  ranh ô không ghép nó với ô kề); có đoạn dài hơn → `dai` = tên cột. Bảng không có trong `chua` → dòng nguyên văn. */
export function chuaDong(ct, j, entries, chua = CHUA_KHUON) {
  if (!chua[ct]) return { j, dai: null };
  const o = JSON.parse(j);
  let doi = false;
  for (const k of Object.keys(chua[ct])) {
    if (!dungKhuonChua(chua, ct, k, o[k])) continue;
    if (findSourceNames(o[k], entries).some((h) => h.end - h.start > TRAN_DOAN_CHUA)) return { j, dai: k };
    o[k] = null;
    doi = true;
  }
  return { j: doi ? JSON.stringify(o) : j, dai: null };
}

/** Bộ lọc thô của từ điển: biến thể đã gập (khớp mọi chỗ, không xét ranh từ) và bản bỏ hết dấu phân tách — TẬP TRÊN của
 *  findSourceNames (phủ cả khớp cụm của dòng khai cờ). Chỉ để bỏ qua nhanh chữ chắc chắn sạch; chữ qua lọc mới đi lõi. */
export function boLoc(entries) {
  const v = [...new Set(entries.flatMap((e) => nameVariants(e.realName, { wholeOnly: e.wholeOnly })))];
  const lien = [...new Set(v.map((x) => x.replace(/[^\p{L}\p{N}]+/gu, "")).filter((x) => x.length >= 3))];
  return { v, lien };
}

/** true khi chữ CÓ THỂ mang tên nguồn (lọc thô); false thì findSourceNames chắc chắn không trúng. Gập: NFC, chữ thường, bỏ dấu theo
 *  đúng bảng của fold(), bỏ dấu tổ hợp còn sót (bỏ ký tự chỉ làm lọc thô trúng nhiều hơn, không ít hơn). */
export function quaLoc(s, loc) {
  let f = String(s).toLowerCase();
  if (NGOAI_ASCII.test(f)) {
    let o = "";
    for (const ch of f.normalize("NFC")) o += FOLD_MAP.get(ch) ?? ch;
    f = o.replace(/\p{M}/gu, "");
  }
  for (const x of loc.v) if (f.includes(x)) return true;
  if (!loc.lien.length) return false;
  const g = f.replace(DAU_TACH_LOC, "");
  for (const x of loc.lien) if (g.includes(x)) return true;
  return false;
}

/** Mọi chữ của một giá trị đã giải (chuỗi, khoá lồng, số) — cho lọc thô trên bản đã giải (chuỗi thô thoát «\\n» thì lọc trên thô hụt). */
function chuoiGiai(v, out = []) {
  if (typeof v === "string") out.push(v);
  else if (typeof v === "number") out.push(String(v));
  else if (Array.isArray(v)) for (const x of v) chuoiGiai(x, out);
  else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) { out.push(k); chuoiGiai(x, out); }
  return out;
}


/** Lọc thô cả dòng, bỏ khoá cấp dòng là tên cột (`cot`). `khoaTrung` = tên cột tự qua lọc thô (airdna_id…): xoá chúng khỏi chuỗi thô
 *  và lọc thêm trên bản đã giải (khoá lồng trùng tên cột vẫn được nhìn). */
function dongQuaLoc(j, cot, khoaTrung, loc) {
  if (!khoaTrung.length && !j.includes("\\")) return quaLoc(j, loc);
  let jb = j;
  for (const k of khoaTrung) jb = jb.split(`${JSON.stringify(k)}:`).join('"":');
  if (quaLoc(jb, loc)) return true;
  const parts = [];
  for (const [k, v] of Object.entries(JSON.parse(j))) {
    if (!cot.has(k)) parts.push(k);
    chuoiGiai(v, parts);
  }
  return quaLoc(parts.join("\u0001"), loc);
}

const khoaTrungCua = (cot, loc) => [...cot].filter((k) => quaLoc(k, loc));

/**
 * Che MỘT dòng JSON (row_to_json) của bảng cloud `ct`: ô chữ/json/mảng trúng tên nguồn đi qua cheO (chữ → mã S0x, URL đứng riêng →
 * null, phần tử URL trong mảng bị bỏ, khoá/giá trị json → mã); ô không trúng giữ nguyên từng byte; khoá cấp dòng không đổi. Số json
 * giữ nguyên chữ số (docJson). `dem["ct.cot"]` cộng một cho mỗi ô bị che. `cheOImpl` chỉ cho lối thử (ca đột biến).
 */
export function cheDong(j, { entries, loc = boLoc(entries), cot = new Set(), khoaTrung = khoaTrungCua(cot, loc), ct = "?", dem = {}, cheOImpl = cheO, chua = CHUA_KHUON }) {
  if (!dongQuaLoc(j, cot, khoaTrung, loc)) return j;
  let out = null;
  let at = 0;
  for (const { k, a, b } of tachDong(j)) {
    const c0 = j.charCodeAt(a);
    if (c0 !== 34 && c0 !== 123 && c0 !== 91) continue; // số, true/false/null: không mang chữ
    const raw = j.slice(a, b);
    if (c0 === 34 && chua[ct] && dungKhuonChua(chua, ct, k, JSON.parse(raw))) continue; // AC2: ô khoá ảnh đúng khuôn — không che
    if (!(raw.includes("\\") ? quaLoc(chuoiGiai(JSON.parse(raw)).join("\u0001"), loc) : quaLoc(raw, loc))) continue;
    const { giaTri, soCho } = cheOImpl(docJson(raw), entries, { cot: k });
    if (!soCho) continue;
    out = (out ?? "") + j.slice(at, a) + (giaTri === null ? "null" : JSON.stringify(giaTri));
    at = b;
    dem[`${ct}.${k}`] = (dem[`${ct}.${k}`] ?? 0) + 1;
  }
  return out === null ? j : out + j.slice(at);
}

/** Che tại chỗ mọi dòng của mọi bảng trong `data` (tên cloud → dòng JSON). `columns[ct]` = tên cột đã gửi (khoá cấp dòng). Trả
 *  { "ct.cot": số ô đã che }. Từ điển rỗng → ném (không biết tên thì không được coi là đã che). */
export function cheDuLieu(data, entries, { columns = {}, cheOImpl = cheO, chua = CHUA_KHUON } = {}) {
  if (!entries?.length) throw new PhaseError("che", "không có từ điển tên nguồn — không che được, không gửi");
  const loc = boLoc(entries);
  const dem = {};
  for (const [ct, rows] of data) {
    const cot = new Set(columns[ct] ?? []);
    const khoaTrung = khoaTrungCua(cot, loc);
    for (let i = 0; i < rows.length; i++) rows[i] = cheDong(rows[i], { entries, loc, cot, khoaTrung, ct, dem, cheOImpl, chua });
  }
  return dem;
}

/** Dòng cảnh báo của lượt: số ô đã che theo bảng.cột, không bao giờ chứa giá trị. null khi không che gì. */
export function cheWarning(dem) {
  const ds = Object.entries(dem).filter(([, n]) => n > 0).sort(([a], [b]) => a.localeCompare(b));
  return ds.length ? `che tên nguồn ${ds.reduce((s, [, n]) => s + n, 0)} ô: ${ds.map(([k, n]) => `${k} ${n}`).join(", ")}` : null;
}

/**
 * Bộ chặn trước khi gửi: soát MỌI bảng trong `data` (tên cloud → dòng JSON), trúng là dừng, không dòng nào rời máy. `columns[ct]` =
 * tên cột của bảng (catalog): khoá cấp dòng mang tên ấy không tính (AC-8); bảng không khai cột thì mọi khoá đều soát (như bản cũ).
 * Ba cách soát mỗi dòng, trúng một là dừng (giữ từ bản 19/11, không hẹp hơn): (1) chuỗi JSON thô — bắt khoá lồng và mảnh kề nhau;
 * (2) từng giá trị đã giải — cụm «ten\\nhai» chỉ khớp sau khi giải; (3) khoá lồng đã giải. Lọc thô (tập trên của lõi) đứng trước để
 * dòng sạch không tốn lõi.
 */
export function assertNoSourceNames(data, tokens, { columns, chua = CHUA_KHUON } = {}) {
  const entries = entriesFromTokens(tokens);
  if (!entries.length) throw new PhaseError("scan", "không có token tên nguồn — không soát được, không gửi");
  const loc = boLoc(entries);
  for (const [ct, rows] of data) {
    const cot = new Set(columns?.[ct] ?? []);
    const khoaTrung = khoaTrungCua(cot, loc);
    for (const j0 of rows) {
      // AC2: ô khoá ảnh đúng khuôn — đoạn trùng ngắn cho qua (soát phần còn lại của dòng), đoạn dài thì dừng.
      const { j, dai } = chuaDong(ct, j0, entries, chua);
      if (dai) throw new PhaseError("scan", `khoá ở ${ct}.${dai} mang đoạn trùng dài tên nguồn (≥ ${TRAN_DOAN_CHUA + 1} ký tự) — dừng trước khi gửi, không dòng nào rời máy`);
      if (!dongQuaLoc(j, cot, khoaTrung, loc)) continue;
      const ds = Object.entries(JSON.parse(j));
      const tho = cot.size ? JSON.stringify(ds.map(([k, v]) => (cot.has(k) ? [v] : [k, v]))) : j;
      const giaTri = ds.flatMap(([k, v]) => (cot.has(k) ? [v] : [k, v]));
      if (!scanSourceNames(tho, tokens) && !guardValues(giaTri, entries).length && !guardValues(khoaLong(giaTri), entries).length) continue;
      const trung = ds.find(
        ([k, v]) =>
          (!cot.has(k) && scanSourceNames(k, tokens)) ||
          (v != null && (scanSourceNames(JSON.stringify(v), tokens) || guardValues([v, khoaLong(v)], entries).length)),
      );
      // Khoá cấp dòng ngoài danh mục cột mà trúng: không in chính khoá (nó là tên nguồn).
      const col = !trung ? "?" : !cot.has(trung[0]) && scanSourceNames(trung[0], tokens) ? "<khoá ngoài danh mục cột>" : trung[0];
      throw new PhaseError("scan", `giá trị mang định danh nguồn (tầng A) ở ${ct}.${col} — dừng trước khi gửi, không dòng nào rời máy`);
    }
  }
}

class PhaseError extends Error {
  constructor(phase, message, swap = null) {
    super(message);
    this.phase = phase;
    this.swap = swap;
  }
}
/** HT115: lỗi ở pha trước khi gửi (catalog, gate). Không tới được cloud thì dòng hỏng nói mã lý do và «chưa gửi gì» — thước «Đồng bộ cloud»
 *  (scripts/check-freshness.mjs) đọc đúng cụm cuối ấy; chữ gốc của lý do có thể mang địa chỉ nên không in. Lỗi khác giữ nguyên chữ. */
function loiTruocGui(pha, e) {
  if (!e.khongToi) return new PhaseError(pha, e.message);
  return Object.assign(new PhaseError(pha, `fetch failed — không tới được cloud (${e.khongToi}), chưa gửi gì`), { khongToi: e.khongToi });
}

/** HT47 AC-6: trạng thái bước tráo của lượt cuối (đường, giây, chậm, kết cục) — push-ops-facts chở lên ops_heartbeat. */
export const SWAP_STATE_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "logs/cloud-sync-swap.json");

/** exec(sql) qua Management API. Thử lại 429/502/503/504 có lùi; `{ retry: false }` cho
 * lời gọi không lặp được (tráo — đã COMMIT mà lặp lại sẽ báo lỗi giả).
 * HT115: chỗ duy nhất phân loại lỗi, bên sau đọc dấu chứ không đoán từ chữ. `khongToi: <mã>` = không nhận trọn câu trả lời; `loiMayChu: <số>` =
 * 429 hay 5xx mà thân không mang mã lỗi của DB. Lỗi khác, kể cả thân trả lời không phải JSON, không mang dấu. */
export function mgmtExec(token, { fetchImpl = fetch, retries = 4, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), url = MGMT } = {}) {
  return async (query, { retry = true } = {}) => {
    for (let attempt = 0; ; attempt++) {
      let res, body;
      try {
        res = await fetchImpl(url, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
          body: JSON.stringify({ query }),
        });
        if (res.ok) return await res.json();
        body = (await res.text()).slice(0, 300);
      } catch (e) {
        if (e instanceof SyntaxError) throw e; // cloud đã trả lời, thân không phải JSON
        const ma = e.cause?.code;
        throw Object.assign(e, { khongToi: typeof ma === "string" && /^[A-Z][A-Z0-9_]+$/.test(ma) ? ma : "không rõ" });
      }
      if (retry && [429, 502, 503, 504].includes(res.status) && attempt < retries) {
        await sleep(1000 * 2 ** attempt);
        continue;
      }
      // Cổng trả lỗi của Postgres kèm SQLSTATE trong chữ: gắn vào `code` để bên gọi phân biệt được «đã lùi», «quá hạn» với đứt kết nối (HT85 AC-6).
      const ma = body.match(/\bERROR:\s+([0-9A-Z]{5}):/)?.[1];
      throw Object.assign(new Error(`mgmt ${res.status}: ${body}`), ma ? { code: ma } : res.status === 429 || res.status >= 500 ? { loiMayChu: res.status } : {});
    }
  };
}

const newRunId = () =>
  `${new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14)}-${randomBytes(3).toString("hex")}`;

/** Chạy fn trên items với n worker. Một job lỗi → mọi worker ngừng lấy job mới; chỉ trả về
 * (ném lỗi đầu tiên) khi MỌI worker đã dừng — để dọn staging sau đó không bị mẻ muộn ghi đè. */
export async function pool(items, n, fn) {
  let i = 0;
  let failed = null;
  const workers = Array.from({ length: Math.min(n, items.length) }, async () => {
    while (!failed && i < items.length) {
      const k = i++;
      try {
        await fn(items[k], k);
      } catch (e) {
        failed ??= e;
      }
    }
  });
  await Promise.allSettled(workers);
  if (failed) throw failed;
}

/**
 * NG5 AC-11: hỏi nhiều việc trong MỘT lời gọi — mỗi mục { k, sql } với `sql` là một biểu thức vô hướng; trả Map k → giá trị. Mục mà câu
 * gộp không trả dòng thì hỏi riêng bằng `rieng(k)`: thiếu câu trả lời không bao giờ được đọc thành «sạch».
 */
async function hoiGop(exec, muc, rieng) {
  const ra = new Map();
  if (!muc.length) return ra;
  const rows = await exec(muc.map(({ k, sql }) => `SELECT ${lit(k)} AS k, (${sql}) AS v`).join(" UNION ALL "));
  const co = new Set(muc.map((m) => m.k));
  for (const r of rows ?? []) if (co.has(r.k)) ra.set(r.k, r.v);
  for (const { k } of muc) if (!ra.has(k)) ra.set(k, await rieng(k));
  return ra;
}
/** Bảng nào trong `ten` có mặt ở cloud — một lời gọi. `tran`: câu hỏi riêng dùng tên trần, đúng dạng mà cổng cũ vẫn hỏi (DC-AC-9 giữ). */
async function bangCo(exec, ten, { tran = false } = {}) {
  const cau = (t) => `to_regclass(${lit(`public.${t}`)})::text`;
  const r = await hoiGop(exec, [...new Set(ten)].map((t) => ({ k: t, sql: cau(t) })), async (t) => (await exec(`SELECT ${tran ? `to_regclass(${lit(t)})::text` : cau(t)} AS r`))[0]?.r);
  return new Set([...r].filter(([, v]) => v).map(([t]) => t));
}
/** Số dòng của từng mục { k, t, dk } — một lời gọi. */
async function demGop(exec, muc) {
  const cau = ({ t, dk }) => `SELECT count(*)::int AS n FROM public.${q(t)}${dk ? ` WHERE ${dk}` : ""}`;
  const theo = new Map(muc.map((m) => [m.k, m]));
  return hoiGop(exec, muc.map((m) => ({ k: m.k, sql: cau(m) })), async (k) => (await exec(cau(theo.get(k))))[0].n);
}

/** HT115: `exec` mang theo sổ vi phạm của một lần soát. Câu sau hỏng thì hàm soát ném lỗi và mất kết quả trả về; sổ này còn giữ tên đã thấy. Đi kèm
 *  `exec` vì mọi hàm soát con đã nhận nó; gọi bằng `exec` trần thì các hàm soát chạy như cũ. */
function kemViPham(exec) {
  const canh = (sql, opts) => exec(sql, opts);
  canh.viPham = [];
  return canh;
}
/** Hàm soát ghi vi phạm của chính nó; kết quả của hàm soát con thì gộp bằng `leaks.push`, để mỗi tên có đúng một lần ở cả hai danh sách. */
function thay(exec, leaks, ...v) {
  leaks.push(...v);
  exec.viPham?.push(...v);
}

/** Leak gate — tầng A / thô phải vắng hoặc 0 dòng ở cloud; seller_ref chỉ dạng S0x;
 * anon/authenticated không vào được sync_stage; cột bảng người bán ⊆ CLOUD_ALLOW, bảng tầng A rỗng (NT2).
 * Trả danh sách vi phạm (rỗng = PASS). */
export async function leakGate(exec) {
  const leaks = [];
  // data_flow_snapshot (DF1, migration 051): số tổng hợp chỉ ở máy thu — lên cloud bằng khối bản tin, không bằng bảng.
  // media (NH1, migration 053): URL ảnh S06 mang tên miền nguồn, local_file trỏ kho thô — chỉ máy thu, không vào FILL.
  // VT1 (AC-6): dữ kiện trường, bí danh danh bạ và ba view gắn thô chỉ ở máy thu — cloud chỉ nhận hai bảng đã phân xử.
  // AC1: media_anh_kiem (sổ kiểm cổng ảnh) chỉ ở máy thu.
  const checks = ["source_registry", "airbnb_snapshots", "data_flow_snapshot", "media", "media_anh_kiem",
    "field_assertions", "registry_aliases", "offer_project", "offer_building", "offer_unit"];
  const stg = await exec(
    `SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name LIKE 'stg_%'`,
  );
  for (const { table_name } of stg) checks.push(table_name);
  // Bảng VẮNG MẶT ở cloud = sạch tuyệt đối — hỏi có mặt trước (tránh 42P01), rồi đếm; mỗi bước một lời gọi (NG5 AC-11).
  const coMat = await bangCo(exec, checks, { tran: true });
  const dem = await demGop(exec, checks.filter((t) => coMat.has(t)).map((t) => ({ k: t, t })));
  for (const [t, n] of dem) if (Number(n) > 0) thay(exec, leaks, `${t}=${n}`);
  const airdna = await exec(
    `SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema='public' AND table_name LIKE '${MAU_BANG_HIEU_CHUAN}'`,
  );
  if (airdna[0].n > 0) thay(exec, leaks, `còn ${airdna[0].n} bảng ${MAU_BANG_HIEU_CHUAN} ở cloud`);
  const ref = await exec(
    `SELECT count(*)::int AS n FROM public.sale_offers WHERE seller_ref IS NOT NULL AND seller_ref !~ ${lit(SELLER_REF_RE)}`,
  );
  if (ref[0].n > 0) thay(exec, leaks, `sale_offers.seller_ref chưa chuẩn hoá S0x: ${ref[0].n} dòng`);
  const acl = await exec(`SELECT count(*)::int AS n FROM pg_roles r
    WHERE r.rolname IN ('anon','authenticated') AND has_schema_privilege(r.rolname, 'sync_stage', 'USAGE')`);
  if (acl[0].n > 0) thay(exec, leaks, "anon/authenticated có USAGE trên sync_stage");
  leaks.push(...(await anonReadable(exec)));
  leaks.push(...(await piiColumnLeaks(exec)));
  return leaks;
}

/** Bảng tầng A (AGENTS.md luật 6: hồ sơ người dùng app, user_events/user_profile, review_queue) — có ở cloud thì phải 0 dòng. */
/** Mẫu LIKE của các bảng chỉ để hiệu chuẩn, không bao giờ lên cloud: leakGate và bộ dựng DB thử dùng chung. */
export const MAU_BANG_HIEU_CHUAN = "airdna%";
export const TIER_A_TABLES = ["user_events", "user_profile", "review_queue"];

/** NG5: cột json của bảng Người được soát khoá cấm từng dòng («bộ soát đường cloud đỏ khi cấy một dòng»). */
export const COT_JSON_NGUOI = Object.freeze({ party_roles: "evidence", party_contacts: "evidence" });
/** NG5: dòng phải ở lại máy thu — có trên cloud là vi phạm (gương của LOCAL_ONLY_ROWS và view 177, viết lại độc lập). Mỗi bảng một
 * danh sách [điều kiện, tên]. Bí danh ngoài ba loại (hôm nay chỉ `sdt_bam`) không lên cloud theo Hỏi-1; ở máy thu trang Người vẫn đọc
 * chúng (people-nguon.ts, GS phán lối a 20/12) — luật này bắt ai nối nhầm đường máy thu vào sync. */
export const DONG_CAM_CLOUD = Object.freeze({
  party_contacts: [["kind <> 'sdt'", "liên hệ không phải SĐT"]],
  party_aliases: [
    ["kind = 'tai_khoan_nguon' AND source = 'S03'", "mã tài khoản S03"],
    [`kind NOT IN (${[ALIAS_KIND.ten, ALIAS_KIND.tai_khoan_nguon, ALIAS_KIND.sdt].map((k) => `'${k}'`).join(", ")})`, "bí danh ngoài ba loại, như sdt_bam"],
  ],
});

/** NG5 AC-4: vế cột cấm — lọc bằng JS cùng mẫu, để kết quả không phụ thuộc bên trả lời có áp mệnh đề WHERE hay không. */
const cotCam = (cols) => cols.filter(({ c }) => MAU_COT_CAM_RE.test(c)).map(({ t, c }) => `cột cấm lên cloud (luật 6): ${t}.${c}`);

/** NG5 AC-4: vế dòng chỉ ở máy thu và khoá json cấm của các bảng Người có mặt ở cloud (`coMat`). Tối đa hai lời gọi. */
async function dongNguoiLeaks(exec, coMat) {
  const leaks = [];
  const luat = Object.entries(DONG_CAM_CLOUD).filter(([t]) => coMat.has(t))
    .flatMap(([t, ds]) => ds.map(([dk, ten]) => ({ k: `${t} (${ten})`, t, dk })));
  for (const [k, n] of await demGop(exec, luat)) if (Number(n) > 0) thay(exec, leaks, `dòng chỉ ở máy thu có trên cloud: ${k} = ${n}`);
  const json = Object.entries(COT_JSON_NGUOI).filter(([t]) => coMat.has(t));
  if (json.length) {
    // Lọc dòng bằng regex trên chữ json trước (rẻ), rồi bóc khoá ở mọi tầng của đúng các dòng ấy.
    const khoa = await exec(json.map(([t, cot]) => `SELECT ${lit(t)} AS t, k, count(*)::int AS n FROM (
        SELECT (regexp_matches(${q(cot)}::text, '"([^"]*)"\\s*:', 'g'))[1] AS k FROM public.${q(t)}
         WHERE ${q(cot)}::text ~* ${lit(`"[^"]*${MAU_COT_CAM}[^"]*"\\s*:`)}) x
      WHERE k ~* ${lit(MAU_COT_CAM)} GROUP BY k`).join(" UNION ALL "));
    for (const { t, k, n } of khoa) if (COT_JSON_NGUOI[t] && MAU_COT_CAM_RE.test(k)) thay(exec, leaks, `khoá json cấm lên cloud (luật 6): ${t}.${COT_JSON_NGUOI[t]}.${k} = ${n} dòng`);
  }
  return leaks;
}

/** NT2 (soat-tang-a-moi-duong-len-cloud): cột cloud của bảng người bán phải ⊆ CLOUD_ALLOW — cột ngoài danh sách (kể cả
 * đang rỗng) là chỗ một bản ghi sau đổ PII lên được; bảng tầng A có ở cloud phải rỗng. Phạm vi cột theo Hỏi-2 = A: chỉ ba
 * bảng có CLOUD_ALLOW (bảng sync khác không có danh sách cột — PROXY). Trả danh sách vi phạm (rỗng = sạch). */
export async function piiColumnLeaks(exec) {
  const leaks = [];
  const tables = Object.keys(CLOUD_ALLOW);
  // Một câu cho hai vế: cột của bảng có danh sách cho phép, và cột khớp mẫu cấm ở mọi bảng public (NG5 AC-4).
  const cols = await exec(`SELECT table_name AS t, column_name AS c FROM information_schema.columns
    WHERE table_schema = 'public' AND (table_name = ANY(ARRAY[${tables.map((t) => lit(RENAME(t))).join(",")}]) OR column_name ~* ${lit(MAU_COT_CAM)})
    ORDER BY table_name, ordinal_position`);
  for (const { t, c } of cols) {
    const goc = tables.find((x) => RENAME(x) === t);
    if (goc && !CLOUD_ALLOW[goc].includes(c)) thay(exec, leaks, `cột ngoài danh sách cho phép: ${t}.${c}`);
  }
  thay(exec, leaks, ...cotCam(cols));
  const coMat = await bangCo(exec, [...Object.keys(DONG_CAM_CLOUD), ...Object.keys(COT_JSON_NGUOI), ...TIER_A_TABLES]);
  leaks.push(...(await dongNguoiLeaks(exec, coMat)));
  const tangA = await demGop(exec, TIER_A_TABLES.filter((t) => coMat.has(t)).map((t) => ({ k: t, t })));
  for (const [t, n] of tangA) if (Number(n) > 0) thay(exec, leaks, `bảng tầng A có dòng: ${t}=${n}`);
  return leaks;
}

/** Chốt cột PII + bảng tầng A trước khi gửi (NT2) — vi phạm hay lỗi truy vấn đều dừng lượt ở pha gate, trước khi tráo. */
const gatePii = (exec) => soatTruocGui(exec, piiColumnLeaks);

/** HT115: đã thấy vi phạm rồi câu sau mới hỏng thì vẫn là vi phạm, không phải «không tới được cloud». */
async function soatTruocGui(exec, soat) {
  const canh = kemViPham(exec);
  let found;
  try {
    found = await soat(canh);
  } catch (e) {
    found = canh.viPham;
    if (!found.length) throw loiTruocGui("gate", e);
  }
  if (found.length) throw new PhaseError("gate", `LEAK GATE FAIL (trước khi gửi): ${found.join(", ")}`);
}

/** Ba quan hệ PostGIS anon vẫn đọc được trên prod sau 037 (Known limit: chủ là supabase_admin, postgres
 * không thu quyền được; nội dung là bảng tham chiếu toạ độ công khai). Chỉ chừa khi là thành viên extension
 * postgis — bảng thường trùng tên vẫn bị bắt. Mở rộng danh sách = quyết định của người (docs/ops/supabase-lock-anon-rls.md). */
export const PUBLIC_READ_ALLOW = ["spatial_ref_sys", "geometry_columns", "geography_columns"];
const REL_KIND = { r: "bảng", p: "bảng phân vùng", v: "view", m: "materialized view", f: "bảng ngoại" };

/** Quyền đọc công khai (AU1, audit P12): role anon/authenticated SELECT được quan hệ nào trong `public` —
 * cửa PostgREST mở cho ai cầm anon key. Trả danh sách vi phạm (rỗng = sạch); mỗi dòng nói role, quan hệ,
 * đường cấp và lệnh gỡ. Cloud không có role anon → vi phạm (không kiểm được thì không cho qua). */
export async function anonReadable(exec) {
  const leaks = [];
  const [role] = await exec(`SELECT count(*)::int AS n FROM pg_roles WHERE rolname = 'anon'`);
  if (!role || role.n === 0) {
    thay(exec, leaks, "cloud không có role anon — không kiểm được quyền đọc công khai");
    return leaks;
  }
  // has_*_privilege tính cả PUBLIC và quyền thừa kế qua role thành viên; aclexplode chỉ để gọi tên đường cấp.
  const rows = await exec(`WITH rel AS (
      SELECT c.oid, c.relname, c.relkind::text AS kind, c.relacl
      FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
      WHERE n.nspname = 'public' AND c.relkind IN ('r','p','v','m','f')
        AND NOT (c.relname = ANY(ARRAY[${PUBLIC_READ_ALLOW.map(lit).join(",")}]) AND EXISTS (
          SELECT 1 FROM pg_depend d JOIN pg_extension e ON e.oid = d.refobjid
          WHERE d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype = 'e' AND e.extname = 'postgis'))
    ), ro AS (SELECT oid, rolname FROM pg_roles WHERE rolname IN ('anon','authenticated'))
    SELECT ro.rolname AS role, rel.relname AS rel, rel.kind,
      CASE WHEN EXISTS (SELECT 1 FROM aclexplode(rel.relacl) a WHERE a.grantee = ro.oid AND a.privilege_type = 'SELECT') THEN 'thang'
           WHEN EXISTS (SELECT 1 FROM aclexplode(rel.relacl) a WHERE a.grantee = 0 AND a.privilege_type = 'SELECT') THEN 'public'
      END AS bang,
      (SELECT pg_get_userbyid(a.grantee) FROM aclexplode(rel.relacl) a
        WHERE a.privilege_type = 'SELECT' AND a.grantee NOT IN (0, ro.oid) AND pg_has_role(ro.oid, a.grantee, 'MEMBER')
        ORDER BY 1 LIMIT 1) AS qua_role,
      (SELECT att.attname AS c FROM pg_attribute att, aclexplode(att.attacl) x
        WHERE att.attrelid = rel.oid AND att.attnum > 0 AND NOT att.attisdropped AND x.privilege_type = 'SELECT'
          AND (x.grantee = 0 OR pg_has_role(ro.oid, x.grantee, 'MEMBER'))
        ORDER BY att.attnum LIMIT 1) AS cot,
      (SELECT CASE WHEN x.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(x.grantee) END
        FROM pg_attribute att, aclexplode(att.attacl) x
        WHERE att.attrelid = rel.oid AND att.attnum > 0 AND NOT att.attisdropped AND x.privilege_type = 'SELECT'
          AND (x.grantee = 0 OR pg_has_role(ro.oid, x.grantee, 'MEMBER'))
        ORDER BY att.attnum LIMIT 1) AS cot_cho
    FROM rel CROSS JOIN ro
    WHERE has_table_privilege(ro.oid, rel.oid, 'SELECT') OR has_any_column_privilege(ro.oid, rel.oid, 'SELECT')
    ORDER BY rel.relname, ro.rolname`);
  thay(exec, leaks, ...rows.map((r) => {
    const t = `public.${q(r.rel)}`;
    let duong, go;
    if (r.bang === "thang") [duong, go] = ["cấp thẳng", `REVOKE SELECT ON ${t} FROM ${q(r.role)}`];
    else if (r.bang === "public") [duong, go] = ["qua PUBLIC", `REVOKE SELECT ON ${t} FROM PUBLIC`];
    else if (r.qua_role) [duong, go] = [`qua role ${r.qua_role}`, `REVOKE ${q(r.qua_role)} FROM ${q(r.role)}`];
    else if (r.cot) {
      const cho = r.cot_cho === "PUBLIC" ? "PUBLIC" : q(r.cot_cho);
      [duong, go] = [`cấp cột ${r.cot}`, `REVOKE SELECT (${q(r.cot)}) ON ${t} FROM ${cho}`];
    } else [duong, go] = ["không rõ đường cấp", "kiểm tay quyền và chủ sở hữu của quan hệ"];
    return `${r.role} đọc được public.${r.rel} (${REL_KIND[r.kind] ?? r.kind}, ${duong}; gỡ: ${go})`;
  }));
  return leaks;
}

/** Chốt quyền đọc công khai trước khi gửi — vi phạm hay lỗi truy vấn đều dừng lượt ở pha gate. */
const gateAnon = (exec) => soatTruocGui(exec, anonReadable);

/** Một lượt đồng bộ. `local`: pg.Client tới DB local (dựng với `types: localTypes`).
 * `exec(sql, opts)` → mảng dòng của câu cuối. Ném PhaseError (`err.phase`) khi gãy.
 * `sourceEntries`: từ điển che ({ code, realName, wholeOnly }); vắng thì đọc source_registry local. `kho` (lượt khô, HT26 AC-5): đọc +
 * che + soát, KHÔNG một lời gọi exec nào — cột lấy từ catalog local, bỏ pha catalog/gate/chặn tụt/nạp/tráo; trả thêm `data`.
 * `batNguoi` (NG5 AC-10): vắng → đọc công tắc ops_audit của máy thu (mặc định tắt); true → coi như bật, CHỈ cho lượt khô đo trước lúc bật.
 * `che: false` chỉ cho lối thử (đối chứng «bỏ bước che» của AC-2/AC-3) — đường chạy thật không bao giờ đặt. */
export async function syncOnce(vao = {}) {
  const khoa = { giu: false, daTrao: false, dau: false };
  try {
    return await chayLuot({ ...(vao.rieng ? { tranGiay: TRAN_RIENG_S } : {}), ...vao, khoa });
  } catch (e) {
    if (vao.rieng) {
      if (e instanceof Nhuong) return { nhuong: e.message, gui: 0, rut: 0, hoan: e.hoan, guiTin: [], rutTin: [] };
      // Đường riêng hỏng trước khi cloud ghi thì sổ còn đúng, không cờ nào; không rõ đã ghi chưa thì lượt sau so mã lượt là biết. Chỉ khi soát sau
      // khi ghi mà đỏ mới để cờ, như lượt thường (HT115: cổng soát không được trả lời kịp thì không). Dấu «đang chạy» là của lượt thường, không đụng.
      if (khoa.daTrao && e.phase === "gate" && !e.chuaSoat) await ghiHong(vao.local, "gate").catch(() => {});
      throw e;
    }
    const { local, kho = false, ghiSoBat = !kho, log = console.log } = vao;
    if (local && ghiSoBat && e.phase !== "env" && e.phase !== "khoa") { // chưa có khoá thì sổ và dấu là của lượt khác
      // Ghi dấu mà hỏng (máy thu vừa mất kết nối) thì chỉ cảnh báo: lỗi gốc mới là thứ phải báo.
      const dau = async () => {
        if (hongDeLaiCo(e)) await ghiHong(local, e.phase ?? "la");
        // HT115: lượt này không tới được cloud trước khi ghi dấu của mình thì dấu còn đó là của một lượt đã chết: để lại cho lượt kế thấy.
        if (!e.khongToi || khoa.dau) await boDauChay(local);
      };
      await dau().catch((x) => log(`  WARN không ghi được cờ hỏng của lượt: ${x.message}`));
    }
    throw e;
  } finally {
    if (khoa.giu) await vao.local.query(`SELECT pg_advisory_unlock(${KHOA_CLOUD_MAY_THU})`).catch(() => {}); // kết nối đứt thì khoá đã tự nhả
  }
}

// ---------------------------------------------------------------- PL22: khoá chung hai đường, và đường đẩy riêng tin S03
/** Khoá theo phiên ở máy thu, chung cho lượt đồng bộ thường và lượt đẩy riêng: bọc từ trước lúc đọc tới sau khi ghi sổ, nên hai đường không bao giờ
 *  tính trên cùng một sổ. Tiến trình chết thì khoá tự nhả. */
export const KHOA_CLOUD_MAY_THU = "hashtext('dong-bo-cloud')";
/** Lượt thường chờ lượt đẩy riêng tối đa ngần này giây; đường riêng không bao giờ chờ. */
export const KHOA_CHO_S = 180;
/** Trần của một lượt đẩy riêng, tới lúc cloud ghi xong. */
export const TRAN_RIENG_S = 60;
/** Phải rút quá ngần này tin thì đường riêng không gửi gì, để lượt thường quyết. */
export const TRAN_RUT_RIENG = 100;
const PK_RIENG = ["offer_id"];

/** Đường riêng dừng mà không hỏng: lượt thường sẽ lo phần này. Chỉ ném trước khi gửi dòng nào. */
class Nhuong extends Error {
  constructor(lyDo, hoan = { khu_vuc: 0, toa: 0 }) {
    super(lyDo);
    this.hoan = hoan;
  }
}

async function choKhoa(local, khoa, choS) {
  await local.query(`SET lock_timeout = '${Number(choS)}s'`);
  try {
    await local.query(`SELECT pg_advisory_lock(${KHOA_CLOUD_MAY_THU})`);
    khoa.giu = true;
  } catch (e) {
    if (e.code === "55P03") throw new PhaseError("khoa", `chờ quá ${choS} s mà lượt đồng bộ khác chưa xong — bỏ lượt này, chưa gửi gì`);
    throw e;
  } finally {
    await local.query("RESET lock_timeout").catch(() => {});
  }
}

/** Chữ JSON thô của một cột trong dòng; null khi cột vắng hay là null. */
const oTho = (j, cot) => {
  const d = tachDong(j).find((x) => x.k === cot);
  const v = d && j.slice(d.a, d.b);
  return v === undefined || v === "null" ? null : v;
};

/**
 * Tin trỏ khu vực cloud chưa có, nơi gắn trỏ toà cloud chưa có: rời danh sách gửi, chờ lượt thường (đọc sổ của `areas`, `registry_buildings`). Tin đã
 * hoãn thì dải và nơi gắn của nó cũng đứng yên cả hai chiều, để cloud không có dòng con mồ côi hay nửa cũ nửa mới. Sửa `bangSo` tại chỗ.
 */
async function hoanRieng(local, bangSo) {
  const chuaCo = async (b, cot, bang, cotKhoa) => {
    const khoa = (b?.gui ?? []).map((j) => oTho(j, cot)).map((v) => v && `{"${cotKhoa}":${v}}`);
    const co = await khoaCoTrongSo(local, bang, [...new Set(khoa.filter(Boolean))]);
    return new Set(b?.guiPk.filter((_, i) => khoa[i] && !co.has(khoa[i])) ?? []);
  };
  const giu = (b, dk) => {
    if (!b) return;
    b.gui = b.gui.filter((_, i) => dk(b.guiPk[i]));
    b.guiPk = b.guiPk.filter(dk);
  };
  const [tin, dai, noi] = BANG_RIENG.map((t) => bangSo.get(t));
  const tinHoan = await chuaCo(tin, "area_id", "areas", "id");
  giu(tin, (pk) => !tinHoan.has(pk));
  for (const con of [dai, noi]) {
    giu(con, (pk) => !tinHoan.has(pk));
    if (con) con.xoa = con.xoa.filter((pk) => !tinHoan.has(pk));
  }
  const noiHoan = await chuaCo(noi, "building_key", "registry_buildings", "building_key");
  giu(noi, (pk) => !noiHoan.has(pk));
  return { khu_vuc: tinHoan.size, toa: noiHoan.size };
}

const maTin = (pks) => pks.map((pk) => JSON.parse(pk).offer_id);
const demRieng = (bangSo) => [...bangSo.values()].reduce((n, b) => n + b.gui.length + b.xoa.length, 0);
function kiemRutRieng(bangSo, hoan) {
  const rut = bangSo.get("sale_offers")?.xoa.length ?? 0;
  if (rut > TRAN_RUT_RIENG) throw new Nhuong(`phải rút ${rut} tin, quá ${TRAN_RUT_RIENG}: để lượt đồng bộ thường quyết`, hoan);
}
/** Sổ như đường riêng nhìn thấy: chưa đối soát ngày không phải lý do nhường, lượt thường vẫn đối soát đúng giờ của nó. */
const soChoRieng = (so, now) => ({ ...so, tronNgay: gioVn(now).ngay });

/**
 * Nhìn trước ở máy thu, chưa gọi cloud: sổ có gửi tăng dần được không, tin S03 có khác sổ không. Không khác thì cả lượt không có lời gọi nào. Trả
 * { bang, doc, hoan, khac }; `doc` là dòng vừa đọc để thân lượt dùng lại, vì view nơi gắn tính rất lâu. Chưa biết cột nào cloud nhận (lần đầu) thì
 * `doc` là null, phải hỏi cloud.
 */
async function nhinTruocRieng({ local, now, env, tran, sourceEntries }) {
  await local.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
  try {
    await local.query(`SET LOCAL statement_timeout = ${Math.floor(tran * 1000)}`);
    const readAt = (await local.query("SELECT transaction_timestamp()::text AS t")).rows[0].t;
    const so = soChoRieng(await docSo(local, { doc: false }), now());
    const { kieu, lyDo } = chonKieu({ so, tuDien: bamTuDien(sourceEntries ?? (await docSourceNameEntries(local))), now: now(), env });
    if (kieu === "tron") throw new Nhuong(lyDo);
    const bang = await docSoRieng(local, BANG_RIENG);
    const nho = await docCotRieng(local);
    let doc = null;
    let hoan = { khu_vuc: 0, toa: 0 };
    let khac = true;
    if (nho) {
      doc = { readAt, cot: {}, dong: new Map() };
      const { rows } = await local.query(`SELECT table_name AS t, column_name AS c FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = ANY($1) ORDER BY table_name, ordinal_position`, [BANG_RIENG]);
      const loc = { ...(await locTinAnh(local)), chiS03: true };
      const bangSo = new Map();
      for (const t of BANG_RIENG) {
        doc.cot[t] = selectList(t, rows.filter((r) => r.t === t).map((r) => r.c)).cols.filter((c) => nho[t]?.includes(c));
        if (!doc.cot[t].includes("offer_id")) return { bang, doc: null, hoan, khac: true };
        const cau = localReadSql(t, selectList(t, doc.cot[t], [], [], { cheJs: true }).sql, loc);
        doc.dong.set(t, (await local.query(cau)).rows.map((r) => r.j));
        bangSo.set(t, soSanh(doc.dong.get(t), PK_RIENG, bang.get(t)));
      }
      hoan = await hoanRieng(local, bangSo);
      kiemRutRieng(bangSo, hoan);
      khac = demRieng(bangSo) > 0;
    }
    return { bang, doc, hoan, khac };
  } catch (e) {
    if (e instanceof Nhuong) throw e;
    throw new PhaseError("read", e.message);
  } finally {
    await local.query("ROLLBACK").catch(() => {}); // chỉ đọc: không có gì để giữ
  }
}

/** HT115: không tới được cloud trước khi gửi (`khongToi`) cũng không để cờ: cloud và sổ vẫn khớp như trước lượt. Cờ của lượt trước còn nguyên.
 *  PL22: `khoa` (không lấy được khoá chung) cũng không để cờ: lượt chưa đọc, chưa gửi gì.
 *  HT85 AC-4: lượt hỏng nào để lại cờ «hỏng ở pha …» cho lượt kế chép trọn. Không để: `env` (chưa làm gì), `stage` (cloud chưa bị đụng, lượt kế
 *  thử lại tăng dần, đếm bằng thu_lai), `shrink` (chặn xoá, chờ người), và hoán đổi không rõ đã ghi hay chưa (lượt kế so mã lượt với cloud). */
function hongDeLaiCo(e) {
  if (e.phase === "swap") return e.daLui === true;
  if (e.khongToi) return false;
  if (e.chuaSoat) return false; // cloud và sổ đã khớp, chưa thấy vi phạm; lượt nào cũng soát lại toàn cloud
  return !["env", "stage", "shrink", "khoa"].includes(e.phase);
}

/** Hai số chỉ lượt tăng dần dùng. Tăng dần đang tắt thì không đọc: số gõ sai không được làm đứng lượt chép trọn, để lệnh `tat` luôn đưa về chạy được. */
const soTangDan = (env) => {
  const e = env.CLOUD_SYNC_KIEU === "tang-dan" ? env : {};
  return { doiToiDa: bienSo(e, "CLOUD_SYNC_DOI_TOI_DA", 200000), giayNghin: bienSo(e, "CLOUD_SYNC_GIAY_NGHIN_DONG", 0.6) };
};

async function chayLuot({ local, exec, log = console.log, runId = newRunId(), swapPause = 0, swapTimeoutS = SWAP_TIMEOUT_S, swapConn = null, sourceTokens, sourceEntries, fill = FILL, kho = false, che = true, batNguoi, co = {}, now = () => new Date(), env = process.env, tranGiay = null, kieu: kieuEp = null, so: soVao = null, ghiSoBat = !kho, moc = {},
  rieng = false, khoa = { giu: false }, choKhoaS = KHOA_CHO_S } = {}) {
  const timings = {};
  // HT10 AC-6: biến sai thì dừng ngay, trước mọi lời gọi — NaN làm mất trần hay mất lượt đối soát mà không báo gì.
  let bien;
  try {
    bienKieu(env);
    bien = { tranDan: bienSo(env, "CLOUD_SYNC_TRAN_GIAY", 100), tranTron: bienSo(env, "CLOUD_SYNC_TRAN_TRON_GIAY", 1500), tronGio: bienGio(env, "CLOUD_SYNC_TRON_GIO", 3),
      ...soTangDan(env) };
  } catch (e) {
    throw new PhaseError("env", e.message);
  }
  // HT10: trần thời gian của lượt (tính từ đầu lượt tới COMMIT), đặt khi biết kiểu lượt.
  let batDau = Date.now();
  let kieu = null;
  let tran = null;
  const daChay = () => (Date.now() - batDau) / 1000;
  const conLai = () => (tran == null ? Infinity : tran - daChay());
  const kiemTran = (pha) => {
    if (conLai() <= 0) throw new PhaseError("tran", `quá trần ${tran} s (lượt ${kieu}) ở pha ${pha}: ${daChay().toFixed(1)} s`);
  };
  const warnings = [];
  const warn = (m) => {
    warnings.push(m);
    log(`  WARN ${m}`);
  };
  let t0 = Date.now();
  const lap = (k) => {
    timings[k] = (Date.now() - t0) / 1000;
    t0 = Date.now();
  };
  // DA33 AC-9: bảng stg S16 / bảng vật thể danh bạ không bao giờ trong danh sách đẩy.
  const cam = kiemBangDay(fill);
  if (cam) throw new PhaseError("scan", `bảng ${cam} không được lên cloud (mã đăng nhập S16 / danh bạ vật thể) — dừng trước khi gửi`);
  const cloudOf = new Map(fill.map((t) => [t, RENAME(t)]));
  let cloudNames = [...cloudOf.values()];
  let arr = `ARRAY[${cloudNames.map(lit).join(",")}]`;
  // DN4: máy thu chưa áp 173 → bỏ qua bảng chiếu mới với một dòng (không tráo bảng rỗng). Chạy trong pha catalog (lời gọi máy thu
  // đầu tiên của lượt nằm sau lời gọi catalog cloud đầu tiên — HT10-AC-6, CG9-AC-8); lượt kho đối chiếu không có pha catalog.
  const boKhoiFill = (bo) => {
    fill = fill.filter((t) => !bo.includes(t));
    const boCloud = bo.map((t) => cloudOf.get(t));
    cloudNames = cloudNames.filter((t) => !boCloud.includes(t));
    arr = `ARRAY[${cloudNames.map(lit).join(",")}]`;
  };
  const boSoDuAn = async () => { // PB41
    if (!local || !fill.includes("registry_projects")) return;
    const { kieu: k, tuoiGiay } = await trangThaiSoDuAn(local);
    if (LY_DO_BO_SO_DU_AN[k]) {
      log(`  bỏ qua registry_projects — ${LY_DO_BO_SO_DU_AN[k]}`);
      boKhoiFill(["registry_projects"]);
      return;
    }
    // Một cái tên trùng mã nguồn chỉ làm sổ dự án đứng lại (cloud giữ dòng cũ), không làm tin rao và bảng khác cũ đi.
    const trung = await maNguonTrongSo(local);
    if (trung) {
      log(`  bỏ qua registry_projects — mã nguồn ở chữ rõ trong sổ dự án: ${trung}; sửa tên ở danh bạ rồi chạy pipeline/lam-tuoi-so-du-an.mjs --neu-cu 0`);
      boKhoiFill(["registry_projects"]);
    } else if (tuoiGiay > TUOI_CANH_BAO_GIAY) {
      log(`  cảnh báo: sổ dự án cũ ${(tuoiGiay / 3600).toFixed(1)} giờ (quá ${TUOI_CANH_BAO_GIAY / 3600} giờ) — xem bước lam-tuoi-so-du-an của cloud-sync`);
    }
  };
  const boVangMayThu = async () => {
    await boSoDuAn();
    const vang = await banChieuVangMayThu(local, fill);
    if (vang.length) {
      log(`  bỏ qua ${vang.join(", ")} — máy thu chưa áp db/migrations/173_danh_ba_len_cloud.sql`);
      boKhoiFill(vang);
    }
    // NG5 AC-10: công tắc tắt → sáu bảng Người rời danh sách TRƯỚC câu hỏi catalog nào của cloud: không ghi, không thêm lời gọi, không đòi
    // cloud có bảng. Bộ soát cột cấm (piiColumnLeaks) không theo công tắc.
    const nguoi = BANG_NGUOI.filter((t) => fill.includes(t));
    if (nguoi.length && !(batNguoi ?? (local ? await congTacNguoi(local) : false))) {
      log(`  bỏ qua ${nguoi.length} bảng danh bạ Người — công tắc ${CONG_TAC_NGUOI} đang tắt`);
      boKhoiFill(nguoi);
    }
    // NG5: bảng Người máy thu chưa có (khoảng giữa lúc gộp main và lúc áp 177) → bỏ qua đúng bảng ấy, mỗi bảng một dòng.
    const vangNguoi = await bangNguoiVangMayThu(local, fill);
    for (const t of vangNguoi) log(`  bỏ qua ${t} — máy thu chưa áp ${MIGRATION_BANG_NGUOI[t]}`);
    if (vangNguoi.length) boKhoiFill(vangNguoi);
    // DN8: bản chiếu còn là view (chưa áp 175), chưa làm tươi hay rỗng → bỏ cả bốn bảng với một dòng, cloud giữ dòng cũ.
    const con = BAN_CHIEU_MOI.filter((t) => fill.includes(t));
    if (!con.length || !local) return;
    const tt = await trangThaiBanChieu(local);
    if (LY_DO_BO_BAN_CHIEU[tt.kieu]) {
      log(`  bỏ qua bốn bảng chiếu (${con.join(", ")}) — ${LY_DO_BO_BAN_CHIEU[tt.kieu]}`);
      boKhoiFill(con);
    } else if (tt.kieu === "tuoi" && tt.tuoiGiay > TUOI_CANH_BAO_GIAY) {
      log(`  cảnh báo: bản chiếu cũ ${(tt.tuoiGiay / 3600).toFixed(1)} giờ (quá ${TUOI_CANH_BAO_GIAY / 3600} giờ) — xem bước lam-tuoi-ban-chieu của cloud-sync`);
    }
  };
  if (kho) await boVangMayThu();

  // PL22: đường riêng nhìn trước ở máy thu dưới khoá chung; bận hay không có gì đổi thì xong, chưa gọi cloud lần nào.
  let truoc = null;
  if (rieng) {
    fill = [...BANG_RIENG];
    cloudNames = fill.map((t) => cloudOf.get(t));
    arr = `ARRAY[${cloudNames.map(lit).join(",")}]`;
    tran = tranGiay;
    khoa.giu = (await local.query(`SELECT pg_try_advisory_lock(${KHOA_CLOUD_MAY_THU}) AS co`)).rows[0].co;
    if (!khoa.giu) throw new Nhuong("lượt đồng bộ khác đang chạy");
    truoc = await nhinTruocRieng({ local, now, env, tran, sourceEntries });
    if (!truoc.khac) return { gui: 0, rut: 0, hoan: truoc.hoan, guiTin: [], rutTin: [] };
    kiemTran("read");
  }

  const datTangDan = !kho && !rieng && !kieuEp && env.CLOUD_SYNC_KIEU === "tang-dan";
  if (datTangDan) log("  kiểu đặt: tang-dan"); // thước «Đồng bộ cloud» cần biết cả khi lượt hỏng trước lúc chọn kiểu

  // 1. catalog
  let cloudCols, plan, cloudCounts;
  let pks = {};
  let fkCot = [];
  if (!kho) try {
    const [reg] = await exec(`SELECT to_regclass('sync_stage.rows')::text AS r, to_regclass('sync_stage.swaps')::text AS s`);
    if (!reg?.r || !reg?.s) {
      throw new Error("cloud chưa có sync_stage — Mạnh áp migration 038 trước (docs/ops/cloud-sync-atomic.md)");
    }
    if (!kho && local && !khoa.giu) {
      // PL22: chờ lượt đẩy riêng trước lần đọc đầu tiên của máy thu và của mã lượt cloud; giờ chờ không tính vào trần của lượt.
      const tu = Date.now();
      await choKhoa(local, khoa, choKhoaS);
      if (Date.now() - tu > 1000) log(`  chờ lượt đồng bộ khác ${((Date.now() - tu) / 1000).toFixed(1)} s`);
      batDau = Date.now();
      t0 = batDau;
    }
    // HT85 AC-4: bị giết hay hết bộ nhớ trước lúc gửi thì không `catch` nào chạy; dấu này còn lại nói điều đó cho lượt kế. Ghi sau khi có khoá, để lượt
    // còn đang chờ không đụng dấu của lượt đang giữ khoá.
    if (datTangDan && ghiSoBat) {
      await danhDauChay(local, runId).then(() => (khoa.dau = true), (e) => warn(`không ghi được dấu đang chạy: ${e.message}`));
    }
    await boVangMayThu();
    const kieu = await exec(kieuBangSql(cloudNames));
    const chan = dichKhongPhaiBang(kieu);
    if (chan.length) {
      const ten = chan.map((t) => `${t} (${kieu.find((r) => r.t === t).kind})`).join(", ");
      throw new Error(`bảng đích cloud không phải bảng thường: ${ten} — cloud giữ bảng, sync đổ từ view máy thu; xem ${CATCHUP_060}`);
    }
    const cols = await exec(`SELECT table_name AS t, column_name AS c,
        (is_generated = 'ALWAYS' OR identity_generation = 'ALWAYS') AS gen
      FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ANY(${arr})
      ORDER BY table_name, ordinal_position`);
    cloudCols = new Map();
    for (const r of cols) {
      if (!cloudCols.has(r.t)) cloudCols.set(r.t, []);
      if (!r.gen) cloudCols.get(r.t).push(r.c);
    }
    const vang = cloudNames.filter((t) => !cloudCols.has(t));
    for (const t of vang.filter((x) => BANG_TUY_CHON.has(x))) {
      log(`  bỏ qua ${t} — cloud chưa có bảng (áp ${BANG_TUY_CHON.get(t)} rồi lượt sau chép)`);
    }
    const missing = vang.filter((t) => !BANG_TUY_CHON.has(t));
    if (missing.length) throw new Error(`cloud thiếu bảng: ${missing.join(", ")}`);
    if (vang.length) {
      cloudNames = cloudNames.filter((t) => !vang.includes(t));
      fill = fill.filter((t) => !vang.includes(cloudOf.get(t)));
      arr = `ARRAY[${cloudNames.map(lit).join(",")}]`;
    }
    // HT10: kèm cột hai đầu của khoá ngoại — lượt tăng dần gửi lại dòng con của dòng cha đổi (xoá cha kéo con theo CASCADE).
    const fks = await exec(`SELECT conrelid::regclass::text AS src, confrelid::regclass::text AS dst,
        (SELECT array_agg(a.attname::text ORDER BY k.i) FROM unnest(conkey) WITH ORDINALITY k(n, i)
          JOIN pg_attribute a ON a.attrelid = conrelid AND a.attnum = k.n) AS cot_con,
        (SELECT array_agg(a.attname::text ORDER BY k.i) FROM unnest(confkey) WITH ORDINALITY k(n, i)
          JOIN pg_attribute a ON a.attrelid = confrelid AND a.attnum = k.n) AS cot_cha
      FROM pg_constraint WHERE contype = 'f' AND connamespace = 'public'::regnamespace`);
    const pkRows = await exec(`SELECT c.relname AS t, a.attname AS c
      FROM pg_index i JOIN pg_class c ON c.oid = i.indrelid
      JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
      WHERE i.indisprimary AND c.relnamespace = 'public'::regnamespace AND c.relname = ANY(${arr})
      ORDER BY c.relname, array_position(i.indkey::int2[], a.attnum)`);
    for (const r of pkRows) (pks[r.t] ??= []).push(r.c);
    const strip = (s) => s.replace(/^public\./, "").replace(/^"(.*)"$/, "$1");
    const mang = (v) => (Array.isArray(v) ? v : typeof v === "string" ? v.replace(/^\{|\}$/g, "").split(",").filter(Boolean) : []);
    fkCot = fks.map((f) => ({ src: strip(f.src), dst: strip(f.dst), cotCon: mang(f.cot_con), cotCha: mang(f.cot_cha) }));
    plan = planTables({ fill: cloudNames, fks: fks.map((f) => ({ src: strip(f.src), dst: strip(f.dst) })), pks });
    const counts = await exec(cloudNames.map((t) => `SELECT ${lit(t)} AS t, count(*)::bigint AS n FROM public.${q(t)}`).join(" UNION ALL "));
    cloudCounts = Object.fromEntries(counts.map((r) => [r.t, Number(r.n)]));
    await exec(`DELETE FROM sync_stage.rows WHERE staged_at < now() - interval '${STALE_STAGE_HOURS} hours'`);
  } catch (e) {
    if (e.phase === "khoa") throw e;
    throw loiTruocGui("catalog", e);
  }
  // HT85 AC-4: mã lượt cloud đang giữ, chỉ hỏi khi tăng dần đang bật. Không đọc được thì null → lượt trọn, không phải lỗi.
  let dauCloud;
  if (!kho && !kieuEp && env.CLOUD_SYNC_KIEU === "tang-dan") {
    try {
      dauCloud = (await exec(DAU_CLOUD_SQL))[0]?.run_id ?? null;
    } catch {
      dauCloud = null;
    }
  }
  lap("catalog");

  // 1b. quyền đọc công khai — dừng TRƯỚC khi đọc local/gửi: không dòng nào lên một cloud anon đang đọc được
  if (!kho) {
    await gateAnon(exec); // AU1:kiem-truoc-khi-gui
    await gatePii(exec); // NT2: cột ngoài CLOUD_ALLOW / bảng tầng A có dòng → dừng trước khi đọc local và tráo
  }
  lap("gate-pre");

  // 2. đọc local — một snapshot
  const data = new Map();
  const columns = {};
  let readAt;
  let shrinkAudits = [];
  let tokens = sourceTokens;
  let entries = sourceEntries;
  let so, tuDien, lyDoKieu, s16Tok;
  let nguonN = null;
  try {
    await local.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    readAt = (await local.query("SELECT transaction_timestamp()::text AS t")).rows[0].t;
    // Dòng audit giải thích bảng co (cùng snapshot với số dòng đọc ra). DB không có ops_audit
    // (DB mô phỏng) → không miễn trừ nào, chặn tụt như cũ.
    shrinkAudits = await docSoCo(local);
    // Một hàm nạp chung (che-ten-nguon-khong-lay-tu-dau): mọi token của sổ kèm cờ match_whole; thiếu bảng → [] → dừng dưới.
    // Bộ che (HT26) dùng chính từ điển ấy (cần mã S0x để thay); bộ chặn dùng token của nó.
    if (!entries) entries = await docSourceNameEntries(local);
    if (!tokens) tokens = tokensFromEntries(entries);
    // Không có gì để soát = bộ chặn tầng A đang mở → dừng thay vì cho qua (fail-closed).
    if (!tokens.length) throw new PhaseError("scan", "không đọc được tên/định danh nguồn nào từ source_registry local — không soát được, không gửi");
    // HT10: kiểu lượt (công tắc, sổ băm, từ điển che, giờ đối soát) — chọn trước khi đọc bảng để trần áp cho cả pha đọc.
    tuDien = bamTuDien(entries);
    so = soVao ?? (await docSo(local, { doc: false }));
    if (rieng) so = soChoRieng(so, now());
    // HT85 AC-3: bảng có khoá mà số dòng cloud khác số dòng sổ (dòng thêm, xoá tay; bảng mới đã có dòng) → sổ không tả đúng cloud.
    const demSo = (t) => so.demBang?.get(t) ?? so.bang?.get(t)?.size ?? 0;
    const lechSo = dauCloud === undefined ? [] : cloudNames
      .filter((t) => (pks[t]?.length || KHOA_VIEW[t]?.length) && (cloudCounts[t] ?? 0) !== demSo(t))
      .map((t) => ({ bang: t, cloud: cloudCounts[t] ?? 0, so: demSo(t) }));
    ({ kieu, lyDo: lyDoKieu } = kieuEp ? { kieu: kieuEp, lyDo: "ép" } : chonKieu({ so, tuDien, now: now(), env, co, dauCloud, lechSo }));
    if (rieng && kieu === "tron") throw new Nhuong(lyDoKieu); // PL22: chép trọn là việc của lượt thường
    // HT10 vòng 4 (GS phán (2) 02/12, đổi phán vòng 3): bảng FILL không có khoá chính trên cloud (và không có KHOA_VIEW) thì TRÁO
    // TRỌN RIÊNG bảng đó trong cùng lượt (xoá hết, chèn hết), không ghi sổ băm; lượt tăng dần vẫn chạy theo khoá cho bảng khác.
    const khongKhoa = kho ? [] : cloudNames.filter((ct) => !(pks[ct]?.length || KHOA_VIEW[ct]?.length));
    // Câu tráo xoá TRỌN bảng không khoá rồi chèn lại: đường riêng chỉ mang tin S03 nên sẽ xoá mất dòng của nguồn khác.
    if (rieng && khongKhoa.length) throw new Nhuong(`cloud thiếu khoá chính ở ${khongKhoa.join(", ")}`);
    if (khongKhoa.length) log(`  bảng không có khoá chính — tráo trọn riêng, không ghi sổ: ${khongKhoa.join(", ")}`);
    if (rieng) {
      // Mọi phép đếm sau đây chỉ nói về tin S03; lệnh mở chặn xoá và dấu chặn là của cả bảng, thuộc lượt thường.
      const demBang = new Map([...truoc.bang].map(([t, m]) => [t, m.size]));
      so = { ...so, bang: truoc.bang, demBang, mo: new Map(), chan: null };
      cloudCounts = Object.fromEntries(cloudNames.map((t) => [t, demBang.get(t) ?? 0]));
    } else if (kieu === "tang-dan" && !soVao) so = await docSo(local);
    tran = tranGiay ?? (kieu === "tron" ? bien.tranTron : bien.tranDan);
    log(`  kiểu lượt: ${kieu}${lyDoKieu ? ` (${lyDoKieu})` : ""}; trần ${tran} s${kieu === "tang-dan" ? `; đổi quá ${bien.doiToiDa} dòng thì chép trọn` : ""}`);
    kiemTran("read");
    if (!kho) await local.query(`SET LOCAL statement_timeout = ${Math.max(1, Math.floor(conLai() * 1000))}`);
    if (kho) pks = await khoaMayThu(local, fill, cloudOf);
    const { rows: lc } = await local.query(
      `SELECT table_name AS t, column_name AS c, udt_name AS u FROM information_schema.columns
       WHERE table_schema = 'public' AND table_name = ANY($1) ORDER BY table_name, ordinal_position`,
      [fill],
    );
    const localCols = new Map();
    const geo = new Map();
    for (const r of lc) {
      (localCols.get(r.t) ?? localCols.set(r.t, []).get(r.t)).push(r.c);
      if (r.u === "geometry" || r.u === "geography") (geo.get(r.t) ?? geo.set(r.t, []).get(r.t)).push(r.c);
    }
    const locAnh = await locTinAnh(local);
    let daDoc = null;
    if (rieng) {
      locAnh.chiS03 = true;
      // Dòng đọc lúc nhìn trước dùng lại được khi cột cloud nhận đúng như đã nhớ ở mọi bảng; khác một cột thì đọc lại cả ba.
      const cot = (t) => selectList(t, localCols.get(t) ?? []).cols.filter((c) => cloudCols.get(cloudOf.get(t))?.includes(c));
      if (truoc.doc && fill.every((t) => cot(t).join() === truoc.doc.cot[t].join())) daDoc = truoc.doc;
      if (daDoc) readAt = daDoc.readAt;
    }
    for (const t of fill) {
      const ct = cloudOf.get(t);
      const sel = selectList(t, localCols.get(t) ?? []);
      for (const c of sel.unapproved) warn(`cột chưa duyệt lên cloud, ở lại máy: ${t}.${c}`);
      // Lượt khô không đọc catalog cloud: gửi đủ cột đã duyệt của máy thu (lệch schema cloud không thấy được ở đây).
      const cloudSet = kho ? new Set(sel.cols) : new Set(cloudCols.get(ct));
      const drift = sel.cols.filter((c) => !cloudSet.has(c));
      for (const c of drift) warn(`lệch schema: cloud thiếu cột ${ct}.${c} — cột này không gửi`);
      const send = sel.cols.filter((c) => cloudSet.has(c));
      columns[ct] = send;
      if (daDoc) {
        data.set(ct, daDoc.dong.get(t));
        continue;
      }
      // Dòng dạng JSON do Postgres sinh: số thập phân trong jsonb, micro-giây, ngày giữ
      // nguyên (JSON.parse của node-pg làm tròn số jsonb về double).
      const list = selectList(t, send, geo.get(t) ?? [], tokens, { cheJs: true }).sql;
      const { rows } = await local.query(localReadSql(t, list, locAnh));
      data.set(ct, send.length ? rows.map((r) => r.j) : []);
    }
    // NG5 AC-9: cùng snapshot — dòng Người không chứng được nguồn ngoài tin S03 đọc từ ảnh rời payload ngay sau khi đọc.
    if (locAnh.coAnh && BANG_NGUOI.some((t) => fill.includes(t))) {
      nguonN = await nguonNguoi(local);
      const oLai = nguonN ? Object.entries(locNguoiTinAnh(data, nguonN)) : []; // NG5:loc-tin-anh
      if (oLai.length) log(`  danh bạ Người không có nguồn ngoài tin ảnh, ở lại máy: ${oLai.map(([t, k]) => `${t} ${k}`).join(", ")}`);
    }
    // DA33 AC-9: token S16 đọc trong cùng snapshot; soát trên dòng sắp gửi sau bước so sổ (HT10).
    s16Tok = await tokenS16(local);
    // DN4 AC-2, AC-8: soát bản chiếu trong cùng snapshot với dòng vừa đọc.
    await soatBanChieu(local, fill);
    await soatSoDuAn(local, fill); // PB41 AC-5
    await local.query("COMMIT");
  } catch (e) {
    await local.query("ROLLBACK").catch(() => {});
    if (e instanceof PhaseError || e instanceof Nhuong) throw e;
    // HT10 AC-6: câu đọc bị chính trần của lượt huỷ là quá trần; 57014 khi trần còn hơn 1 s là người huỷ câu, vẫn là lỗi đọc.
    if (e.code === "57014" && conLai() <= 1) throw new PhaseError("tran", `quá trần ${tran} s (lượt ${kieu}) ở pha read: ${daChay().toFixed(1)} s — ${e.message}`);
    throw new PhaseError("read", e.message);
  }
  lap("read");

  // 2a. HT10: khoá + băm từng dòng, so sổ (lượt tăng dần chỉ giữ dòng gửi và khoá vắng), gửi lại dòng con của dòng cha đổi; rồi che
  // người bán và soát S16 trên dòng sắp gửi.
  const day = new Map(data);
  const bangSo = new Map();
  let xoaTheoSo = null; // HT85 AC-11: khoá sổ mà máy thu không còn, theo bảng
  for (const [ct, rows] of day) {
    const pkCols = pks[ct]?.length ? pks[ct] : KHOA_VIEW[ct];
    // Bảng không khoá: không vào sổ; dòng gửi giữ TRỌN (data không bị lọc theo sổ), câu tráo xoá trọn rồi chèn trọn bảng đó.
    if (!pkCols?.length) continue;
    let r;
    try {
      r = soSanh(rows, pkCols, kieu === "tang-dan" ? (so.bang.get(ct) ?? new Map()) : new Map(), COT_GIO_CHUNG[ct] ?? []);
    } catch (e) {
      throw new PhaseError("read", `${ct}: ${e.message}`);
    }
    if (kieu === "tang-dan" && r.gioKhac.length) {
      throw new PhaseError("read", `cột giờ chung ${r.gioKhac.map((c) => `${ct}.${c}`).join(", ")} mang hơn một giá trị — COT_GIO_CHUNG khai sai, dừng (CLOUD_SYNC_KIEU=tron để chạy trọn)`);
    }
    bangSo.set(ct, { pkCols, ...r });
  }
  let hoan = null;
  if (rieng) {
    await ghiCotRieng(local, columns).catch((e) => warn(`không nhớ được cột cloud nhận: ${e.message}`));
    hoan = await hoanRieng(local, bangSo);
    kiemRutRieng(bangSo, hoan);
    if (!demRieng(bangSo)) return { gui: 0, rut: 0, hoan, guiTin: [], rutTin: [] };
  }
  if (kieu === "tang-dan") {
    const keo = keoCon({ bangSo, day, so, fkCot, thuTu: plan?.insertOrder ?? [...day.keys()], giu: plan?.keep });
    if (keo) log(`  gửi lại ${keo} dòng con của dòng cha đổi`);
    xoaTheoSo = new Map([...bangSo].map(([t, b]) => [t, b.xoa.length]));
    // HT85 AC-1: đếm SAU khi kéo dòng con, gồm khoá xoá và bảng không khoá (gửi trọn). Quá nhiều hay không kịp trần → chính lượt này chép
    // trọn, dùng lại dòng đã đọc (`data` còn nguyên), không đọc lại máy thu.
    const dong = [...data].reduce((n, [ct, rows]) => n + (bangSo.has(ct) ? bangSo.get(ct).gui.length + bangSo.get(ct).xoa.length : rows.length), 0);
    const nhieu = kho || kieuEp ? null : quaNhieu({ dong, daChay: daChay(), tran, doiToiDa: bien.doiToiDa, giayNghin: bien.giayNghin });
    if (nhieu && rieng) throw new Nhuong(nhieu, hoan);
    if (nhieu) {
      kieu = "tron";
      lyDoKieu = nhieu;
      tran = tranGiay ?? bien.tranTron;
      log(`  đổi kiểu: tron (${nhieu}); trần ${tran} s`);
    } else for (const [ct, b] of bangSo) data.set(ct, b.gui);
  }
  // HT10 AC-3: che hai cột người bán bằng JS trên dòng đã đọc (trước soát S16, che HT26 và bộ chặn), đếm từ chính lần che. Cùng
  // nguồn luật với bản SQL cũ: token truyền vào thì theo token, không thì theo từ điển của sổ.
  if (fill.includes("sale_offers")) {
    const masked = maskedSellerWarning(cheCotNguoiBan(data.get(cloudOf.get("sale_offers")) ?? [], sourceTokens ? entriesFromTokens(tokens) : entries));
    if (masked) warn(masked);
  }
  const hitS16 = soatDuLieu(data, s16Tok);
  if (hitS16) throw new PhaseError("scan", thongDiepS16(hitS16));
  lap("so");
  kiemTran("so");

  // 2b. che tên nguồn ở mọi ô của mọi bảng (HT26) — trước bộ chặn; số ô che theo bảng.cột, không giá trị.
  let daChe = {};
  if (che) {
    // NG5 AC-3: bí danh tên chứa tên nguồn → NULL trước bộ che HT26 (HT26 sẽ thay bằng mã; luật 6 đòi NULL như tên người bán).
    if (fill.includes("party_aliases")) {
      const n = cheBiDanhTen(data.get(cloudOf.get("party_aliases")) ?? [], sourceTokens ? entriesFromTokens(tokens) : entries);
      if (n) warn(`che định danh nguồn ở party_aliases.value (bí danh tên): ${n} giá trị → NULL`);
    }
    try {
      daChe = cheDuLieu(data, entries, { columns });
    } catch (e) {
      if (e instanceof PhaseError) throw e;
      throw new PhaseError("che", e.message);
    }
    const w = cheWarning(daChe);
    if (w) warn(w);
  }
  lap("che");

  // 3. soát tên nguồn MỌI bảng (khoá cấp dòng = tên cột không tính) + chặn tụt
  assertNoSourceNames(data, tokens, { columns });
  // NG5 AC-9: soát lại đúng các dòng sắp nạp, độc lập với bước lọc ở trên có chạy hay không.
  const tuAnh = nguonN ? soatNguoiTinAnh(data, nguonN) : [];
  if (tuAnh.length) throw new PhaseError("scan", `danh bạ Người có dòng không chứng được nguồn ngoài tin S03 đọc từ ảnh trong payload: ${tuAnh.join(", ")} — dừng trước khi gửi (ADR-0018 mục 6)`);
  lap("scan");
  kiemTran("scan");
  // counts = mọi dòng đọc được (chặn tụt, nhật ký); soGui/soXoa = dòng nạp staging dưới `t` và khoá vắng dưới `-t` (HT10).
  const counts = Object.fromEntries([...day].map(([t, rows]) => [t, rows.length]));
  const soGui = Object.fromEntries([...data].map(([t, rows]) => [t, rows.length]));
  const soXoa = Object.fromEntries([...bangSo].map(([t, b]) => [t, kieu === "tang-dan" ? b.xoa.length : 0]));
  const khoaBang = Object.fromEntries([...bangSo].map(([t, b]) => [t, b.pkCols]));
  if (kho) {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return { runId, total, counts, timings, warnings, che: daChe, data, columns, kieu, lyDoKieu, soGui, soXoa, bangSo, tuDien };
  }
  // HT85 AC-11: máy thu mất quá nửa số khoá của một bảng → không kiểu lượt nào gửi, tới khi người mở đúng bảng ấy (thay chanXoaTangDan của
  // HT10, vốn chỉ đứng ở lượt tăng dần). Tổng dòng hai phía không thấy được ca 4 tin nghỉ + 4 tin mới; sổ băm thì thấy.
  if (!xoaTheoSo) {
    try {
      xoaTheoSo = so?.soDong > 0 ? await demXoaTheoSo(local, bangSo) : new Map();
    } catch (e) {
      throw new PhaseError("read", `đếm khoá xoá theo sổ: ${e.message}`);
    }
  }
  const xet = xetChan({
    bang: cloudNames.map((t) => ({
      ten: t, soSo: bangSo.has(t) ? (so?.demBang?.get(t) ?? so?.bang?.get(t)?.size ?? 0) : 0, xoa: xoaTheoSo.get(t) ?? 0, cloud: cloudCounts[t] ?? 0, local: counts[t] ?? 0,
      mien: soGiaiThich({ table: t, local: counts[t] ?? 0, audits: shrinkAudits, now: readAt }).ok,
    })),
    mo: so?.mo, now: now(),
  });
  if (xet.chan.length) {
    for (const c of xet.chan) log(dongChan(c));
    if (ghiSoBat && !rieng) {
      const tu = now().toISOString();
      const chan = Object.fromEntries(xet.chan.map((c) => [c.ten, { xoa: c.xoa, so: c.tren, tu: so?.chan?.[c.ten]?.tu ?? tu }]));
      await ghiChan(local, chan).catch((e) => warn(`không ghi được dấu chặn xoá: ${e.message}`));
    }
    throw new PhaseError("shrink", `máy thu mất quá nửa số dòng của ${xet.chan.map((c) => `${c.ten} (${c.xoa} khoá trên ${c.tren})`).join(", ")} — không gửi gì; xem lại máy thu, đúng là phải xoá thì mở: ${xet.chan.map(lenhMo).join(" ; ")}`);
  }
  if (so?.chan && ghiSoBat) await ghiChan(local, null).catch((e) => warn(`không gỡ được dấu chặn xoá: ${e.message}`));
  for (const t of xet.quaNhoMo) warn(`xoá quá nửa ${t}: đi tiếp vì có lệnh mở của người (${so.mo.get(t).ly_do ?? "không ghi lý do"})`);
  for (const c of xet.mien) warn(`xoá ${c.ten}: ${c.xoa} khoá trên ${c.tren} — ${soGiaiThich({ table: c.ten, local: counts[c.ten] ?? 0, audits: shrinkAudits, now: readAt }).reason}`);
  for (const t of cloudNames) {
    if (xet.quaNhoMo.includes(t)) continue;
    const v = shrinkVerdict({ table: t, local: counts[t] ?? 0, cloud: cloudCounts[t] ?? 0, audits: shrinkAudits, now: readAt });
    if (!v.ok) throw new PhaseError("shrink", v.reason);
  }

  // 4. nạp staging
  // HT85 AC-4: đếm lần gửi TRƯỚC khi gửi — lượt bị giết giữa chừng cũng được đếm; ghiSo xoá khi lượt xong.
  if (ghiSoBat && !rieng && so?.trangThai !== "vang") await tangThuLai(local).catch((e) => warn(`không đếm được lần gửi: ${e.message}`));
  const tag = dollarTag(runId);
  const cleanup = () => exec(`DELETE FROM sync_stage.rows WHERE run_id = ${lit(runId)}`).catch(() => {});
  try {
    const jobs = [];
    for (const t of plan.insertOrder) {
      for (const json of chunkRows(data.get(t) ?? [], CHUNK_BYTES)) jobs.push([t, json]);
      // HT10: khoá vắng của lượt tăng dần nạp dưới tên `-<bảng>`, payload là khoá chính dạng JSON.
      if (kieu === "tang-dan") for (const json of chunkRows(bangSo.get(t)?.xoa ?? [], CHUNK_BYTES)) jobs.push([`-${t}`, json]);
    }
    await pool(jobs, STAGE_PARALLEL, ([t, json]) => exec(stageInsertSql(runId, t, json, tag)));
    kiemTran("stage");
  } catch (e) {
    await cleanup();
    if (e instanceof PhaseError) throw e;
    throw new PhaseError("stage", e.message);
  }
  lap("stage");

  // 5. tráo — một giao dịch. HT47: có khoá `swapConn` thì chạy trên MỘT kết nối Postgres (pooler) bằng role sync_swap, không
  // còn trần ~100 s của cổng mgmt; cùng nguyên văn buildSwapSql. Nối/xác thực hỏng TRƯỚC BEGIN → WARN rồi đi mgmt như cũ. Hỏng SAU
  // BEGIN (câu đã gửi) → ROLLBACK + đóng, dọn stage, SYNC FAIL — KHÔNG thử lại bằng mgmt trong lượt (không bao giờ hai bước tráo chồng).
  let conn = null;
  if (swapConn?.vang) warn(`swap qua mgmt: ${swapConn.vang}`);
  else if (swapConn) {
    try {
      conn = await swapConn.connect();
    } catch (e) {
      warn(`swap qua mgmt: ${e.message}`);
    }
  }
  if (conLai() < 1) {
    await conn?.dong();
    await cleanup();
    kiemTran("swap");
    throw new PhaseError("tran", `quá trần ${tran} s (lượt ${kieu}) ở pha swap: còn chưa tới 1 s để tráo`);
  }
  // HT10 AC-6: hạn của giao dịch tráo = phần trần còn lại (không quá hạn tráo cũ), tính SAU khi nối để giờ nối cũng trừ vào trần.
  const timeoutS = Math.max(1, Math.min(swapTimeoutS, Math.floor(conLai())));
  const swapVao =
    kieu === "tang-dan"
      ? { runId, readAt, plan, columns, pks: khoaBang, gui: soGui, xoa: soXoa, pause: swapPause, timeoutS, dauTruoc: dauCloud }
      : { runId, readAt, plan, counts, columns, pause: swapPause, timeoutS };
  let swapSql = kieu === "tang-dan" ? buildDeltaSwapSql(swapVao) : buildSwapSql(swapVao);
  if (moc.suaTrao) swapSql = moc.suaTrao(swapSql); // lối thử: cấy lỗi/đột biến vào câu tráo
  const duong = conn ? "pooler" : "mgmt";
  const tSwap = Date.now();
  try {
    if (conn) {
      try {
        await conn.query(swapSql);
      } catch (e) {
        await conn.lui();
        throw e;
      }
      await conn.dong();
    } else await exec(swapSql, { retry: false });
  } catch (e) {
    await cleanup();
    const giay = (Date.now() - tSwap) / 1000;
    // Chỉ là quá trần khi hạn của giao dịch lấy từ phần trần còn lại; hạn tráo riêng của HT47 ngắn hơn thì vẫn là lỗi tráo.
    if (e.code === "57014" && timeoutS < swapTimeoutS) throw new PhaseError("tran", `quá trần ${tran} s trong tráo (lượt ${kieu}): ${e.message}`, { duong, giay, quaTran: true });
    // HT10 AC-4, HT85 AC-4: lỗi có mã SQLSTATE = Postgres đã lùi giao dịch → cờ hỏng, lượt kế trọn. Không mã (đứt kết nối, cổng mgmt cắt) =
    // không biết đã COMMIT chưa → không đánh cờ: lượt kế so mã lượt của cloud với sổ là biết.
    throw Object.assign(new PhaseError("swap", e.message, { duong, giay }), { daLui: daLuiChac(e.code) });
  }
  khoa.daTrao = true;
  const swapGiay = (Date.now() - tSwap) / 1000;
  log(`  tráo qua ${duong}: ${swapGiay.toFixed(1)} s`);
  if (swapGiay > SWAP_CHAM_S) warn(`swap chậm: ${swapGiay.toFixed(1)} s (ngưỡng ${SWAP_CHAM_S} s)`);
  lap("swap");
  const swap = { duong, giay: Number(swapGiay.toFixed(1)), cham: swapGiay > SWAP_CHAM_S };

  // 5b. HT10: ghi sổ ngay sau COMMIT (cloud đã giữ dòng). Hỏng ghi → cờ sổ hỏng, lượt kế trọn.
  if (ghiSoBat && so?.trangThai !== "vang") {
    const vn = gioVn(now());
    const tronNgay = kieu === "tron" && vn.gio >= bien.tronGio ? vn.ngay : null;
    const bang = new Map([...bangSo].map(([t, b]) => [t, { moi: b.moi, gui: b.guiPk, xoa: b.xoa }]));
    try {
      await ghiSo(local, { runId, bang, tuDien, tron: kieu === "tron", tronNgay, daDoc: { epTron: so.epTron, mo: so.mo }, rieng });
    } catch (e) {
      warn(`ghi sổ băm hỏng: ${e.message}`);
      // Đường riêng không để cờ: mã lượt trên cloud giờ khác sổ, lượt thường kế tự chép trọn.
      if (!rieng) await danhDauHong(local, `ghi sổ ${runId} hỏng: ${e.message}`).catch(() => {});
    }
  }
  lap("so-ghi");

  // 6. leak gate — trần riêng 45 s (HT10 AC-6), một hẹn giờ cho mọi lần thử và giờ chờ giữa các lần (HT115)
  let hen;
  const henCat = () => {
    const p = new Promise((_, rej) => {
      hen = setTimeout(() => rej(Object.assign(new Error(`leak gate quá ${LEAK_GATE_TRAN_S} s`), { hetGio: true })), LEAK_GATE_TRAN_S * 1000);
    });
    p.catch(() => {}); // hết giờ đúng lúc không ai đợi thì không được làm sập tiến trình
    return p;
  };
  const cat = henCat();
  const motLanSoat = async (exec, cat) => {
    let leaks;
    leaks = await Promise.race([leakGate(exec), cat]);
    return leaks;
  };
  /** HT115 AC-4..6: cloud không trả lời hay lỗi máy chủ thì soát lại TRỌN bộ câu; đã thấy vi phạm thì dừng ngay, lỗi nào đi kèm cũng không che được.
   *  Hết lượt thử, hết giờ, hay bị DB cắt vì quá hạn: «chưa soát được», lượt vẫn hỏng. Lỗi khác: hỏng ngay như cũ. */
  const soatCoThuLai = async () => {
    const choSoat = moc.choSoat ?? ((s) => new Promise((r) => setTimeout(r, s * 1000)));
    const chuaSoat = (lyDo) => Object.assign(new PhaseError("gate", `đã ghi, chưa soát được: ${lyDo}`), { chuaSoat: true });
    for (let k = 0; ; k++) {
      const canh = kemViPham(exec);
      let loi;
      try {
        return await motLanSoat(canh, cat);
      } catch (e) {
        loi = e;
      }
      if (canh.viPham.length) return [...canh.viPham];
      const thuDuoc = loi.khongToi ?? loi.loiMayChu;
      if (!thuDuoc && !loi.hetGio && loi.code !== "57014") throw new PhaseError("gate", loi.message);
      const lyDo = loi.khongToi ? `fetch failed — không tới được cloud (${loi.khongToi})` : loi.message;
      const cho = thuDuoc ? SOAT_LAI_CHO_S[k] : undefined;
      if (cho === undefined) throw chuaSoat(lyDo);
      warn(`cổng soát lần ${k + 1}/${SOAT_LAI_CHO_S.length + 1} không được trả lời (${thuDuoc}), thử lại sau ${cho} s`);
      await Promise.race([choSoat(cho), cat]).catch((e) => {
        throw chuaSoat(`${lyDo}; ${e.message}`);
      });
    }
  };
  let leaks;
  try {
    leaks = await soatCoThuLai();
  } finally {
    clearTimeout(hen);
  }
  lap("gate");
  if (leaks.length) throw new PhaseError("gate", `LEAK GATE FAIL (sau tráo): ${leaks.join(", ")}`);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const ra = { runId, total, counts, timings, warnings, che: daChe, swap, swapVao, kieu, lyDoKieu, soGui, soXoa };
  if (!rieng) return ra;
  const guiTin = [...new Set([...bangSo.values()].flatMap((b) => maTin(b.guiPk)))];
  const rutTin = maTin(bangSo.get("sale_offers").xoa);
  return { ...ra, gui: guiTin.length, rut: rutTin.length, hoan, guiTin, rutTin };
}

/** Đường chạy của tiến trình sync: in như log launchd đọc, trả mã thoát (0 xong, 1 gãy). main() chỉ dựng
 * deps thật rồi gọi hàm này — thước đo đúng dòng SYNC FAIL mà không cần đổi đích cloud. */
/** Dòng lượt xong của nhật ký sync. Phần đầu «sync xong <ISO> (run <id>)» là khuôn TT1 (scripts/thuoc-dang-den-invest.mjs) và lệnh đo
 *  nhịp (scripts/do-nhip-cloud-sync.mjs) đọc; HT10 nối «; kieu <tron|tang-dan>» ở cuối. Đổi phần đầu là vỡ hai bên đọc. */
export function dongXong(r, started, xong = new Date()) {
  const tm = Object.entries(r.timings).map(([k, v]) => `${k} ${v.toFixed(1)}s`).join(" · ");
  return `sync xong ${xong.toISOString()} (run ${r.runId}): ${r.total} dòng, ${Object.keys(r.counts).length} bảng; ${tm}; tổng ${((xong - started) / 1000).toFixed(1)}s; leak gate PASS; kieu ${r.kieu}`;
}

export async function runMain({ local, exec, swapConn = null, swapStateFile = null, out = console.log, err = console.error, onKetQua = null, ...thu }) {
  const started = new Date();
  out(`sync bắt đầu ${started.toISOString()}`);
  const ghiSwap = async (o) => {
    if (!swapStateFile) return;
    const { writeFile } = await import("node:fs/promises");
    await writeFile(swapStateFile, JSON.stringify({ at: new Date().toISOString(), nguong_s: SWAP_CHAM_S, ...o }) + "\n").catch(() => {});
  };
  try {
    const r = await syncOnce({ local, exec, log: out, swapConn, ...thu });
    onKetQua?.(r); // lối thử: đầu vào của buildSwapSql để so nguyên văn câu đã gửi
    await ghiSwap({ ket_cuc: "xong", run: r.runId, ...r.swap, warn: r.warnings.filter((w) => /^swap /.test(w)) });
    for (const [t, n] of Object.entries(r.counts)) out(`  ${t}: ${n}`);
    out(dongXong(r, started));
    return 0;
  } catch (e) {
    err(`SYNC FAIL [${e.phase ?? "?"}] ${new Date().toISOString()}: ${e.message}`);
    if (e.phase === "swap") await ghiSwap({ ket_cuc: "hong", ...(e.swap ?? {}), loi: String(e.message).slice(0, 200) });
    if (e.phase === "tran") await ghiSwap({ ket_cuc: "qua-tran", ...(e.swap ?? {}), loi: String(e.message).slice(0, 200) });
    return 1;
  }
}

/** PL22: một lượt đẩy riêng tin S03, in như nhật ký của lượt nhanh. Trả 0 khi xong, nhường hay không có gì đổi; 1 khi hỏng. Không dòng nào mở đầu
 *  bằng «sync xong», «SYNC FAIL»: các bộ đọc nhật ký của lượt thường không được đếm nhầm. */
export async function runRieng({ local, exec, swapConn = null, out = console.log, err = console.error, onKetQua = null, ...thu }) {
  const bd = Date.now();
  const giay = () => ((Date.now() - bd) / 1000).toFixed(1);
  try {
    const r = await syncOnce({ local, exec, log: out, swapConn, ...thu, rieng: true });
    onKetQua?.(r);
    const cho = r.hoan.khu_vuc || r.hoan.toa ? ` · hoãn tới lượt thường: ${r.hoan.khu_vuc} tin (khu vực chưa có trên cloud), ${r.hoan.toa} nơi gắn (toà chưa có trên cloud)` : "";
    if (r.nhuong) out(`đẩy riêng nhường: ${r.nhuong}${cho}`);
    else if (!r.runId) out(`đẩy riêng: không có gì đổi, ${giay()} s${cho}`);
    else out(`ĐẨY RIÊNG S03 xong ${new Date().toISOString()} (run ${r.runId}): gửi ${r.gui} tin, rút ${r.rut} tin, ${giay()} s${cho}`);
    return 0;
  } catch (e) {
    err(`ĐẨY RIÊNG HỎNG [${e.phase ?? "?"}] ${new Date().toISOString()}: ${e.message}`);
    return 1;
  }
}

/** `--kiem-anon`: chỉ ĐỌC catalog cloud, in từng quyền đọc công khai còn mở; mã 1 khi có. Mạnh chạy trên prod
 * sau khi áp 037, trước khi merge leak gate (docs/ops/supabase-lock-anon-rls.md). */
export async function runKiemAnon({ exec, out = console.log }) {
  const found = await anonReadable(exec);
  if (!found.length) {
    out(`kiem-anon: sạch — anon/authenticated không đọc được quan hệ nào trong public (chừa ${PUBLIC_READ_ALLOW.join(", ")})`);
    return 0;
  }
  for (const v of found) out(`kiem-anon: ${v}`);
  out(`kiem-anon: ${found.length} vi phạm`);
  return 1;
}

/** `--kiem-cot`: chỉ ĐỌC catalog cloud, in từng cột ngoài CLOUD_ALLOW và bảng tầng A có dòng; mã 1 khi có. Mạnh chạy
 * trên prod trước khi merge NT2 — cloud còn cột thừa thì mọi lượt sync dừng ở pha gate (docs/ops/runtime-map.md). */
export async function runKiemCot({ exec, out = console.log }) {
  const found = await piiColumnLeaks(exec);
  if (!found.length) {
    out(`kiem-cot: sạch — cột ${Object.keys(CLOUD_ALLOW).join(", ")} trên cloud đều trong CLOUD_ALLOW; ${TIER_A_TABLES.join(", ")} vắng hoặc rỗng`);
    return 0;
  }
  for (const v of found) out(`kiem-cot: ${v}`);
  out(`kiem-cot: ${found.length} vi phạm`);
  return 1;
}

/** exec của lượt khô: mọi lời gọi cloud là lỗi — lượt khô không được chạm cloud dù chỉ đọc. */
export const execKho = async () => {
  throw new Error("lượt khô (--kho): không gọi cloud");
};

/** `--kho` (HT26 AC-5): một lượt đọc + che + soát trên máy thu thật, KHÔNG đường nào tới cloud (không đọc tệp khoá, exec chặn mọi lời
 *  gọi). In số dòng, số ô che theo bảng.cột, thời gian từng pha và phép đếm thô độc lập trên payload đã che; mã 0 khi bộ chặn và
 *  phép đếm thô đều ra 0. Không in giá trị. `fill`, `che: false` chỉ cho thước E5 (chiều đỏ «ô bẩn» trên vài bảng thật); dòng lệnh
 *  `--kho` không bao giờ đặt. */
/** HT10 E10 `--kho --do-toc`: hai lượt khô trên máy thu, KHÔNG đường nào tới cloud, KHÔNG ghi bảng sổ: lượt trọn dựng sổ trong bộ
 *  nhớ, rồi lượt tăng dần trên sổ ấy (snapshot mới — dòng đổi là dòng đổi thật giữa hai lần đọc). In số dòng gửi/xoá theo bảng và
 *  thời lượng từng pha. Mã 0 khi lượt trọn ≤ `nguongTron` s và lượt tăng dần ≤ `nguongTang` s. Không in giá trị. */
export async function runDoToc({ local, out = console.log, err = console.error, sourceEntries, fill = FILL, nguongTron = 120, nguongTang = 60 } = {}) {
  // DB đích thiếu bảng/view của FILL (bản chép chưa áp migration mới, vd 148 của VT1) → thoát 2 nêu tên, không gãy giữa pha đọc
  // (S4 vòng 3: E10 đỏ vì bản chép trên M5 chưa có 148 trong khi DB máy thu thật đã có).
  const { rows: thieu } = await local.query(`SELECT t FROM unnest($1::text[]) t WHERE to_regclass('public.' || t) IS NULL`, [fill]);
  if (thieu.length) {
    err(`do-toc: DB đích thiếu ${thieu.length} bảng/view của FILL: ${thieu.map((r) => r.t).join(", ")} — áp migration còn thiếu trên DB này (vd 148_gan_tin_len_cloud) rồi chạy lại`);
    return 2;
  }
  try {
    const t0 = Date.now();
    const a = await syncOnce({ local, exec: execKho, log: out, kho: true, sourceEntries, fill, kieu: "tron", so: { trangThai: "rong", bang: new Map() } });
    const gTron = (Date.now() - t0) / 1000;
    const so = { trangThai: "tot", tuDien: a.tuDien, tronNgay: null, bang: new Map([...a.bangSo].map(([t, b]) => [t, b.moi])) };
    const t1 = Date.now();
    const b = await syncOnce({ local, exec: execKho, log: out, kho: true, sourceEntries, fill, kieu: "tang-dan", so });
    const gTang = (Date.now() - t1) / 1000;
    for (const t of Object.keys(b.counts)) out(`  ${t}: ${b.counts[t]} dòng · gửi ${b.soGui[t] ?? 0} · xoá ${b.soXoa[t] ?? 0}`);
    const tm = (r) => Object.entries(r.timings).map(([k, v]) => `${k} ${v.toFixed(1)}s`).join(" · ");
    out(`do-toc trọn: ${tm(a)}`);
    out(`do-toc tăng dần: ${tm(b)}`);
    const cong = (o) => Object.values(o).reduce((x, y) => x + y, 0);
    out(`do-toc: trọn ${gTron.toFixed(1)}s (ngưỡng ${nguongTron}s) · tăng dần ${gTang.toFixed(1)}s (ngưỡng ${nguongTang}s); gửi ${cong(b.soGui)} dòng, xoá ${cong(b.soXoa)} khoá`);
    return gTron <= nguongTron && gTang <= nguongTang ? 0 : 1;
  } catch (e) {
    err(`DO-TOC FAIL [${e.phase ?? "?"}] ${new Date().toISOString()}: ${e.message}`);
    return 1;
  }
}

export async function runKho({ local, out = console.log, err = console.error, sourceEntries, fill = FILL, che: cheBat = true } = {}) {
  const t0 = Date.now();
  try {
    const r = await syncOnce({ local, exec: execKho, log: out, kho: true, sourceEntries, fill, che: cheBat });
    const tDoc = (Date.now() - t0) / 1000;
    for (const [t, n] of Object.entries(r.counts)) out(`  ${t}: ${n}`);
    const che = Object.entries(r.che).sort(([x], [y]) => x.localeCompare(y));
    for (const [k, n] of che) out(`  che ${k}: ${n}`);
    out(`kho che: ${che.reduce((s, [, n]) => s + n, 0)} ô ở ${che.length} bảng.cột`);
    out("kho bộ chặn: 0 (mọi bảng, sau che)");
    // Phép đếm thô ĐỘC LẬP với lõi che/soát: khớp thẳng chuỗi gốc của sổ, không phân biệt hoa thường (scripts/do-ten-nguon-cloud.mjs).
    const { demThoDuLieu } = await import("../scripts/do-ten-nguon-cloud.mjs");
    const entries = sourceEntries ?? (await docSourceNameEntries(local));
    const tho = demThoDuLieu(r.data, entries);
    const thoTong = Object.values(tho).reduce((s, n) => s + n, 0);
    for (const [k, n] of Object.entries(tho)) out(`  thô còn ${k}: ${n}`);
    out(`kho đếm thô độc lập trên payload đã che: ${thoTong}`);
    const tm = Object.entries(r.timings).map(([k, v]) => `${k} ${v.toFixed(1)}s`).join(" · ");
    const pha = (r.timings.read ?? 0) + (r.timings.che ?? 0) + (r.timings.scan ?? 0);
    out(`kho xong: ${r.total} dòng, ${Object.keys(r.counts).length} bảng; ${tm}; pha đọc+che+soát ${pha.toFixed(1)}s; tới hết soát ${tDoc.toFixed(1)}s`);
    return thoTong === 0 ? 0 : 1;
  } catch (e) {
    err(`KHO FAIL [${e.phase ?? "?"}] ${new Date().toISOString()}: ${e.message}`);
    return 1;
  }
}

/** Hai đường gọi tới cloud thật và biến của lượt, đọc từ ~/.oneinvest/cloud.env. Chỉ dòng lệnh gọi: test không bao giờ đi qua đây. */
export async function moDuongCloud() {
  const env = await readFile(path.join(homedir(), ".oneinvest/cloud.env"), "utf8");
  const token = process.env.SUPABASE_MGMT_TOKEN ?? env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  // HT47: khoá đường tráo pooler (role sync_swap). Vắng → bước tráo đi mgmt như cũ, kèm một dòng WARN.
  const khoa = swapKhoa(env, process.env);
  // HT10, HT85 AC-6: kiểu lượt, trần lượt tăng dần và số dòng đổi tối đa đọc từ môi trường, rồi từ cloud.env (scripts/cloud-sync-kieu.mjs).
  return { exec: mgmtExec(token), swapConn: khoa.vang ? khoa : swapPgConn(khoa), env: { ...docCauHinhTep(env), ...process.env } };
}

async function main() {
  if (process.argv.includes("--kho")) {
    // Lượt khô: không đọc tệp khoá cloud, không dựng exec thật; DB máy thu chỉ đọc.
    const local = new pg.Client({ connectionString: LOCAL_URL, types: localTypes, options: "-c default_transaction_read_only=on" });
    await local.connect();
    try {
      process.exitCode = process.argv.includes("--do-toc") ? await runDoToc({ local }) : await runKho({ local });
    } finally {
      await local.end();
    }
    return;
  }
  if (process.argv.includes("--cong-tac-nguoi")) {
    // NG5 AC-10: ghi công tắc ở máy thu, không đọc khoá cloud, không gọi cloud.
    const sau = (co) => process.argv[process.argv.indexOf(co) + 1];
    const gt = sau("--cong-tac-nguoi");
    const local = new pg.Client({ connectionString: LOCAL_URL, types: localTypes });
    await local.connect();
    try {
      await ghiCongTacNguoi(local, { bat: gt === "bat" ? true : gt === "tat" ? false : null, lyDo: process.argv.includes("--ly-do") ? sau("--ly-do") : "" });
      console.log(`công tắc ${CONG_TAC_NGUOI}: ${(await congTacNguoi(local)) ? "bật" : "tắt"}`);
    } catch (e) {
      console.error(`sync-cloud: ${e.message}`);
      process.exitCode = 2;
    } finally {
      await local.end();
    }
    return;
  }
  const { exec, swapConn, env } = await moDuongCloud();
  if (process.argv.includes("--kiem-anon")) {
    process.exitCode = await runKiemAnon({ exec });
    return;
  }
  if (process.argv.includes("--kiem-cot")) {
    process.exitCode = await runKiemCot({ exec });
    return;
  }
  const local = new pg.Client({ connectionString: LOCAL_URL, types: localTypes });
  await local.connect();
  try {
    process.exitCode = await runMain({ local, exec, swapConn, swapStateFile: SWAP_STATE_FILE, env, co: { tron: process.argv.includes("--tron") } });
  } finally {
    await local.end();
  }
}

// Chỉ chạy khi gọi trực tiếp (test import FILL/PII_EXCLUDE không được đụng mạng).
// So realpath vì launchd gọi qua symlink ~/dev/one-invest.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
