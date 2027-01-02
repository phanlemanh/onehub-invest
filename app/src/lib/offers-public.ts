import { pool } from "./db";
import type { QueryResult } from "pg";
import { VN_TZ } from "./format";
import { giaiMaKhuVuc } from "./ma-thi-truong";
import { docSourceNameEntriesVoi, findSourceNames, type SourceNameEntry } from "./mask-source-names";
import {
  OFFER_DEAL_MAX_PCT,
  OFFER_DEAL_SUSPECT_PCT,
  OFFER_MANY_NAMES,
  OFFER_MAX_FRONTAGE_M,
  OFFER_MAX_STORIES,
  OFFER_RANK_MAX_PCT,
  OFFER_RECENT_DAYS,
  OFFER_RENT_MAX_VND,
  OFFER_RENT_MIN_VND,
  OFFER_SALE_MIN_VND,
  OFFER_SIMILAR_MAX,
  OFFER_UNVERIFIED_SOURCE,
  type OfferAreaBand,
  type OfferDeal,
  type OfferFilters,
  type OfferRank,
  type OfferSort,
  type OfferDealProject,
  type OfferWard,
  type PublicOffer,
} from "./offers-filters";
import { tenPhanKhuTrangTin, type NutPhanKhu } from "./phan-khu-tra-ra";
import { tenDuong } from "./ten-duong";
import { tenTin } from "./ten-tin";
import { ASSERTION_FIELD, KIND, LABELS_VI, PROPERTY_TYPE, sourcesAllowed } from "./vocab.generated";

/**
 * Tin rao trên cổng Invest (hồ sơ tin-rao-tren-invest, ROADMAP §3 mục 25). Một chỗ quyết tin nào hiện, trường nào
 * rời máy chủ: danh sách không bao giờ mang SĐT, không mang mã nguồn, liên kết gốc hay định danh tài khoản; số chỉ đi
 * qua `getOfferPhone` từng tin một.
 */

export * from "./offers-filters";

/**
 * Nguồn được hiện tin rao ở cổng, theo sổ quyền (source_rights của pipeline/mappings.yaml, BT11). Nguồn chưa khai thì không có ở
 * đây nên không hiện. Đặt ở tệp chỉ chạy trên máy chủ để sổ quyền không vào gói mã trình duyệt.
 */
export const OFFER_PORTAL_SOURCES = sourcesAllowed("listings", "portal");

/**
 * Điều kiện hiện công khai: đủ năm trường lõi (bậc B1, lib/data-level.ts), còn mới, giá không phi lý, nguồn có quyền ở cổng.
 * GC3 (dien-tich-suy-ra-len-cong): vế diện tích là mã giữ chỗ `__DIEN_TICH__`, `truyVan` thay khi chạy — bảng dải
 * `offer_area_band` có mặt thì tin thiếu m² có dải suy ra cũng hiện (Hỏi-1 02/12); vắng thì đúng chuỗi cũ `o.area_m2 > 0`.
 * Bậc B1 không đổi (Hỏi-2): tin dải là B0.
 * GT22 (tin-s03-ngung-rao): vế cuối là mã giữ chỗ `__NGUNG_RAO__` — tin ngừng rao không hiện; DB chưa có bảng hạng thì vế là `true`.
 */
export const VISIBLE = `o.kind IN ('${KIND.sale}', '${KIND.rent_lt}')
  AND o.property_type IS NOT NULL AND o.property_type <> '${PROPERTY_TYPE.unknown}'
  AND o.price_vnd > 0 AND __DIEN_TICH__ AND o.area_id IS NOT NULL
  AND (o.kind <> '${KIND.sale}' OR o.price_vnd >= ${OFFER_SALE_MIN_VND})
  AND (o.kind <> '${KIND.rent_lt}' OR (o.price_vnd >= ${OFFER_RENT_MIN_VND} AND o.price_vnd < ${OFFER_RENT_MAX_VND}))
  AND o.source = ANY(ARRAY[${OFFER_PORTAL_SOURCES.map((s) => `'${s}'`).join(", ")}]::text[])
  AND o.last_seen >= now() - interval '${OFFER_RECENT_DAYS} days' AND __NGUNG_RAO__`;

const DIEN_TICH_CU = "o.area_m2 > 0";
const DIEN_TICH_DAI = "(o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))";
const DAI_COT = `(SELECT json_build_object('low', b.area_low, 'high', b.area_high, 'muc', b.muc)
                FROM offer_area_band b WHERE b.offer_id = o.offer_id AND coalesce(o.area_m2, 0) = 0) AS area_band`;
// Tin ngừng rao (GT22): bước chấm hạng ghi ly_do «ngung-rao» vào offer_price_rank, bảng đã có trên cloud nên không cần cột trạng thái chào.
// Vế ngày thấy cuối để tin vừa đăng lại hiện ngay, không chờ lượt chấm kế. 21 = ngung_rao_sau_ngay('S03') của migration 192. Viết liền
// số trong chuỗi: bộ rút scripts/thuoc-dang-den-invest-visible.mjs đọc nguyên văn hằng này.
const NGUNG_RAO_AN = "NOT (o.last_seen < now() - interval '21 days' AND EXISTS (SELECT 1 FROM offer_price_rank nr WHERE nr.offer_id = o.offer_id AND nr.ly_do = 'ngung-rao'))";
const NGUNG_RAO_CU = "true";
const DAI_TTL_MS = 5 * 60_000;
type TrangThaiDai = { co: boolean; view: boolean; hang: boolean };
let coDaiNho: { v: TrangThaiDai; at: number } | null = null;

/** offer_area_band có mặt không, là VIEW (máy thu, 158) hay BẢNG (cloud, sync), và có bảng hạng offer_price_rank không — nhớ 5 phút. */
async function trangThaiDai(): Promise<TrangThaiDai> {
  if (coDaiNho && Date.now() - coDaiNho.at < DAI_TTL_MS) return coDaiNho.v;
  const { rows } = await pool.query<{ kind: string | null; hang: boolean }>(
    `SELECT (SELECT relkind::text FROM pg_class WHERE oid = to_regclass('offer_area_band')) AS kind,
            to_regclass('offer_price_rank') IS NOT NULL AS hang`,
  );
  const kind = rows[0]?.kind ?? null;
  coDaiNho = { v: { co: kind !== null, view: kind === "v", hang: rows[0]?.hang === true }, at: Date.now() };
  return coDaiNho.v;
}

