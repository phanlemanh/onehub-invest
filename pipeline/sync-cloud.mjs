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
import { cheO, docJson } from "./lib/che-ten-nguon-gia-tri.mjs";
import { cheNguoiBan, FOLD_MAP, maskedSourceExpr } from "./lib/che-nguoi-ban.mjs";
import { tachDong } from "./lib/dong-json.mjs";
import { bienGio, bienSo, bamTuDien, chonKieu, COT_GIO_CHUNG, danhDauHong, docSo, ghiSo, gioVn, khoaVaBam, soSanh } from "./lib/so-bam-cloud.mjs";
import { nameVariants } from "./lib/mask-source-names.mjs";
import { docSourceNameEntries } from "./lib/source-name-entries.mjs";
import { entriesFromTokens, guardValues, tokensFromEntries } from "./lib/tier-a-guard.mjs";
import { kiemBangDay, soatDuLieu, thongDiepS16, tokenS16 } from "./lib/s16-soat.mjs";

const REF = "smqpqiigzulwpmrsrhci";
export const MGMT = `https://api.supabase.com/v1/projects/${REF}/database/query`;
const LOCAL_URL =
  process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";

// local → cloud: bảng airdna_* đổi tên trung tính ref_calib_* (C4 SPL —
// không tên nguồn tầng A trong DB chia sẻ; app đọc qua rewriter db.ts)
// DN4: bí danh vật thể lên cloud dưới tên registry_object_aliases — cloud giữ «registry_aliases» rỗng (leakGate VT1), và data-api đòi
// đúng tên registry_aliases để mở đường danh bạ nên vẫn đóng trên cloud.
// DN4 Task 3: view vùng của toà lên cloud là bảng toa_nut_vung (cloud không có view v_* — leakGate giữ tên v_toa_nut_vung vắng).
export const TEN_CLOUD = Object.freeze({ registry_aliases: "registry_object_aliases", v_toa_nut_vung: "toa_nut_vung" });
export const RENAME = (t) => TEN_CLOUD[t] ?? t.replace(/^airdna_/, "ref_calib_");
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
  // DN4 danh-ba-len-cloud: danh bạ vật thể + bảng nối mã dự án. Bí danh lên cloud tên registry_object_aliases (RENAME); mã nguồn S16
  // lấy bằng đăng nhập đi kèm, chỉ /ops đọc (Mạnh 05/12, sổ danh-ba-len-cloud). Lọc toà L4 và bí danh người ở NGUON_DOC.
  "buildings",
  "stacks",
  "units",
  "registry_aliases",
  "project_link_rules",
  "project_links",
  "s08_project_links",
  "s10_project_links",
  // DN4 Task 3: hai bảng chiếu — vùng của toà (view máy thu, trừ L4) và số đếm danh mục theo nút (câu ở BANG_CHIEU, không dòng thô).
  // project_attributes (view của DA15) vào khi DA15 gộp main.
  "v_toa_nut_vung",
  "registry_catalog_counts",
  "properties",
  "property_offers",
  "area_sources",
  "dq_check_results",
  "offer_price_rank",
  "offer_registry_link",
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
  ],
  sellers: ["phone_hash", "sources", "n_ads", "first_seen", "last_seen", "flags"],
  properties: [
    "id", "geo", "area_id", "project_node", "property_type", "kind", "cluster_key",
    "n_evidence", "first_seen", "last_seen", "created_at", "resolved_by", "verification",
    "verified_by", "verified_at", "bedrooms", "bathrooms", "street", "current_price_vnd",
    "price_history", "seller_phone_hash", "features", "enrichment_log",
    "confidence", "n_sources", "stable_key",
  ],
};
for (const [t, allow] of Object.entries(CLOUD_ALLOW)) {
  const both = allow.filter((c) => [...(PII_EXCLUDE[t] ?? []), ...(SOURCE_EXCLUDE[t] ?? [])].includes(c));
  if (both.length) throw new Error(`CLOUD_ALLOW giao danh sách loại ở ${t}: ${both.join(",")}`);
}

export const CHUNK_BYTES = 1_800_000; // thân yêu cầu mỗi mẻ nạp (413 đo ở ~2,5–4MB)
export const SHRINK_MIN = 0.5; // local < 50% số dòng đang có trên cloud → dừng (local đang dựng dở)
// Bảng được co dưới ngưỡng khi một lượt dọn xác định ghi audit giải thích đúng số dòng còn lại
// (canonical-khong-tin-gia AC-10). Từ SD3 (060) sellers là view trên tin — không còn lượt dọn người bán mồ côi
// nào ghi audit `bait-gap:sellers-orphan`, nên mục sellers bỏ; cơ chế giữ cho bảng khác khai sau.
export const SHRINK_AUDIT = {};
export const SHRINK_AUDIT_HOURS = 24;

/**
 * Quyết định chặn tụt cho một bảng. Co dưới SHRINK_MIN chỉ được qua khi bảng có trong
 * SHRINK_AUDIT và có dòng audit trong SHRINK_AUDIT_HOURS mà detail.remaining = số dòng gửi.
 * @param {{ table: string, local: number, cloud: number, audits: { action: string, at: Date|string, detail: any }[], now: Date|string, auditMap?: Record<string, string> }} a
 * @returns {{ ok: boolean, reason: string }}
 */