/** DB có bảng dải diện tích suy ra (GC3; cloud: sau khi áp DDL) hay không — nhớ 5 phút. */
export async function hasAreaBand(): Promise<boolean> {
  return (await trangThaiDai()).co;
}

/** Quên kết quả dò bảng dải và bảng hạng (test đổi tên bảng giữa hai lần đọc). */
export function quenDai(): void {
  coDaiNho = null;
}

/** Thay mã giữ chỗ của GC3 và GT22 theo bảng dải, bảng hạng có mặt hay không. */
export async function apDai(sql: string): Promise<string> {
  const { co, hang } = await trangThaiDai();
  return sql
    .replaceAll("__DIEN_TICH__", co ? DIEN_TICH_DAI : DIEN_TICH_CU)
    .replaceAll("__DAI_COT__", co ? DAI_COT : "NULL::json AS area_band")
    .replaceAll("__NGUNG_RAO__", hang ? NGUNG_RAO_AN : NGUNG_RAO_CU);
}

/** Vế SQL ẩn tin ngừng rao cho câu đọc `sale_offers o` nằm ngoài VISIBLE (GET /api/v1/offers). */
export const veAnNgungRao = (): Promise<string> => apDai("__NGUNG_RAO__");

// pool.query lúc nạp tệp: thước cùng ảnh chụp (HT52, tests/helpers/doi-chieu-dem.ts) trỏ pool.query sang client giao dịch của nó.
const POOL_QUERY_LUC_NAP = pool.query;

// Máy thu (offer_area_band là VIEW): vế dải làm ước lượng chi phí trang danh sách vượt ngưỡng JIT của Postgres, JIT tốn ~550 ms
// mỗi câu — E4B-AC-3 đỏ. Câu có vế dải chạy trong giao dịch READ ONLY có SET LOCAL jit = off (MSA đo M5 05/12, probe
// tests/probes/do-ac3-dai.ts @9197bee7: trang đầu vn-hcmc sale 690 → 155 ms, cùng offerId/total/withPhone). Cloud (BẢNG có khoá)
// và mọi câu khác giữ pool.query. pool.query đang trỏ sang client khác thì chạy trên đó, không lấy client riêng (giữ ảnh chụp).
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- dòng pg không kiểu như mọi truy vấn trong tệp này
const truyVan = async (sql: string, params?: unknown[]): Promise<QueryResult<any>> => {
  const cau = await apDai(sql);
  if (!sql.includes("__DIEN_TICH__") || pool.query !== POOL_QUERY_LUC_NAP || !(await trangThaiDai()).view) {
    return pool.query(cau, params);
  }
  const cl = await pool.connect();
  let hong: Error | undefined;
  try {
    await cl.query("BEGIN READ ONLY");
    await cl.query("SET LOCAL jit = off");
    const kq = await cl.query(cau, params);
    await cl.query("COMMIT");
    return kq;
  } catch (e) {
    hong = e as Error;
    await cl.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    cl.release(hong);
  }
};

/** Dạng id tin rao: chặn ký tự Postgres không nhận (NUL) trước khi tới truy vấn. */
const OFFER_ID = /^offer_[A-Za-z0-9_-]+$/;
const OFFER_COMPS_BAND = 0.25;
const OFFER_COMPS_MAX = 6;

/**
 * Có số mà chưa xác minh (070). Đọc qua to_jsonb để cloud chưa có cột vẫn không lỗi: thiếu cột hay cột NULL đều coi là chưa
 * xác minh, vì thiếu bằng chứng thì kèm nhãn. Không số thì không có gì để gắn nhãn.
 */
const PHONE_INFERRED = `(o.seller_phone IS NOT NULL AND coalesce(to_jsonb(o) ->> 'seller_phone_inferred', 'true') <> 'false')`;

export const ORDER: Record<OfferSort, string> = {
  "best-deal": "o.duoi_trung_vi_pct DESC, o.offer_id",
  newest: "o.last_seen DESC, o.offer_id",
  "price-asc": "o.price_vnd ASC, o.offer_id",
  "price-desc": "o.price_vnd DESC, o.offer_id",
  // GC3-AC-5: tin không m² (tin dải) đứng sau mọi tin có m² dù còn giá/m² cũ; thứ tự giữa các tin có m² không đổi.
  "perm2-asc": "(coalesce(o.area_m2, 0) > 0) DESC, o.price_perm2 ASC NULLS LAST, o.offer_id",
};

/**
 * Căn giá tốt trên Invest (hồ sơ can-gia-tot-tren-invest). Bảng hạng do pipeline tính sẵn (CG10, luật 10); ở đây chỉ chọn và
 * gom để hiển thị. Nhãn «Giá tốt» chỉ từ cấp dự án; rẻ hơn trung vị quá 50% thì không mang nhãn (cùng ngưỡng loại của Ops).
 */
const DEAL_JOIN = `offer_price_rank h ON h.offer_id = o.offer_id AND h.cap = 'du_an' AND h.nhan = 'gia-tot'
  AND h.duoi_trung_vi_pct <= ${OFFER_DEAL_MAX_PCT}`;
const DEAL_NAME_JOIN = "LEFT JOIN asset_nodes pn ON pn.id::text = h.nut";
const DEAL_COLUMNS = `h.n AS deal_n, h.duoi_trung_vi_pct AS deal_pct, h.can_xac_minh AS deal_suspect, h.trung_vi AS deal_median,
              h.thuoc AS deal_metric, NULLIF(btrim(pn.name), '') AS deal_project`;
/**
 * Tên dự án cho mọi tin có dòng hạng cấp dự án, mọi nhãn (AC-11). Một tin có đúng một dòng cấp dự án (khoá offer_id, cap). Nguồn
 * tên đổi sang offer_project khi bảng đó lên cloud (hàng VT1).
 */
const PROJECT_JOIN = `LEFT JOIN offer_price_rank hp ON hp.offer_id = o.offer_id AND hp.cap = 'du_an'
  LEFT JOIN asset_nodes hpn ON hpn.id::text = hp.nut`;
const PROJECT_COLUMN = "NULLIF(btrim(hpn.name), '') AS project_name";
/**
 * Trang dự án (DA13, AC-11): dự án của tin có dòng hồ sơ công khai thì tên dự án thành liên kết. Chỉ nối khi DB có bảng hồ sơ
 * (`hasProjectPages`) — cloud trước khi áp DDL thì cột về NULL, thẻ giữ chữ thường.
 */