export function shrinkVerdict({ table, local, cloud, audits, now, auditMap = SHRINK_AUDIT }) {
  if (!(cloud > 0) || local >= SHRINK_MIN * cloud) return { ok: true, reason: "" };
  const action = auditMap[table];
  const since = new Date(now).getTime() - SHRINK_AUDIT_HOURS * 3600_000;
  const explained = action && audits.some(
    (r) => r.action === action && new Date(r.at).getTime() >= since && Number(r.detail?.remaining) === local,
  );
  if (explained) return { ok: true, reason: `tụt ${table} có audit ${action} khớp ${local} dòng` };
  return {
    ok: false,
    reason: `local tụt ${table}: ${local} < ${SHRINK_MIN * 100}% của ${cloud} dòng trên cloud — local đang dựng dở? không tráo`,
  };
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
  // VT1 gan-tin-len-cloud: nơi gắn danh bạ của tin chỉ lên cùng tin sống. GT9 (tin đọc từ ảnh) gộp sau phải thêm bảng này vào
  // IMAGE_ONLY_ROWS — test VT1-AC-4/chot-tin-anh đỏ khi thiếu.
  offer_registry_link: ["offer_id", "sale_offers", "offer_id"],
};

/** DN4: tám bảng danh bạ (tên máy thu) và tệp DDL cloud của chúng. */
export const DANH_BA_DN4 = ["buildings", "stacks", "units", "registry_aliases", "project_link_rules", "project_links",
  "s08_project_links", "s10_project_links"];
export const CATCHUP_DN4 = "docs/ops/cloud-schema-catchup-2026-12-05-danh-ba.sql";

/**
 * DN4 Task 3: bảng chiếu không có quan hệ cùng tên ở máy thu — tên → câu đọc (thay `FROM <bảng>` trong localReadSql) và cột.
 * registry_catalog_counts: số đếm danh mục dự án đã nạp theo nút (Hỏi-3, sổ d-20261204T211218Z-11), chỉ bốn cột — không cột nào của
 * dòng thô nguồn. `node_id` > 0 = nút đã nối; 0 = có dòng nối mà chưa nối (thẻ chưa duyệt); -1 = chưa có dòng nối. `source`:
 *   S08 — dự án S08 đã nạp (stg_s08_project), nút theo project_links S08 rồi s08_project_links (thứ tự của app doc.ts);
 *   S09 — dự án S09 mới (v_s09_du_an_moi), nút theo project_links S09;
 *   S09-quy-du-an · S09-quy-can · S09-quy-co-gia — dự án có quỹ, căn quỹ, căn có giá của v_s09_db_quy_can (130), nút theo project_links S09.
 */
const NUT_PL = (nguon, ma) => `COALESCE(
      (SELECT pl.asset_node_id FROM project_links pl WHERE pl.source = '${nguon}' AND pl.source_project_id = ${ma} AND pl.status = 'noi'),
      CASE WHEN EXISTS (SELECT 1 FROM project_links pl WHERE pl.source = '${nguon}' AND pl.source_project_id = ${ma}) THEN 0 ELSE -1 END)`;
export const BANG_CHIEU = {
  registry_catalog_counts: `
WITH s08 AS (
  SELECT p.project_id, COALESCE(
      (SELECT pl.asset_node_id FROM project_links pl WHERE pl.source = 'S08' AND pl.source_project_id = p.project_id AND pl.status = 'noi'),
      (SELECT l.asset_node_id FROM s08_project_links l WHERE l.project_id = p.project_id AND l.status = 'noi'),
      CASE WHEN EXISTS (SELECT 1 FROM project_links pl WHERE pl.source = 'S08' AND pl.source_project_id = p.project_id)
             OR EXISTS (SELECT 1 FROM s08_project_links l WHERE l.project_id = p.project_id) THEN 0 ELSE -1 END) AS node_id
    FROM (SELECT DISTINCT project_id FROM stg_s08_project) p
), s09 AS (
  SELECT d.project_id, ${NUT_PL("S09", "d.project_id")} AS node_id FROM v_s09_du_an_moi d
), quy AS (
  SELECT q.du_an_id, count(*)::int AS can, (count(*) FILTER (WHERE q.gia_ban_min IS NOT NULL OR q.gia_ban_max IS NOT NULL))::int AS co_gia,
         ${NUT_PL("S09", "q.du_an_id")} AS node_id
    FROM v_s09_db_quy_can q GROUP BY q.du_an_id
)
SELECT node_id::bigint AS node_id, 'S08'::text AS source, count(*)::int AS n, current_date AS as_of FROM s08 GROUP BY node_id
UNION ALL SELECT node_id::bigint, 'S09', count(*)::int, current_date FROM s09 GROUP BY node_id
UNION ALL SELECT node_id::bigint, 'S09-quy-du-an', count(*)::int, current_date FROM quy GROUP BY node_id
UNION ALL SELECT node_id::bigint, 'S09-quy-can', sum(can)::int, current_date FROM quy GROUP BY node_id
UNION ALL SELECT node_id::bigint, 'S09-quy-co-gia', sum(co_gia)::int, current_date FROM quy GROUP BY node_id`,
};
// Không đóng băng (như NGUON_DOC): thước DN4-AC-4 đột biến hai bảng này cho chiều đỏ «cột lạ» rồi trả lại.
export const CHIEU_COT = { registry_catalog_counts: ["node_id", "source", "n", "as_of"] };
/** DN4 Task 3: bảng chiếu (tên máy thu) và tên cloud — chờ DDL cloud như tám bảng danh bạ. */
export const BANG_CHIEU_DN4 = ["v_toa_nut_vung", "registry_catalog_counts"];