const PAGE_JOIN = "LEFT JOIN project_public_profiles pp ON pp.project_node_id::text = hp.nut";
const pageColumns = (co: boolean) =>
  co ? "pp.slug AS project_slug, pp.market_area_id AS project_market_id" : "NULL::text AS project_slug, NULL::text AS project_market_id";
/** Phần chỉ trang Invest có: nhãn giá tốt, tên dự án và liên kết trang dự án. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- dòng pg chưa định kiểu, như mọi truy vấn trong tệp này
const rankFields = (r: any) => {
  const projectName = (r.project_name as string | null) ?? null;
  const projectSlug = projectName && r.project_slug && r.project_market_id ? (r.project_slug as string) : null;
  // Khoá liên kết chỉ có khi dự án có trang: dòng không có trang giữ đúng bộ khoá cũ (VT0-AC-6).
  return {
    deal: dealOf(r),
    projectName,
    ...(projectSlug ? { projectSlug, projectHref: `${marketPathOf(r.project_market_id)}/projects/${projectSlug}` } : {}),
  };
};

/**
 * Nhóm gom «+N tin tương tự»: cùng người bán (băm số, không có thì mã tài khoản), cùng dự án, cùng loại tin, cùng số phòng ngủ,
 * cùng m² làm tròn. Tin không có khoá người bán thì đứng riêng (khoá là chính mã tin).
 */
export const DEAL_GROUP = `coalesce(o.seller_phone_hash, NULLIF(o.seller_ref, ''), o.offer_id) || '|' || h.nut || '|' || o.kind || '|'
  || coalesce(o.bedrooms::text, '') || '|' || coalesce(round(o.area_m2)::text, 'dai:' || o.offer_id)`;   // GC3: tin thiếu m² đứng riêng

/** DB có bảng hạng hay không: lược đồ chưa có bảng (máy chưa áp 104) thì trang chạy như trước, không có công tắc. */
export async function hasDealRanks(): Promise<boolean> {
  const { rows } = await pool.query<{ co: boolean }>(`SELECT to_regclass('offer_price_rank') IS NOT NULL AS co`);
  return rows[0]?.co === true;
}

/**
 * Điều kiện lọc chung. `deal`: câu có bảng hạng `h` trong FROM (chế độ «Chỉ căn giá tốt») — chỉ khi đó lọc dự án mới áp; điều
 * kiện nằm trong `where` nên chạy trước bước gom «+N tin tương tự» (CG14 AC-2). Chế độ thường bỏ qua `projects` (AC-4).
 * `projectNodeId` (trang dự án, DA13): chỉ tin gắn dự án theo `offer_registry_link.project_node_id` — mọi mức gắn (dự án, phân khu,
 * toà, căn) đều mang nút dự án; IN nên tin hai dòng gắn vẫn đếm một lần.
 */
export function whereOf(marketId: string | null, f: OfferFilters, deal = false, projectNodeId: string | null = null) {
  const params: unknown[] = [f.kind];
  const conds = [VISIBLE, "o.kind = $1"];
  const add = (sql: (n: number) => string, v: unknown) => {
    params.push(v);
    conds.push(sql(params.length));
  };
  if (projectNodeId) {
    add((n) => `o.offer_id IN (SELECT l.offer_id FROM offer_registry_link l WHERE l.project_node_id = $${n}::bigint)`, projectNodeId);
  }
  if (marketId) add((n) => `(a.id = $${n} OR a.parent_id = $${n})`, marketId);
  if (f.wards.length) add((n) => `o.area_id = ANY($${n}::text[])`, f.wards);
  if (f.types.length) add((n) => `o.property_type = ANY($${n}::text[])`, f.types);
  if (f.priceMin !== null) add((n) => `o.price_vnd >= $${n}`, f.priceMin);
  if (f.priceMax !== null) add((n) => `o.price_vnd <= $${n}`, f.priceMax);
  if (f.areaMin !== null) add((n) => `o.area_m2 >= $${n}`, f.areaMin);
  if (f.areaMax !== null) add((n) => `o.area_m2 <= $${n}`, f.areaMax);
  if (f.bedroomsMin !== null) add((n) => `o.bedrooms >= $${n}`, f.bedroomsMin);
  if (f.hasPhone) conds.push("o.seller_phone IS NOT NULL");
  if (deal && f.projects.length) add((n) => `h.nut = ANY($${n}::text[])`, f.projects);
  return { where: conds.join(" AND "), params };
}

/**
 * Định danh nguồn dùng để che ở bản chạy tại máy thu. Trên cloud không có `source_registry` (null): sync đã che giá trị
 * trước khi gửi. Có bảng mà rỗng thì không biết tên nào cần che, `mangDinhDanh` coi mọi giá trị là trúng.
 */
async function sourceEntries(): Promise<SourceNameEntry[] | null> {
  const { rows } = await pool.query<{ r: string | null }>(`SELECT to_regclass('source_registry')::text AS r`);
  if (rows[0]?.r == null) return null;
  // che-ten-nguon-khong-lay-tu-dau: một hàm nạp chung (tên thật + định danh, kèm cờ match_whole)
  return docSourceNameEntriesVoi(pool);
}
const mangDinhDanh = (v: string, entries: SourceNameEntry[] | null) =>
  entries !== null && (entries.length === 0 || findSourceNames(v, entries).length > 0);

/**
 * Tên thị trường của khu tin (VT0): đi lên cây khu tới tổ tiên `region_type = market` — không chỉ cha trực tiếp; NULL khi khu là
 * chính thị trường hay không có thị trường tổ tiên. Chỉ trang Invest đọc.
 */
const MARKET_COLUMN = `CASE WHEN a.region_type = 'market' THEN NULL ELSE (
         WITH RECURSIVE len (id, parent_id, region_type, name, sau) AS (
           SELECT x.id, x.parent_id, x.region_type, x.name, 1 FROM areas x WHERE x.id = a.parent_id
           UNION ALL
           SELECT x.id, x.parent_id, x.region_type, x.name, len.sau + 1 FROM areas x JOIN len ON x.id = len.parent_id
           WHERE len.region_type <> 'market' AND len.sau < 8)
         SELECT name FROM len WHERE region_type = 'market' ORDER BY sau LIMIT 1) END AS ward_market_name`;

const frontage = (raw: string | null) => {
  const m = raw === null ? null : Number(raw);
  return m !== null && m > 0 && m <= OFFER_MAX_FRONTAGE_M ? m : null;
};

/**
 * Tài khoản nhiều tên: đếm tên trên MỌI tin sống của tài khoản. `them` chỉ thu hẹp tập tài khoản cần xét (vd người bán của một
 * trang) — kết quả của từng tài khoản trong tập không đổi, nên danh sách và trang tin dùng chung một luật.
 */
const nhieuTen = (them = "") => `nhieu_ten AS (
         SELECT seller_ref FROM sale_offers
         WHERE seller_ref IS NOT NULL AND seller_ref <> '' AND lower(btrim(seller_name)) NOT IN ('unknown', '')${them}
         GROUP BY seller_ref HAVING count(DISTINCT seller_name) >= ${OFFER_MANY_NAMES}
       )`;

const OFFER_COLUMNS = `o.offer_id, o.kind, o.property_type, o.price_vnd, o.area_m2, o.price_perm2, o.bedrooms,
              o.bathrooms, o.stories, o.frontage_length,
              o.area_id, a.name AS area_name, o.street_raw, o.seller_name,
              n.seller_ref IS NOT NULL AS many_names, o.seller_phone IS NOT NULL AS has_phone,
              ${PHONE_INFERRED} AS phone_inferred,
              o.source = '${OFFER_UNVERIFIED_SOURCE}' AS unverified,
              o.last_seen::text AS updated_at,
              GREATEST(0, (now() AT TIME ZONE '${VN_TZ}')::date - (o.first_seen AT TIME ZONE '${VN_TZ}')::date)::int AS first_seen_days,
              __DAI_COT__`;

/** Chữ tự do mang định danh nguồn thì coi như không có. */
const cheDinhDanh = (v: string | null, entries: SourceNameEntry[] | null) =>
  v !== null && mangDinhDanh(v, entries) ? null : v;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- dòng pg chưa định kiểu, như mọi truy vấn trong tệp này
function toPublicOffer(r: any, entries: SourceNameEntry[] | null): PublicOffer {
  const ten = tenTin(r.seller_name);
  return {
    offerId: r.offer_id,
    kind: r.kind,
    propertyType: r.property_type,
    priceVnd: Number(r.price_vnd),
    areaM2: r.area_m2 === null || Number(r.area_m2) === 0 ? null : Number(r.area_m2),
    areaBand: bandOf(r.area_band),
    pricePerm2: r.price_perm2 === null ? null : Number(r.price_perm2),
    bedrooms: r.bedrooms,
    bathrooms: r.bathrooms,
    stories: r.stories !== null && r.stories <= OFFER_MAX_STORIES ? r.stories : null,
    frontageLength: frontage(r.frontage_length),
    ward: { id: r.area_id, name: r.area_name },
    street: cheDinhDanh(tenDuong(r.street_raw), entries),
    sellerName: r.many_names || (ten !== null && mangDinhDanh(ten, entries)) ? null : ten,
    sellerManyNames: r.many_names,
    hasPhone: r.has_phone,
    phoneInferred: r.phone_inferred,
    unverified: r.unverified,
    updatedAt: r.updated_at,
    firstSeenDays: r.first_seen_days,
  };
}

/** Ô json `area_band` (GC3) → dải diện tích suy ra; null khi tin có m² hay không có dải. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- ô json của pg
function bandOf(v: any): OfferAreaBand | null {
  if (!v || v.low == null || v.high == null) return null;
  const muc = v.muc === "truc" || v.muc === "toa" || v.muc === "phan_khu" ? v.muc : null;
  return muc ? { low: Number(v.low), high: Number(v.high), muc } : null;
}

/** Dòng pg → lý do «Giá tốt»; null khi tin không mang nhãn. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- dòng pg chưa định kiểu, như mọi truy vấn trong tệp này
function dealOf(r: any): OfferDeal | null {
  if (r.deal_pct === null || r.deal_pct === undefined || r.deal_project == null) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- phần tử json_agg
  const similar = ((r.similar ?? []) as any[]).map((x) => ({
    offerId: x.offer_id,
    priceVnd: Number(x.price_vnd),
    areaM2: x.area_m2 === null ? null : Number(x.area_m2),
    firstSeenDays: Number(x.first_seen_days),
  }));
  return {
    n: Number(r.deal_n),
    projectName: r.deal_project,
    belowMedianPct: Number(r.deal_pct),
    suspect: r.deal_suspect === true || Number(r.deal_pct) > OFFER_DEAL_SUSPECT_PCT,
    median: Number(r.deal_median),
    metric: r.deal_metric === "gia-thang-pn" ? "gia-thang-pn" : "gia-m2",
    similar,
    similarCount: r.similar_count === undefined || r.similar_count === null ? 0 : Number(r.similar_count),
  };
}

const FIRST_SEEN_DAYS = (t: string) =>
  `GREATEST(0, (now() AT TIME ZONE '${VN_TZ}')::date - (${t}.first_seen AT TIME ZONE '${VN_TZ}')::date)::int`;

/**
 * Chế độ «Chỉ căn giá tốt»: tập là tin hiện công khai mang nhãn «Giá tốt» cấp dự án, gom theo `DEAL_GROUP` (đại diện: tin không cần xác minh
 * trước, rồi rẻ hơn trung vị nhiều nhất, rồi mới thấy gần nhất, rồi mã tin — nhóm lẫn hai mức đứng theo tin hợp lệ của nó). «Cần xác minh» luôn đứng sau mọi tin khác, với mọi kiểu sắp.
 */
function dealSetSql(where: string, hideSuspect: boolean) {
  return `nhom AS MATERIALIZED (
         SELECT o.offer_id, o.seller_ref, o.seller_phone, o.last_seen, o.price_vnd, o.price_perm2, o.area_m2, o.first_seen,
                h.duoi_trung_vi_pct, h.can_xac_minh, ${DEAL_GROUP} AS gk,
                row_number() OVER (PARTITION BY ${DEAL_GROUP}
                                   ORDER BY h.can_xac_minh, h.duoi_trung_vi_pct DESC, o.last_seen DESC, o.offer_id) AS rn,
                count(*) OVER (PARTITION BY ${DEAL_GROUP}) AS n_nhom
         FROM sale_offers o JOIN areas a ON a.id = o.area_id JOIN ${DEAL_JOIN}
         WHERE ${where}${hideSuspect ? " AND NOT h.can_xac_minh" : ""}
       )`;
}