/**
 * Bảng FILL được phép vắng trên cloud: cloud chưa áp DDL của nó thì lượt sync bỏ qua đúng bảng ấy với một dòng, các bảng khác
 * chép như cũ (CG9 Hỏi-5 — gộp mã không chờ lịch áp DDL cloud). Bảng ngoài tập này vắng vẫn dừng «cloud thiếu bảng».
 */
export const BANG_TUY_CHON = new Map([
  ["offer_price_rank", "docs/ops/cloud-schema-catchup-2026-11-14-offer-price-rank.sql"],
  // VT1: hai bảng chờ DDL cloud (lời riêng của Mạnh); trước lượt áp, sync bỏ qua với một dòng.
  ["registry_buildings", "docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql"],
  ["offer_registry_link", "docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql"],
  // DN4: tám bảng danh bạ chờ DDL cloud (lời riêng của Mạnh); trước lượt áp, sync bỏ qua với một dòng.
  ...[...DANH_BA_DN4, ...BANG_CHIEU_DN4].map((t) => [RENAME(t), CATCHUP_DN4]),
]);

/** Dòng ở lại máy thu dù bảng có trong FILL. SM1: số mốc S03 lên cloud trong khối `dataFlow`, không màn cloud nào đọc dòng này (Hỏi-4, Mạnh 18/11). */
export const LOCAL_ONLY_ROWS = { dq_check_results: `${q("check_name")} IS DISTINCT FROM 's03-moc-ngay'` };

/** DN4: toà L4 (toà chứa nhà riêng, view v_toa_l4 của 167) và vật của nó ở lại máy thu; bí danh người (pty_) không bao giờ lên. */
const L4_TOA = "SELECT building_key FROM v_toa_l4";
const L4_VAT = `${L4_TOA} UNION ALL SELECT stack_key FROM stacks WHERE building_key IN (${L4_TOA})
    UNION ALL SELECT unit_key FROM units WHERE building_key IN (${L4_TOA})`;
export const NGUON_DOC = {
  buildings: `${q("building_key")} NOT IN (${L4_TOA})`,
  stacks: `${q("building_key")} NOT IN (${L4_TOA})`,
  units: `${q("building_key")} NOT IN (${L4_TOA})`,
  registry_buildings: `${q("building_key")} NOT IN (${L4_TOA})`,
  v_toa_nut_vung: `${q("building_key")} NOT IN (${L4_TOA})`,
  registry_aliases: `${q("object_key")} !~ '^pty_' AND ${q("object_key")} NOT IN (${L4_VAT})`,
};
/** Bảng mà câu đọc cần v_toa_l4: máy thu chưa áp 167 thì lượt bỏ qua cả nhóm với một dòng, không gửi toà L4 lên. */
export const CAN_V_TOA_L4 = Object.keys(NGUON_DOC);
/** Quan hệ máy thu mà câu đọc của bảng chiếu cần (ngoài v_toa_l4): thiếu thì lượt bỏ qua đúng bảng ấy với một dòng. */
export const CAN_QUAN_HE = Object.freeze({
  v_toa_nut_vung: ["v_toa_nut_vung"],
  registry_catalog_counts: ["stg_s08_project", "s08_project_links", "project_links", "v_s09_du_an_moi", "v_s09_db_quy_can"],
});

/** Mệnh đề WHERE của câu đọc local: bảng con theo cha sống, bảng có dòng chỉ ở máy thu thì loại dòng đó (rỗng với bảng khác). */
export function childFilterSql(table) {
  const p = CHILD_OF_LIVE[table];
  const dk = [];
  if (p) dk.push(`${q(p[0])} IN (SELECT ${q(p[2])} FROM ${q(p[1])})`);
  if (LOCAL_ONLY_ROWS[table]) dk.push(LOCAL_ONLY_ROWS[table]);
  if (NGUON_DOC[table]) dk.push(NGUON_DOC[table]);
  return dk.length ? ` WHERE ${dk.join(" AND ")}` : "";
}