/** Số dòng của chế độ «Chỉ căn giá tốt» (sau gom) với cùng bộ lọc — số trên công tắc. */
export async function countDealOffers(marketId: string | null, f: OfferFilters): Promise<number> {
  // Chế độ thường: số trên công tắc không theo `project` (AC-4) — bật công tắc thì lọc dự án áp lại, số khi đó bằng tổng (AC-2).
  if (!f.deal) f = { ...f, projects: [] };
  const { where, params } = whereOf(marketId, f, true);
  const { rows } = await truyVan(
    `WITH ${dealSetSql(where, f.hideSuspect)} SELECT count(*)::int AS n FROM nhom WHERE rn = 1`,
    params,
  );
  return rows[0]?.n ?? 0;
}

/** Số tin hiện công khai với cùng bộ lọc; `projectNodeId` thu về tin gắn một dự án (DA13, số trên tab Bán | Cho thuê). */
export async function countPublicOffers(marketId: string | null, f: OfferFilters, projectNodeId: string | null = null): Promise<number> {
  const { where, params } = whereOf(marketId, f, false, projectNodeId);
  // where mang VISIBLE, tức mang mã giữ chỗ diện tích của GC3: phải qua truyVan như mọi câu tin công khai, không pool.query.
  const { rows } = await truyVan(`SELECT count(*)::int AS n FROM sale_offers o JOIN areas a ON a.id = o.area_id WHERE ${where}`, params);
  return rows[0]?.n ?? 0;
}

/** Số tin hiện công khai mang tên dự án với cùng bộ lọc (AC-11) — cùng phép nối tên của trang; phép đo số trên màn dùng. */
export async function countProjectNamedOffers(marketId: string | null, f: OfferFilters): Promise<number> {
  const { where, params } = whereOf(marketId, f);
  const { rows } = await truyVan(
    `SELECT count(*)::int AS n FROM sale_offers o JOIN areas a ON a.id = o.area_id ${PROJECT_JOIN}
     WHERE ${where} AND NULLIF(btrim(hpn.name), '') IS NOT NULL`,
    params,
  );
  return rows[0]?.n ?? 0;
}

/**
 * Một trang tin rao của thị trường (hoặc toàn bộ khi `marketId` null). `total`, `withPhone` tính trên cả tập lọc.
 * Hồ sơ e4b-danh-sach-tin-nhanh: rút khoá của trang trước, total theo hàm cửa sổ trên cùng lượt quét, đếm tên chỉ cho người
 * bán của trang — không quét toàn bảng cho nhiều tên ở mỗi lời gọi, không quét thêm một lượt cho câu đếm.
 * Có bảng hạng (`ranks`): chế độ thường gắn nhãn «Giá tốt» cho đúng các dòng của trang (không đổi thứ tự, tổng); chế độ
 * `deal` chọn, gom và sắp trên tập giá tốt.
 */
export async function getPublicOffers(
  marketId: string | null,
  f: OfferFilters,
  ranks = false,
  projectNodeId: string | null = null,
): Promise<{ rows: PublicOffer[]; total: number; withPhone: number }> {
  const deal = ranks && f.deal;
  const { where, params } = whereOf(marketId, f, deal, projectNodeId);
  const from = `FROM sale_offers o JOIN areas a ON a.id = o.area_id`;
  const khoa = deal
    ? `${dealSetSql(where, f.hideSuspect)}, khoa AS MATERIALIZED (
         SELECT o.offer_id, o.seller_ref, o.gk, o.n_nhom, count(*) OVER () AS total, count(o.seller_phone) OVER () AS with_phone
         FROM nhom o WHERE o.rn = 1
         ORDER BY o.can_xac_minh, ${ORDER[f.sort]}
         LIMIT ${f.limit} OFFSET ${f.offset}
       )`
    : `khoa AS MATERIALIZED (
         SELECT o.offer_id, o.seller_ref, count(*) OVER () AS total, count(o.seller_phone) OVER () AS with_phone
         ${from} WHERE ${where}
         ORDER BY ${ORDER[f.sort === "best-deal" ? "newest" : f.sort]}
         LIMIT ${f.limit} OFFSET ${f.offset}
       )`;
  const similar = deal
    ? `, k.n_nhom - 1 AS similar_count,
              (SELECT json_agg(json_build_object('offer_id', s.offer_id, 'price_vnd', s.price_vnd, 'area_m2', s.area_m2,
                                                 'first_seen_days', ${FIRST_SEEN_DAYS("s")}) ORDER BY s.rn)
               FROM nhom s WHERE s.gk = k.gk AND s.rn > 1 AND s.rn <= ${OFFER_SIMILAR_MAX + 1}) AS similar`
    : "";
  const coTrang = ranks && (await hasProjectPages());
  const order = deal ? `h.can_xac_minh, ${ORDER[f.sort].replace(/\bo\.duoi_trung_vi_pct/, "h.duoi_trung_vi_pct")}` : ORDER[f.sort === "best-deal" ? "newest" : f.sort];
  const [entries, { rows }] = await Promise.all([
    sourceEntries(),
    truyVan(
      `WITH ${khoa}, ${nhieuTen(" AND seller_ref IN (SELECT seller_ref FROM khoa)")}
       SELECT ${OFFER_COLUMNS}, k.total, k.with_phone${ranks ? `, ${DEAL_COLUMNS}, ${PROJECT_COLUMN}, ${pageColumns(coTrang)}, ${MARKET_COLUMN}` : ""}${similar}
       FROM khoa k JOIN sale_offers o ON o.offer_id = k.offer_id JOIN areas a ON a.id = o.area_id
         LEFT JOIN nhieu_ten n ON n.seller_ref = o.seller_ref
         ${ranks ? `LEFT JOIN ${DEAL_JOIN} ${DEAL_NAME_JOIN} ${PROJECT_JOIN} ${coTrang ? PAGE_JOIN : ""}` : ""}
       ORDER BY ${order}`,
      params,
    ),
  ]);
  let total = rows.length ? Number(rows[0].total) : 0;
  let withPhone = rows.length ? Number(rows[0].with_phone) : 0;
  // Trang không dòng: offset 0 nghĩa là tập lọc rỗng; offset lớn hơn 0 thì hàm cửa sổ không còn dòng nào mang tổng — đếm riêng.
  if (!rows.length && f.offset > 0) {
    const { rows: counts } = deal
      ? await truyVan(
          `WITH ${dealSetSql(where, f.hideSuspect)}
           SELECT count(*)::int AS total, count(seller_phone)::int AS with_phone FROM nhom WHERE rn = 1`,
          params,
        )
      : await truyVan(`SELECT count(*)::int AS total, count(o.seller_phone)::int AS with_phone ${from} WHERE ${where}`, params);
    total = counts[0].total;
    withPhone = counts[0].with_phone;
  }
  return {
    total,
    withPhone,
    rows: rows.map((r) => (ranks ? { ...toPublicOffer(r, entries), ...rankFields(r), marketName: r.ward_market_name ?? null } : toPublicOffer(r, entries))),
  };
}

/**
 * Lựa chọn của bộ lọc «Dự án» (CG14 AC-1): mỗi nút dự án có ít nhất một tin giá tốt hiện được của thị trường × loại tin, kèm số
 * tin trước gom; nút không tên không vào danh sách; sắp theo tên. Không tính bộ lọc khác, như lựa chọn Phường.
 */
export async function getOfferDealProjects(marketId: string, kind: OfferFilters["kind"]): Promise<OfferDealProject[]> {
  // VISIBLE mang mã giữ chỗ diện tích của GC3: phải qua truyVan, pool.query để nguyên chuỗi `__DIEN_TICH__` cho Postgres.
  const { rows }: { rows: OfferDealProject[] } = await truyVan(
    `SELECT h.nut AS id, NULLIF(btrim(pn.name), '') AS name, count(*)::int AS n
     FROM sale_offers o JOIN areas a ON a.id = o.area_id JOIN ${DEAL_JOIN} ${DEAL_NAME_JOIN}
     WHERE ${VISIBLE} AND o.kind = $1 AND (a.id = $2 OR a.parent_id = $2) AND NULLIF(btrim(pn.name), '') IS NOT NULL
     GROUP BY h.nut, NULLIF(btrim(pn.name), '') ORDER BY 2, 1`,
    [kind, marketId],
  );
  return rows;
}

/**
 * Tên nút cho mã dự án trên URL không có trong danh sách lựa chọn (trạng thái trống AC-5). Nút không có, không tên hay không phải
 * nút dự án (toà, phân khu…) thì không trả — giao diện ghi «dự án đã chọn», URL không dò được tên nút khác loại. Mã quá dài so với kiểu `bigint` không thể là nút nào, bỏ trước khi hỏi DB.
 */
export async function getProjectNames(ids: string[]): Promise<Record<string, string>> {
  const hop = ids.filter((id) => /^[1-9]\d{0,17}$/.test(id));
  if (!hop.length) return {};
  const { rows } = await pool.query<{ id: string; name: string }>(
    `SELECT id::text AS id, btrim(name) AS name FROM asset_nodes
     WHERE id = ANY($1::bigint[]) AND node_type = 'project' AND NULLIF(btrim(name), '') IS NOT NULL`,
    [hop],
  );
  return Object.fromEntries(rows.map((r) => [r.id, r.name]));
}

/** Phường của thị trường có tin rao hiện được — lựa chọn của bộ lọc Phường. */
export async function getOfferWards(marketId: string, kind: OfferFilters["kind"]): Promise<OfferWard[]> {
  const { rows } = await truyVan(
    `SELECT a.id, a.name, count(*)::int AS n
     FROM sale_offers o JOIN areas a ON a.id = o.area_id
     WHERE ${VISIBLE} AND o.kind = $1 AND a.parent_id = $2 AND a.region_type = 'submarket'
     GROUP BY a.id, a.name ORDER BY a.name`,
    [kind, marketId],
  );
  return rows;
}

/** Thị trường có tin hiện được hay không, chưa tính bộ lọc; đếm cả tin cấp thị trường, không chỉ tin có phường. */
export async function hasPublicOffers(marketId: string, kind: OfferFilters["kind"]): Promise<boolean> {
  const { rows } = await truyVan(
    `SELECT EXISTS (
       SELECT 1 FROM sale_offers o JOIN areas a ON a.id = o.area_id
       WHERE ${VISIBLE} AND o.kind = $1 AND (a.id = $2 OR a.parent_id = $2)
     ) AS co`,
    [kind, marketId],
  );
  return rows[0].co;
}

/** Số của đúng một tin đang hiện công khai; null khi tin không hiện hoặc chưa có số. */
export async function getOfferPhone(offerId: string): Promise<{ phone: string; inferred: boolean } | null> {
  const { rows } = await truyVan(
    `SELECT o.seller_phone, ${PHONE_INFERRED} AS phone_inferred FROM sale_offers o WHERE o.offer_id = $1 AND ${VISIBLE}`,
    [offerId],
  );
  const phone: string | null = rows[0]?.seller_phone ?? null;
  if (phone === null || mangDinhDanh(phone, await sourceEntries())) return null;
  return { phone, inferred: rows[0].phone_inferred };
}

/** Một tin trên trang tin: phần của thẻ, cộng block, tầng và thị trường để dựng lối về. */
export type PublicOfferDetail = PublicOffer & {
  block: string | null;
  floor: string | null;
  /** TS1: hướng, nội thất, pháp lý theo tin đăng, đã đổi mã ra chữ hiện; null khi tin thiếu trường, mã lạ hay cloud chưa có cột. */
  direction?: string | null;
  furnished?: string | null;
  documents?: string | null;
  /** PL37: toà, phân khu đọc từ chữ bài (có câu trích thật), chưa đối chiếu Danh bạ; null khi tin đã gắn nút hay cloud chưa có cột. */
  blockPost?: string | null;
  subzonePost?: string | null;
  /** PL37 (Hỏi-2): tin đã gắn nút Danh bạ — tên toà, phân khu của Danh bạ; `linked` đúng khi tin có nơi gắn (kể cả chưa có tên). */
  registry?: { linked: boolean; block: string | null; subzone: string | null };
  market: { id: string; name: string; path: string } | null;
  /** Tin chỉ biết tới cấp thị trường: không liên kết phường, không có tin cùng tiêu chí. */
  atMarketLevel: boolean;
  /** Câu hạng giá (HG1); null khi tin không có câu. Chỉ khi DB có bảng hạng. */
  rank?: OfferRank | null;
};

/**
 * Dòng hạng của tin cho câu so sánh (HG1): lấy một dòng (bảng hạng giữ một dòng mỗi tin; ưu tiên cấp dự án nếu có hai), tên dự án
 * từ nút. Chỉ Trang tin đọc.
 */
const RANK_JOIN = `LEFT JOIN LATERAL (
         SELECT x.cap, x.n, x.duoi_trung_vi_pct, x.nut FROM offer_price_rank x WHERE x.offer_id = o.offer_id
         ORDER BY x.cap = 'du_an' DESC LIMIT 1) hr ON true
       LEFT JOIN asset_nodes hrn ON hr.cap = 'du_an' AND hrn.id::text = hr.nut`;