/** Câu đọc local của một bảng sync: danh sách cột đã lọc + lọc cha sống. */
export function localReadSql(table, list) {
  const nguon = BANG_CHIEU[table] ? `(${BANG_CHIEU[table]}) AS ${q(table)}` : q(table);
  return `SELECT row_to_json(x)::text AS j FROM (SELECT ${list || "1 AS _"} FROM ${nguon}${childFilterSql(table)}) x`;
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

/** HT10: khoá của bảng mà cloud không khai khoá chính (ở máy thu là view; bảng cloud của chúng giữ cột này làm khoá). Tên cloud. */
export const KHOA_VIEW = Object.freeze({ sale_offers: ["offer_id"], listings: ["id"], sellers: ["phone_hash"],
  // DN4 Task 3: khoá của hai bảng chiếu (tên cloud) — trùng khoá chính của DDL cloud.
  toa_nut_vung: ["building_key"], registry_catalog_counts: ["node_id", "source"] });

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
 */
export function keoCon({ bangSo, day, so, fkCot, thuTu }) {
  let them = 0;
  for (const cha of thuTu) {
    const bc = bangSo.get(cha);
    if (!bc) continue;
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

/**
 * HT10: MỘT chuỗi BEGIN … COMMIT tráo theo khoá cho lượt tăng dần. Thân (kiểm lượt, kiểm staging, xoá, chèn) gói trong MỘT khối
 * `DO` để `statement_timeout` (= `timeoutS`, phần trần còn lại) tính trên cả thân. Xoá theo thứ tự con trước cha: bảng thường xoá
 * khoá vắng (`-<bảng>`) và khoá dòng gửi (`<bảng>`); bảng giữ-chỗ chỉ xoá khoá vắng rồi chèn `ON CONFLICT … DO UPDATE` như đường
 * trọn. Chèn cha trước con. `gui[t]`, `xoa[t]` = số dòng đã nạp dưới hai tên; `pks[t]` = cột khoá; `pause` = móc thử trong khối.
 */
export function buildDeltaSwapSql({ runId, readAt, plan, columns, pks, gui, xoa, pause = 0, timeoutS }) {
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
 * Không chắc → đánh dấu sổ hỏng để lượt kế chạy trọn (M5.MSA S4 vòng 1 #8). 57014 (statement_timeout) vẫn là đã lùi.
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
export function cheDong(j, { entries, loc = boLoc(entries), cot = new Set(), khoaTrung = khoaTrungCua(cot, loc), ct = "?", dem = {}, cheOImpl = cheO }) {
  if (!dongQuaLoc(j, cot, khoaTrung, loc)) return j;
  let out = null;
  let at = 0;
  for (const { k, a, b } of tachDong(j)) {
    const c0 = j.charCodeAt(a);
    if (c0 !== 34 && c0 !== 123 && c0 !== 91) continue; // số, true/false/null: không mang chữ
    const raw = j.slice(a, b);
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
export function cheDuLieu(data, entries, { columns = {}, cheOImpl = cheO } = {}) {
  if (!entries?.length) throw new PhaseError("che", "không có từ điển tên nguồn — không che được, không gửi");
  const loc = boLoc(entries);
  const dem = {};
  for (const [ct, rows] of data) {
    const cot = new Set(columns[ct] ?? []);
    const khoaTrung = khoaTrungCua(cot, loc);
    for (let i = 0; i < rows.length; i++) rows[i] = cheDong(rows[i], { entries, loc, cot, khoaTrung, ct, dem, cheOImpl });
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
export function assertNoSourceNames(data, tokens, { columns } = {}) {
  const entries = entriesFromTokens(tokens);
  if (!entries.length) throw new PhaseError("scan", "không có token tên nguồn — không soát được, không gửi");
  const loc = boLoc(entries);
  for (const [ct, rows] of data) {
    const cot = new Set(columns?.[ct] ?? []);
    const khoaTrung = khoaTrungCua(cot, loc);
    for (const j of rows) {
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

/** HT47 AC-6: trạng thái bước tráo của lượt cuối (đường, giây, chậm, kết cục) — push-ops-facts chở lên ops_heartbeat. */
export const SWAP_STATE_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "logs/cloud-sync-swap.json");

/** exec(sql) qua Management API. Thử lại 429/502/503/504 có lùi; `{ retry: false }` cho
 * lời gọi không lặp được (tráo — đã COMMIT mà lặp lại sẽ báo lỗi giả). */
export function mgmtExec(token, { fetchImpl = fetch, retries = 4, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), url = MGMT } = {}) {
  return async (query, { retry = true } = {}) => {
    for (let attempt = 0; ; attempt++) {
      const res = await fetchImpl(url, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ query }),
      });
      if (res.ok) return res.json();
      const body = (await res.text()).slice(0, 300);
      if (retry && [429, 502, 503, 504].includes(res.status) && attempt < retries) {
        await sleep(1000 * 2 ** attempt);
        continue;
      }
      throw new Error(`mgmt ${res.status}: ${body}`);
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

/** Bảng phải vắng hoặc 0 dòng ở cloud (leakGate). data_flow_snapshot (DF1, 051): số tổng hợp chỉ ở máy thu — lên cloud bằng khối bản
 * tin. media (NH1, 053): URL ảnh S06 mang tên miền nguồn. VT1 (AC-6): dữ kiện trường, bí danh danh bạ (tên máy thu — DN4 đưa bí danh vật
 * thể lên dưới tên registry_object_aliases) và ba view gắn thô chỉ ở máy thu. DN4 thêm view vùng của toà (cloud nhận bảng chiếu
 * toa_nut_vung) và bảng thô S08. */
export const LEAK_CHECKS = Object.freeze(["source_registry", "airbnb_snapshots", "data_flow_snapshot", "media",
  "field_assertions", "registry_aliases", "offer_project", "offer_building", "offer_unit", "v_toa_nut_vung", "v_toa_l4"]);

/** Leak gate — tầng A / thô phải vắng hoặc 0 dòng ở cloud; seller_ref chỉ dạng S0x;
 * anon/authenticated không vào được sync_stage; cột bảng người bán ⊆ CLOUD_ALLOW, bảng tầng A rỗng (NT2).
 * Trả danh sách vi phạm (rỗng = PASS). */
export async function leakGate(exec, { bangCam = LEAK_CHECKS } = {}) {
  const leaks = [];
  // `bangCam` chỉ để thước đổi danh sách (chiều đỏ của DN4-AC-3); đường chạy thật luôn dùng LEAK_CHECKS.
  const checks = [...bangCam];
  const stg = await exec(
    `SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_name LIKE 'stg_%'`,
  );
  for (const { table_name } of stg) checks.push(table_name);
  for (const t of checks) {
    // Bảng VẮNG MẶT ở cloud = sạch tuyệt đối — check existence trước (tránh 42P01).
    const ex = await exec(`SELECT to_regclass(${lit(t)})::text AS r`);
    if (!ex[0].r) continue;
    const r = await exec(`SELECT count(*)::int AS n FROM public.${q(t)}`);
    if (r[0].n > 0) leaks.push(`${t}=${r[0].n}`);
  }
  const airdna = await exec(
    `SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema='public' AND table_name LIKE 'airdna%'`,
  );
  if (airdna[0].n > 0) leaks.push(`còn ${airdna[0].n} bảng airdna% ở cloud`);
  const ref = await exec(
    `SELECT count(*)::int AS n FROM public.sale_offers WHERE seller_ref IS NOT NULL AND seller_ref !~ ${lit(SELLER_REF_RE)}`,
  );
  if (ref[0].n > 0) leaks.push(`sale_offers.seller_ref chưa chuẩn hoá S0x: ${ref[0].n} dòng`);
  // DN4: bí danh người (pty_) không bao giờ lên; bảng bí danh vật thể có mặt thì phải không có dòng pty_.
  const oa = await exec(`SELECT to_regclass('public.registry_object_aliases')::text AS r`);
  if (oa[0]?.r) {
    const p = await exec(`SELECT count(*)::int AS n FROM public.registry_object_aliases WHERE object_key ~ '^pty_'`);
    if (p[0].n > 0) leaks.push(`registry_object_aliases.pty_=${p[0].n}`);
  }
  const acl = await exec(`SELECT count(*)::int AS n FROM pg_roles r
    WHERE r.rolname IN ('anon','authenticated') AND has_schema_privilege(r.rolname, 'sync_stage', 'USAGE')`);
  if (acl[0].n > 0) leaks.push("anon/authenticated có USAGE trên sync_stage");
  leaks.push(...(await anonReadable(exec)));
  leaks.push(...(await piiColumnLeaks(exec)));
  return leaks;
}

/** Bảng tầng A (AGENTS.md luật 6: hồ sơ người dùng app, user_events/user_profile, review_queue) — có ở cloud thì phải 0 dòng. */
export const TIER_A_TABLES = ["user_events", "user_profile", "review_queue"];

/** NT2 (soat-tang-a-moi-duong-len-cloud): cột cloud của bảng người bán phải ⊆ CLOUD_ALLOW — cột ngoài danh sách (kể cả
 * đang rỗng) là chỗ một bản ghi sau đổ PII lên được; bảng tầng A có ở cloud phải rỗng. Phạm vi cột theo Hỏi-2 = A: chỉ ba
 * bảng có CLOUD_ALLOW (bảng sync khác không có danh sách cột — PROXY). Trả danh sách vi phạm (rỗng = sạch). */
export async function piiColumnLeaks(exec) {
  const leaks = [];
  const tables = Object.keys(CLOUD_ALLOW);
  const cols = await exec(`SELECT table_name AS t, column_name AS c FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ANY(ARRAY[${tables.map((t) => lit(RENAME(t))).join(",")}])
    ORDER BY table_name, ordinal_position`);
  for (const { t, c } of cols) {
    const allow = CLOUD_ALLOW[tables.find((x) => RENAME(x) === t)];
    if (!allow.includes(c)) leaks.push(`cột ngoài danh sách cho phép: ${t}.${c}`);
  }
  for (const t of TIER_A_TABLES) {
    const [ex] = await exec(`SELECT to_regclass(${lit(`public.${t}`)})::text AS r`);
    if (!ex?.r) continue;
    const [r] = await exec(`SELECT count(*)::int AS n FROM public.${q(t)}`);
    if (r.n > 0) leaks.push(`bảng tầng A có dòng: ${t}=${r.n}`);
  }
  return leaks;
}

/** Chốt cột PII + bảng tầng A trước khi gửi (NT2) — vi phạm hay lỗi truy vấn đều dừng lượt ở pha gate, trước khi tráo. */
async function gatePii(exec) {
  let found;
  try {
    found = await piiColumnLeaks(exec);
  } catch (e) {
    throw new PhaseError("gate", e.message);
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
  const [role] = await exec(`SELECT count(*)::int AS n FROM pg_roles WHERE rolname = 'anon'`);
  if (!role || role.n === 0) return ["cloud không có role anon — không kiểm được quyền đọc công khai"];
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
  return rows.map((r) => {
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
  });
}

/** Chốt quyền đọc công khai trước khi gửi — vi phạm hay lỗi truy vấn đều dừng lượt ở pha gate. */
async function gateAnon(exec) {
  let found;
  try {
    found = await anonReadable(exec);
  } catch (e) {
    throw new PhaseError("gate", e.message);
  }
  if (found.length) throw new PhaseError("gate", `LEAK GATE FAIL (trước khi gửi): ${found.join(", ")}`);
}

/** Một lượt đồng bộ. `local`: pg.Client tới DB local (dựng với `types: localTypes`).
 * `exec(sql, opts)` → mảng dòng của câu cuối. Ném PhaseError (`err.phase`) khi gãy.
 * `sourceEntries`: từ điển che ({ code, realName, wholeOnly }); vắng thì đọc source_registry local. `kho` (lượt khô, HT26 AC-5): đọc +
 * che + soát, KHÔNG một lời gọi exec nào — cột lấy từ catalog local, bỏ pha catalog/gate/chặn tụt/nạp/tráo; trả thêm `data`.
 * `che: false` chỉ cho lối thử (đối chứng «bỏ bước che» của AC-2/AC-3) — đường chạy thật không bao giờ đặt. */
export async function syncOnce({ local, exec, log = console.log, runId = newRunId(), swapPause = 0, swapTimeoutS = SWAP_TIMEOUT_S, swapConn = null, sourceTokens, sourceEntries, fill = FILL, kho = false, che = true, co = {}, now = () => new Date(), env = process.env, tranGiay = null, kieu: kieuEp = null, so: soVao = null, ghiSoBat = !kho, moc = {} } = {}) {
  const timings = {};
  // HT10 AC-6: biến sai thì dừng ngay, trước mọi lời gọi — NaN làm mất trần hay mất lượt đối soát mà không báo gì.
  let bien;
  try {
    bien = { tranDan: bienSo(env, "CLOUD_SYNC_TRAN_GIAY", 100), tranTron: bienSo(env, "CLOUD_SYNC_TRAN_TRON_GIAY", 1500), tronGio: bienGio(env, "CLOUD_SYNC_TRON_GIO", 3) };
  } catch (e) {
    throw new PhaseError("env", e.message);
  }
  // HT10: trần thời gian của lượt (tính từ đầu lượt tới COMMIT), đặt khi biết kiểu lượt.
  const batDau = Date.now();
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
  if (cam) throw new PhaseError("scan", `bảng ${cam} không được lên cloud (bảng thô S16) — dừng trước khi gửi`);
  const cloudOf = new Map(fill.map((t) => [t, RENAME(t)]));
  let cloudNames = [...cloudOf.values()];
  let arr = `ARRAY[${cloudNames.map(lit).join(",")}]`;
  // DN4: câu đọc của danh bạ lọc toà L4 qua v_toa_l4 (167). Máy thu chưa áp 167 → bỏ qua cả nhóm, không gửi toà L4 lên. Bảng chiếu
  // thiếu quan hệ nguồn (CAN_QUAN_HE) → bỏ qua đúng bảng ấy. Chạy trong pha catalog (lượt thật, trước khi lập kế hoạch tráo) hoặc ngay
  // trước pha đọc (lượt khô). `local` vắng chỉ ở lối thử dừng sớm (cloud giả, không đọc máy thu) — không có gì để lọc.
  const boThieuQuanHe = async () => {
    const can = new Map(fill.map((t) => [t, [...(CAN_V_TOA_L4.includes(t) ? ["v_toa_l4"] : []), ...(CAN_QUAN_HE[t] ?? [])]]).filter(([, r]) => r.length));
    if (!can.size || typeof local?.query !== "function") return;
    const ten = [...new Set([...can.values()].flat())];
    const { rows } = await local.query("SELECT t FROM unnest($1::text[]) t WHERE to_regclass('public.' || t) IS NULL", [ten]);
    const thieu = new Set(rows.map((r) => r.t));
    if (!thieu.size) return;
    const bo = [...can].filter(([, r]) => r.some((x) => thieu.has(x))).map(([t]) => t);
    const l4 = bo.filter((t) => can.get(t).includes("v_toa_l4") && thieu.has("v_toa_l4"));
    if (l4.length) log(`  bỏ qua ${l4.join(", ")} — máy thu chưa áp 167 (v_toa_l4), không lọc được toà L4`);
    for (const t of bo.filter((x) => !l4.includes(x))) log(`  bỏ qua ${t} — máy thu thiếu ${can.get(t).filter((x) => thieu.has(x)).join(", ")}`);
    const boCloud = bo.map((t) => cloudOf.get(t));
    fill = fill.filter((t) => !bo.includes(t));
    cloudNames = cloudNames.filter((t) => !boCloud.includes(t));
    arr = `ARRAY[${cloudNames.map(lit).join(",")}]`;
  };

  // 1. catalog
  let cloudCols, plan, cloudCounts;
  let pks = {};
  let fkCot = [];
  if (kho) {
    try {
      await boThieuQuanHe();
    } catch (e) {
      throw new PhaseError("read", e.message);
    }
  } else try {
    await boThieuQuanHe();
    const [reg] = await exec(`SELECT to_regclass('sync_stage.rows')::text AS r, to_regclass('sync_stage.swaps')::text AS s`);
    if (!reg?.r || !reg?.s) {
      throw new Error("cloud chưa có sync_stage — Mạnh áp migration 038 trước (docs/ops/cloud-sync-atomic.md)");
    }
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
    throw new PhaseError("catalog", e.message);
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
  try {
    await local.query("BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY");
    readAt = (await local.query("SELECT transaction_timestamp()::text AS t")).rows[0].t;
    // Dòng audit giải thích bảng co (cùng snapshot với số dòng đọc ra). DB không có ops_audit
    // (DB mô phỏng) → không miễn trừ nào, chặn tụt như cũ.
    if ((await local.query("SELECT to_regclass('public.ops_audit') IS NOT NULL AS ok")).rows[0].ok) {
      ({ rows: shrinkAudits } = await local.query(
        `SELECT action, at, detail FROM ops_audit
         WHERE action = ANY($1) AND at > transaction_timestamp() - make_interval(hours => $2)`,
        [Object.values(SHRINK_AUDIT), SHRINK_AUDIT_HOURS],
      ));
    }
    // Một hàm nạp chung (che-ten-nguon-khong-lay-tu-dau): mọi token của sổ kèm cờ match_whole; thiếu bảng → [] → dừng dưới.
    // Bộ che (HT26) dùng chính từ điển ấy (cần mã S0x để thay); bộ chặn dùng token của nó.
    if (!entries) entries = await docSourceNameEntries(local);
    if (!tokens) tokens = tokensFromEntries(entries);
    // Không có gì để soát = bộ chặn tầng A đang mở → dừng thay vì cho qua (fail-closed).
    if (!tokens.length) throw new PhaseError("scan", "không đọc được tên/định danh nguồn nào từ source_registry local — không soát được, không gửi");
    // HT10: kiểu lượt (công tắc, sổ băm, từ điển che, giờ đối soát) — chọn trước khi đọc bảng để trần áp cho cả pha đọc.
    tuDien = bamTuDien(entries);
    so = soVao ?? (await docSo(local, { doc: false }));
    ({ kieu, lyDo: lyDoKieu } = kieuEp ? { kieu: kieuEp, lyDo: "ép" } : chonKieu({ so, tuDien, now: now(), env, co }));
    // HT10 vòng 4 (GS phán (2) 02/12, đổi phán vòng 3): bảng FILL không có khoá chính trên cloud (và không có KHOA_VIEW) thì TRÁO
    // TRỌN RIÊNG bảng đó trong cùng lượt (xoá hết, chèn hết), không ghi sổ băm; lượt tăng dần vẫn chạy theo khoá cho bảng khác.
    const khongKhoa = kho ? [] : cloudNames.filter((ct) => !(pks[ct]?.length || KHOA_VIEW[ct]?.length));
    if (khongKhoa.length) log(`  bảng không có khoá chính — tráo trọn riêng, không ghi sổ: ${khongKhoa.join(", ")}`);
    if (kieu === "tang-dan" && !soVao) so = await docSo(local);
    tran = tranGiay ?? (kieu === "tron" ? bien.tranTron : bien.tranDan);
    log(`  kiểu lượt: ${kieu}${lyDoKieu ? ` (${lyDoKieu})` : ""}; trần ${tran} s`);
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
    for (const [t, cot] of Object.entries(CHIEU_COT)) if (fill.includes(t)) localCols.set(t, [...cot]);
    for (const r of lc) {
      (localCols.get(r.t) ?? localCols.set(r.t, []).get(r.t)).push(r.c);
      if (r.u === "geometry" || r.u === "geography") (geo.get(r.t) ?? geo.set(r.t, []).get(r.t)).push(r.c);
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
      // Dòng dạng JSON do Postgres sinh: số thập phân trong jsonb, micro-giây, ngày giữ
      // nguyên (JSON.parse của node-pg làm tròn số jsonb về double).
      const list = selectList(t, send, geo.get(t) ?? [], tokens, { cheJs: true }).sql;
      const { rows } = await local.query(localReadSql(t, list));
      data.set(ct, send.length ? rows.map((r) => r.j) : []);
    }
    // DA33 AC-9: token S16 đọc trong cùng snapshot; soát trên dòng sắp gửi sau bước so sổ (HT10).
    s16Tok = await tokenS16(local);
    await local.query("COMMIT");
  } catch (e) {
    await local.query("ROLLBACK").catch(() => {});
    if (e instanceof PhaseError) throw e;
    // HT10 AC-6: câu đọc bị chính trần của lượt huỷ là quá trần; 57014 khi trần còn hơn 1 s là người huỷ câu, vẫn là lỗi đọc.
    if (e.code === "57014" && conLai() <= 1) throw new PhaseError("tran", `quá trần ${tran} s (lượt ${kieu}) ở pha read: ${daChay().toFixed(1)} s — ${e.message}`);
    throw new PhaseError("read", e.message);
  }
  lap("read");

  // 2a. HT10: khoá + băm từng dòng, so sổ (lượt tăng dần chỉ giữ dòng gửi và khoá vắng), gửi lại dòng con của dòng cha đổi; rồi che
  // người bán và soát S16 trên dòng sắp gửi.
  const day = new Map(data);
  const bangSo = new Map();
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
  if (kieu === "tang-dan") {
    const keo = keoCon({ bangSo, day, so, fkCot, thuTu: plan?.insertOrder ?? [...day.keys()] });
    if (keo) log(`  gửi lại ${keo} dòng con của dòng cha đổi`);
    for (const [ct, b] of bangSo) data.set(ct, b.gui);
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
  for (const t of cloudNames) {
    const v = shrinkVerdict({ table: t, local: counts[t] ?? 0, cloud: cloudCounts[t] ?? 0, audits: shrinkAudits, now: readAt });
    if (!v.ok) throw new PhaseError("shrink", v.reason);
    if (v.reason) warn(v.reason);
  }
  // HT10 AC-7 (M5.MSA S4 vòng 1 #5): lượt tăng dần dừng khi số khoá XOÁ của một bảng vượt 50 % số dòng sổ của bảng đó — tổng dòng hai
  // phía không thấy được (4 tin nghỉ + 4 tin mới: xoá 67 % mà tổng không tụt).
  if (kieu === "tang-dan") {
    for (const [t, b] of bangSo) {
      const nSo = so.bang.get(t)?.size ?? 0;
      if (nSo > 0 && b.xoa.length > SHRINK_MIN * nSo) {
        throw new PhaseError("shrink", `xoá ${t}: ${b.xoa.length} khoá > ${SHRINK_MIN * 100}% của ${nSo} dòng sổ — không tráo (CLOUD_SYNC_KIEU=tron để chạy trọn có soát audit)`);
      }
    }
  }

  // 4. nạp staging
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
      ? { runId, readAt, plan, columns, pks: khoaBang, gui: soGui, xoa: soXoa, pause: swapPause, timeoutS }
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
    // HT10 AC-4: lỗi có mã SQLSTATE = Postgres đã lùi giao dịch, sổ giữ nguyên. Không mã (đứt kết nối, cổng mgmt cắt) = không biết
    // đã COMMIT chưa → đánh dấu sổ hỏng, lượt kế chạy trọn.
    const ro = daLuiChac(e.code);
    if (!ro && so?.trangThai !== "vang") {
      await danhDauHong(local, `tráo ${runId} không rõ đã COMMIT: ${String(e.message).slice(0, 200)}`).catch((x) => warn(`không ghi được cờ sổ hỏng: ${x.message}`));
    }
    // Chỉ là quá trần khi hạn của giao dịch lấy từ phần trần còn lại; hạn tráo riêng của HT47 ngắn hơn thì vẫn là lỗi tráo.
    if (e.code === "57014" && timeoutS < swapTimeoutS) throw new PhaseError("tran", `quá trần ${tran} s trong tráo (lượt ${kieu}): ${e.message}`, { duong, giay, quaTran: true });
    throw new PhaseError("swap", e.message, { duong, giay });
  }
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
      await ghiSo(local, { runId, bang, tuDien, tron: kieu === "tron", tronNgay });
    } catch (e) {
      warn(`ghi sổ băm hỏng: ${e.message}`);
      await danhDauHong(local, `ghi sổ ${runId} hỏng: ${e.message}`).catch(() => {});
    }
  }
  lap("so-ghi");

  // 6. leak gate — trần riêng 45 s (HT10 AC-6)
  let leaks;
  try {
    let hen;
    const cat = new Promise((_, rej) => {
      hen = setTimeout(() => rej(new Error(`leak gate quá ${LEAK_GATE_TRAN_S} s`)), LEAK_GATE_TRAN_S * 1000);
    });
    try {
      leaks = await Promise.race([leakGate(exec), cat]);
    } finally {
      clearTimeout(hen);
    }
  } catch (e) {
    throw new PhaseError("gate", e.message);
  }
  lap("gate");
  if (leaks.length) throw new PhaseError("gate", `LEAK GATE FAIL (sau tráo): ${leaks.join(", ")}`);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { runId, total, counts, timings, warnings, che: daChe, swap, swapVao, kieu, lyDoKieu, soGui, soXoa };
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
  const { rows: thieu } = await local.query(`SELECT t FROM unnest($1::text[]) t WHERE to_regclass('public.' || t) IS NULL`,
    [fill.filter((t) => !BANG_CHIEU[t])]);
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
  const env = await readFile(path.join(homedir(), ".oneinvest/cloud.env"), "utf8");
  const token = process.env.SUPABASE_MGMT_TOKEN ?? env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN trong ~/.oneinvest/cloud.env");
  const exec = mgmtExec(token);
  if (process.argv.includes("--kiem-anon")) {
    process.exitCode = await runKiemAnon({ exec });
    return;
  }
  if (process.argv.includes("--kiem-cot")) {
    process.exitCode = await runKiemCot({ exec });
    return;
  }
  // HT47: khoá đường tráo pooler (role sync_swap). Vắng → bước tráo đi mgmt như cũ, kèm một dòng WARN.
  const khoa = swapKhoa(env, process.env);
  const swapConn = khoa.vang ? khoa : swapPgConn(khoa);
  const local = new pg.Client({ connectionString: LOCAL_URL, types: localTypes });
  await local.connect();
  try {
    // HT10: công tắc kiểu lượt đọc từ môi trường, rồi từ cloud.env (dòng CLOUD_SYNC_KIEU=tang-dan — hồ sơ áp bước 3, lời Hỏi-3).
    const kieuTep = env.match(/^CLOUD_SYNC_KIEU=(\S+)/m)?.[1];
    const envLuot = { ...process.env, CLOUD_SYNC_KIEU: process.env.CLOUD_SYNC_KIEU ?? kieuTep };
    process.exitCode = await runMain({ local, exec, swapConn, swapStateFile: SWAP_STATE_FILE, env: envLuot, co: { tron: process.argv.includes("--tron") } });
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