const RANK_COLUMNS = `hr.cap AS rank_cap, hr.n AS rank_n, hr.duoi_trung_vi_pct AS rank_pct, NULLIF(btrim(hrn.name), '') AS rank_du_an`;

/** Dòng pg → câu hạng giá; null khi không có số, lệch quá trần (sau làm tròn), hay dòng dự án mà nút không tên. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- dòng pg chưa định kiểu, như mọi truy vấn trong tệp này
function rankOf(r: any): OfferRank | null {
  if (r.rank_pct === null || r.rank_pct === undefined || r.rank_n === null) return null;
  const pct = Math.round(Number(r.rank_pct) * 10) / 10;
  if (Math.abs(pct) > OFFER_RANK_MAX_PCT) return null;
  if (r.rank_cap === "du_an") return r.rank_du_an ? { cap: "du_an", n: Number(r.rank_n), groupName: r.rank_du_an, pct } : null;
  if (r.rank_cap === "phuong") return { cap: "phuong", n: Number(r.rank_n), groupName: r.area_name, pct };
  return null;
}

/** DA13: DB có bảng hồ sơ trang dự án chưa (máy thu: view 164; cloud: bảng sau DDL). Dò mỗi lượt như hasDealRanks. */
async function hasProjectPages(): Promise<boolean> {
  const { rows } = await pool.query<{ co: boolean }>(`SELECT to_regclass('project_public_profiles') IS NOT NULL AS co`);
  return rows[0]?.co === true;
}

/** PL37: cloud có hai cột toà, phân khu theo tin đăng chưa (DDL theo ap.md sau lời Mạnh). Dò mỗi lượt như hasDealRanks. */
async function hasPostNames(): Promise<boolean> {
  const { rows } = await pool.query<{ n: number }>(
    // Dò đúng bảng mà truy vấn sẽ đọc (to_regclass theo search_path), không dò mọi lược đồ cùng tên.
    `SELECT count(*)::int AS n FROM pg_attribute
      WHERE attrelid = to_regclass('sale_offers') AND NOT attisdropped AND attname IN ('building_name_post', 'subdivision_name_post')`,
  );
  return rows[0]?.n === 2;
}

/** TS1: bảng mã → chữ hiện của ba trường theo tin đăng; một nguồn là nhãn của vocab (mappings.yaml), không chép tay. */
export const OFFER_ATTR_TEXT = {
  direction: LABELS_VI.direction_faces,
  furnished: LABELS_VI.furnished_level,
  documents: LABELS_VI.documents_available,
} as const satisfies Record<string, Record<string, string>>;

/** Mã → chữ hiện; mã vắng hay ngoài bảng thì null — không bao giờ in mã thô. */
const chuCua = (bang: Record<string, string>, ma: unknown): string | null =>
  typeof ma === "string" && Object.hasOwn(bang, ma) ? bang[ma] : null;

/** TS1: ba dòng Thông số của một dòng `sale_offers` (cột `direction_faces`, `furnished`, `documents_available`). */
export function offerAttrs(
  r: { direction_faces?: unknown; furnished?: unknown; documents_available?: unknown },
  entries: SourceNameEntry[] | null,
  bang: { [K in keyof typeof OFFER_ATTR_TEXT]: Record<string, string> } = OFFER_ATTR_TEXT,
): { direction: string | null; furnished: string | null; documents: string | null } {
  return {
    direction: cheDinhDanh(chuCua(bang.direction, r.direction_faces), entries),
    furnished: cheDinhDanh(chuCua(bang.furnished, r.furnished), entries),
    documents: cheDinhDanh(chuCua(bang.documents, r.documents_available), entries),
  };
}

/** TS1: cloud có ba cột theo tin đăng chưa (DDL theo tờ áp sau lời Mạnh). Dò như hasPostNames; thiếu thì Trang tin bỏ ba dòng. */
async function hasOfferAttrs(): Promise<boolean> {
  // Cột cùng tên trường phát biểu (resolve_offer_fields, migration 169) — tên lấy từ hằng sinh, không viết tay.
  const cot = [ASSERTION_FIELD.direction_faces, ASSERTION_FIELD.furnished, ASSERTION_FIELD.documents_available];
  const { rows } = await pool.query<{ n: number }>(
    `SELECT count(*)::int AS n FROM pg_attribute
      WHERE attrelid = to_regclass('sale_offers') AND NOT attisdropped AND attname = ANY($1::text[])`,
    [cot],
  );
  return rows[0]?.n === cot.length;
}

/** PL37: cloud có bảng gắn của VT1 (offer_registry_link, registry_buildings) chưa. */
async function hasRegistryLink(): Promise<boolean> {
  const { rows } = await pool.query<{ co: boolean }>(
    `SELECT to_regclass('offer_registry_link') IS NOT NULL AND to_regclass('registry_buildings') IS NOT NULL AS co`,
  );
  return rows[0]?.co === true;
}

const MUC_GAN_NUT = ["toa", "truc", "can", "phan_khu"];

/**
 * DA83: tên phân khu của nút Danh bạ gắn trên tin. Đọc mọi nút dưới dự án gần nhất của nút (cụm phải leo lên phân khu chứa nó, bí danh
 * của cụm phải so với cụm cùng dự án), rồi để luật thuần quyết. Không có dự án thì lấy từ nút trên cùng.
 */
async function registrySubzoneName(nodeId: string): Promise<string | null> {
  const { rows } = await pool.query<NutPhanKhu>(
    `WITH RECURSIVE len (id, parent_id, node_type, buoc) AS (
       SELECT id, parent_id, node_type, 0 FROM asset_nodes WHERE id = $1
       UNION ALL SELECT p.id, p.parent_id, p.node_type, l.buoc + 1 FROM len l JOIN asset_nodes p ON p.id = l.parent_id
        WHERE l.node_type <> 'project' AND l.buoc < 10
     ), cay (id) AS (
       SELECT id FROM (SELECT id FROM len ORDER BY buoc DESC LIMIT 1) goc
       UNION SELECT n.id FROM asset_nodes n JOIN cay ON n.parent_id = cay.id
     )
     SELECT n.id, n.name, n.aliases, n.node_type, n.parent_id, COALESCE((n.meta ->> 'nghi')::boolean, false) AS nghi
       FROM asset_nodes n JOIN cay ON cay.id = n.id`,
    [nodeId],
  );
  return tenPhanKhuTrangTin(nodeId, rows);
}

/** PL37: tên theo tin đăng và tên Danh bạ của một tin; mỗi phần chỉ đọc khi cloud có cột, bảng tương ứng. */
async function postAndRegistryNames(offerId: string, entries: SourceNameEntry[] | null) {
  const [coCot, coGan] = await Promise.all([hasPostNames(), hasRegistryLink()]);
  const [cot, gan] = await Promise.all([
    coCot
      ? pool.query(`SELECT building_name_post, subdivision_name_post FROM sale_offers WHERE offer_id = $1`, [offerId])
      : Promise.resolve({ rows: [] as Record<string, string | null>[] }),
    coGan
      ? pool.query(
          `SELECT l.muc, rb.building_name, l.subzone_node_id::text AS subzone_node_id
             FROM offer_registry_link l
             LEFT JOIN registry_buildings rb ON rb.building_key = l.building_key
            WHERE l.offer_id = $1`,
          [offerId],
        )
      : Promise.resolve({ rows: [] as Record<string, string | null>[] }),
  ]);
  const c = cot.rows[0] ?? {};
  const g = gan.rows[0] ?? {};
  const subzone = g.subzone_node_id ? await registrySubzoneName(g.subzone_node_id) : null;
  const sach = (v: unknown) => cheDinhDanh(typeof v === "string" ? v.trim() || null : null, entries);
  return {
    blockPost: sach(c.building_name_post),
    subzonePost: sach(c.subdivision_name_post),
    registry: { linked: MUC_GAN_NUT.includes(String(g.muc ?? "")), block: sach(g.building_name), subzone: sach(subzone) },
  };
}

/** Đường dẫn của thị trường từ mã: `vn-hanoi` → `/vn/hanoi`. */
const marketPathOf = (id: string) => `/${id.replace("-", "/")}`;

/** Một tin đang hiện công khai; null cho mọi ca không hiện, nên id lạ và tin ẩn không phân biệt được. */
export async function getPublicOffer(offerId: string): Promise<PublicOfferDetail | null> {
  if (!OFFER_ID.test(offerId)) return null;
  const [ranks, attrs] = await Promise.all([hasDealRanks(), hasOfferAttrs()]);
  const coTrang = ranks && (await hasProjectPages());
  const [entries, { rows }] = await Promise.all([
    sourceEntries(),
    // PB22: đếm tên chỉ cho người bán của chính tin — không gom nhóm trọn sale_offers ở mỗi lượt xem (sự cố 43 s, 28/11).
    truyVan(
      `WITH ${nhieuTen(" AND seller_ref IN (SELECT seller_ref FROM sale_offers WHERE offer_id = $1)")}
       SELECT ${OFFER_COLUMNS}, o.block_raw, o.floor_raw, a.region_type, m.id AS market_id, m.name AS market_name
              ${attrs ? ", o.direction_faces, o.furnished, o.documents_available" : ""}
              ${ranks ? `, ${DEAL_COLUMNS}, ${PROJECT_COLUMN}, ${pageColumns(coTrang)}, ${RANK_COLUMNS}` : ""}
       FROM sale_offers o JOIN areas a ON a.id = o.area_id
         LEFT JOIN areas m ON m.id = a.parent_id
         LEFT JOIN nhieu_ten n ON n.seller_ref = o.seller_ref
         ${ranks ? `LEFT JOIN ${DEAL_JOIN} ${DEAL_NAME_JOIN} ${PROJECT_JOIN} ${coTrang ? PAGE_JOIN : ""} ${RANK_JOIN}` : ""}
       WHERE o.offer_id = $1 AND ${VISIBLE}`,
      [offerId],
    ),
  ]);
  const r = rows[0];
  if (!r) return null;
  const atMarketLevel = r.region_type === "market";
  const marketId: string | null = atMarketLevel ? r.area_id : r.market_id;
  const marketName: string | null = atMarketLevel ? r.area_name : r.market_name;
  return {
    ...toPublicOffer(r, entries),
    ...(ranks ? { ...rankFields(r), rank: rankOf(r) } : {}),
    ...(await postAndRegistryNames(offerId, entries)),
    block: cheDinhDanh(r.block_raw?.trim() || null, entries),
    floor: cheDinhDanh(r.floor_raw?.trim() || null, entries),
    ...offerAttrs(r, entries),
    market: marketId && marketName ? { id: marketId, name: marketName, path: marketPathOf(marketId) } : null,
    atMarketLevel,
  };
}

/** Tin đang hiện cùng phường, loại tin, loại hình, diện tích trong ±25%, không gồm chính nó. Tin cấp thị trường không có. */
export async function getOfferComps(o: PublicOfferDetail): Promise<PublicOffer[]> {
  // GC3: tin chỉ có dải suy ra không có tin tương tự (không suy diện tích để tìm tin giống).
  if (o.atMarketLevel || o.areaM2 === null) return [];
  const [entries, { rows }] = await Promise.all([
    sourceEntries(),
    // PB22: cùng khuôn với danh sách — lấy trước các tin so sánh, rồi đếm tên chỉ cho người bán của chúng.
    truyVan(
      `WITH khoa AS MATERIALIZED (
         SELECT o.offer_id, o.seller_ref
         FROM sale_offers o JOIN areas a ON a.id = o.area_id
         WHERE ${VISIBLE} AND o.offer_id <> $1 AND o.area_id = $2 AND o.kind = $3 AND o.property_type = $4
           AND o.area_m2 BETWEEN $5::numeric * ${1 - OFFER_COMPS_BAND} AND $5::numeric * ${1 + OFFER_COMPS_BAND}
         ORDER BY o.last_seen DESC, o.offer_id
         LIMIT ${OFFER_COMPS_MAX}
       ), ${nhieuTen(" AND seller_ref = ANY (ARRAY(SELECT seller_ref FROM khoa))")}
       SELECT ${OFFER_COLUMNS}, ${MARKET_COLUMN}
       FROM khoa k JOIN sale_offers o ON o.offer_id = k.offer_id JOIN areas a ON a.id = o.area_id
         LEFT JOIN nhieu_ten n ON n.seller_ref = o.seller_ref
       ORDER BY o.last_seen DESC, o.offer_id`,
      [o.offerId, o.ward.id, o.kind, o.propertyType, o.areaM2],
    ),
  ]);
  return rows.map((r) => ({ ...toPublicOffer(r, entries), marketName: r.ward_market_name ?? null }));
}

/** Mã thị trường đọc từ query (`market`), mã dài cũ đổi sang mã ngắn. */
export async function offerMarketOf(q: URLSearchParams): Promise<string | null> {
  const raw = q.get("market");
  return raw ? await giaiMaKhuVuc(raw) : null;
}
