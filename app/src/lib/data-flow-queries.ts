import type { User } from "./auth";
import { pool } from "./db";
import { vnDayKey, vnDayStart } from "./format";
import { ageState, readOpsFacts, type OpsFacts } from "./ops-facts";
import { isAdmin } from "./ops-access";
import { KHONG_DONG_BANG_SQL } from "./ops/review-dong-bang";
import { buildMediaImages, loadOfferMedia, type MediaRow, type MediaRowQuery, type ReviewImage } from "./ops/review-media";

/**
 * Số cho /ops/data-flow «Dòng chảy dữ liệu»: một tin đi từ bài nhận → đọc được → tin rao → gắn căn, theo nguồn, theo
 * ngày và theo nhóm thu. CHỈ ĐỌC.
 *
 * DF1 (luật 10, ADR-0014): phần TỔNG HỢP (`FlowFacts`) tính sẵn ở pipeline/sql/600_data_flow.sql vào bảng
 * `data_flow_snapshot` (migration 051, chỉ ở máy thu) — MỘT định nghĩa. Máy thu đọc bảng; máy chủ đọc khối `dataFlow`
 * mà push-ops-facts chở lên (`readOpsFacts`). Trang không còn câu tổng hợp nào. «Tin mới nhất» đọc `sale_offers` ở cả
 * hai nơi; bài gốc chỉ có ở máy thu (TV9).
 *
 * Hai đồng hồ, một luật (định nghĩa ở 600): bài tính theo ngày đăng (`posted_at`, S06 `list_time`), tin theo
 * `first_seen`. Bài «đọc được» = bài nằm trong `post_ids` của một tin cùng nguồn; S06 chưa có khoá nối ngược bài → tin
 * (TV10), nên chặng đọc được của S06 là ước lượng bằng số tin (`approx`).
 */

export type FlowWindow = "7d" | "30d" | "all";
export const FLOW_WINDOWS: readonly FlowWindow[] = ["7d", "30d", "all"];
export type FlowSource = "S03" | "S05" | "S06";
export const FLOW_SOURCES: readonly FlowSource[] = ["S03", "S05", "S06"];

/** Số các chặng của một nguồn (hoặc một ngày, một nhóm thu). */
export type StageCounts = {
  /** Bài thật vào bảng nạp (đã gạt bài thử). */
  received: number;
  /** Bài thành (một phần của) tin rao. */
  readable: number;
  /** Tin rao mới (sau gộp trùng). */
  offers: number;
};

/**
 * Mức nhận diện của tin rao (gan-can-dinh-danh-duy-nhat, FRAMING §3.4 viết lại 08/11) — đếm trên Tin rao, ba cột độc
 * lập. Định vị và Gắn căn chỉ tính khi tin khớp một nút của danh bạ; toà, trục, mã căn, số nhà trong chữ tin là «chờ
 * khớp». `null` = khối tính sẵn đời trước chưa có khoá này (tới lượt làm tươi kế) — không bao giờ rơi về số cũ.
 */
export type Levels = {
  /** Tin nằm trong cụm có từ hai tin sống. */
  clustered: number | null;
  /** Tin gắn vào một nút dự án, toà hoặc trục của danh bạ (B2). */
  located: number | null;
  /** Tin khớp đúng một căn của danh bạ bằng định danh duy nhất (B3). */
  unitLinked: number | null;
  /** Tin ghi toà hoặc trục trong chữ mà chưa Định vị. */
  locatedPending: number | null;
  /** Tin mang định danh duy nhất trong chữ mà chưa Gắn căn. */
  uniqueIdPending: number | null;
  /** Chia Tin rao theo mức SÂU NHẤT, loại trừ nhau (Sankey); phần còn lại là «Chưa định vị». */
  deepest: { unitLinked: number; located: number; clustered: number } | null;
};

/**
 * Nhánh của bài nhận chưa thành tin (DF6 `bai-nhan-tru-bai-chi-anh`) — tính bằng hàm của transform ở bộ chạy
 * refresh-data-flow.mjs (pipeline/lib/nhanh-bai-s03.mjs), chỉ S03 khác 0. Vắng (hay null) = khối chưa tách nhánh (600 chạy
 * trần, khối đời trước) — trang vẽ như trước DF6, không đọc thành 0. «Đọc được» thắng mọi nhánh. Hai hàm đọc nhánh
 * (`toReadOf`, `hasBranches`) ở components/ops/data-flow/flow-branches.ts — tệp này kéo `pg`, client không nhập giá trị từ đây.
 */
export type Branches = {
  /** Tin nhắn chỉ có ảnh mà PL28 đã ghép vào một tin — không cần đọc, rời mẫu số «Đọc được». */
  imageMerged?: number | null;
  /** Bài Yêu cầu mua/thuê (bên mua) — transform loại đúng, nhánh riêng, vẫn ở mẫu số. */
  inquiry?: number | null;
  /** Tin nhắn chỉ có ảnh chưa vào tin nào — tính là rơi. */
  imageUnmerged?: number | null;
};

export type SourceFlow = StageCounts & Levels & Branches & {
  source: FlowSource;
  testRejected: number;
  withWard: number;
  withType: number;
  withPriceArea: number;
  /** Tin đủ năm trường lõi (= bậc B1 trở lên, lib/data-level.ts). */
  complete: number;
  highConfidence: number;
  latestAt: string | null;
  approx: boolean;
};

export type FlowDay = StageCounts & Branches & { day: string; source: FlowSource; unitLinked: number };

export type GroupFlow = Branches & {
  /** Tên nhóm thu S03/S05 — tầng C (ADR-0007 sửa đổi 24/10), hiện được ở /ops. */
  group: string;
  source: FlowSource;
  received: number;
  readable: number;
  offers: number;
  latestAt: string | null;
};

/** Số mốc S03 của một ngày VN (SM1) — đúng các khoá của `dq_check_results.detail`, dòng `s03-moc-ngay`. */
export type Milestone = {
  ngay: string;
  offers_total: number;
  project_linked: number;
  building_linked: number;
  project_ranked: number;
  building_ranked: number;
  /** ON26: tin S03 khớp trục hoặc căn (offer_unit muc truc|can) — vắng ở dòng trước ON26. */
  stack_linked?: number;
  /** ON26: tin S03 gắn căn (offer_unit muc can) — vắng ở dòng trước ON26. */
  unit_linked?: number;
};

export type ShortStay = { received: number; stored: number; withWard: number; latestAt: string | null };

export type KindMix = { sale: number; rentLt: number; shortStay: number };

export type FlowRecord = {
  offerId: string;
  source: string;
  kind: string;
  propertyType: string;
  priceVnd: number | null;
  areaM2: number | null;
  bedrooms: number | null;
  ward: string | null;
  market: string | null;
  confidence: string;
  nPosts: number;
  /** Đã định vị vào danh bạ (mức nhận diện Định vị hoặc Gắn căn) — bậc B2 của tin (thang 08/11). Cụm không tính. */
  located: boolean;
  /** Mức nhận diện sâu nhất của tin + cờ chờ khớp — cùng luật với 600_data_flow.sql. */
  identification: Identification;
  firstSeen: string;
  lastSeen: string;
  /** Bài gốc sớm nhất (cắt 600 ký tự) — chỉ có ở S03/S05. */
  postText: string | null;
  postGroup: string | null;
};

export type IdentificationLevel = "unit" | "located" | "clustered" | "none";
export type Identification = { level: IdentificationLevel; locatedPending: boolean; uniqueIdPending: boolean };

const nOrNull = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Ba khoá nhánh của một phần tử khối: khoá có mà không phải số → null; khoá VẮNG (600 chạy trần, khối đời trước) giữ
 * vắng — hình khối giống hệt trước DF6, trang coi vắng như chưa tách nhánh (hasBranches, toReadOf, readOf). */
const BRANCH_KEYS = ["imageMerged", "inquiry", "imageUnmerged"] as const;
const branchesOf = (x: Record<string, unknown>): Branches =>
  Object.fromEntries(BRANCH_KEYS.filter((k) => k in x).map((k) => [k, nOrNull(x[k])]));

/** Khối `facts` (máy thu hay cloud) → đúng kiểu: khoá mức nhận diện vắng (khối đời trước) thành null, `days[].unitLinked`
 * vắng thành 0; khoá `linked` của khối cũ bị bỏ, không bao giờ đọc lại dưới nhãn mới. */
export function normalizeFacts(raw: FlowFacts): FlowFacts {
  const src = (raw.sources ?? []) as (SourceFlow & Record<string, unknown>)[];
  return {
    ...raw,
    sources: src.map(({ linked: _old, ...s }) => {
      void _old;
      const d = s.deepest as Record<string, unknown> | null | undefined;
      const deepest =
        d && nOrNull(d.unitLinked) !== null && nOrNull(d.located) !== null && nOrNull(d.clustered) !== null
          ? { unitLinked: d.unitLinked as number, located: d.located as number, clustered: d.clustered as number }
          : null;
      return {
        ...(s as SourceFlow),
        clustered: nOrNull(s.clustered),
        located: nOrNull(s.located),
        unitLinked: nOrNull(s.unitLinked),
        locatedPending: nOrNull(s.locatedPending),
        uniqueIdPending: nOrNull(s.uniqueIdPending),
        deepest,
        ...branchesOf(s),
      };
    }),
    days: ((raw.days ?? []) as (FlowDay & Record<string, unknown>)[]).map(({ linked: _old, ...d }) => {
      void _old;
      return { ...(d as FlowDay), unitLinked: nOrNull(d.unitLinked) ?? 0, ...branchesOf(d) };
    }),
    groups: ((raw.groups ?? []) as (GroupFlow & Record<string, unknown>)[]).map((g) => ({ ...(g as GroupFlow), ...branchesOf(g) })),
    // Khối đời trước SM1 không có khoá này: đọc thành mảng rỗng, vùng số mốc hiện trạng thái trống.
    milestones: raw.milestones ?? [],
  };
}

/** Phần tổng hợp của DataFlow — đúng các khoá 600_data_flow.sql ghi vào `facts` (danh sách đóng, khối lên cloud). */
export const FLOW_FACT_KEYS = ["sources", "days", "groups", "shortStay", "mix", "enrichPending", "milestones"] as const;
export type FlowFacts = {
  sources: SourceFlow[];
  days: FlowDay[];
  groups: GroupFlow[];
  shortStay: ShortStay;
  mix: KindMix;
  enrichPending: number;
  /** 30 ngày gần nhất, tăng dần theo ngày (SM1). */
  milestones: Milestone[];
};

/** Trạng thái số tổng hợp: máy thu theo `computed_at` cũ nhất của bảng tính sẵn (`fresh`/`stale`/`none`); máy chủ theo
 * khối (ADR-0014). */
export type FlowFactsState = "fresh" | "stale" | "none" | "error";

export type DataFlow = FlowFacts & {
  window: FlowWindow;
  since: string | null;
  records: FlowRecord[];
  /** Thẻ chờ duyệt — máy chủ lấy từ khối `reviewQueue`; null = không có số. */
  reviewPending: number | null;
  /** «local» = máy thu (bảng tính sẵn), «cloud» = máy chủ (khối bản tin). */
  mode: "local" | "cloud";
  /** `computed_at` cũ nhất của bảng tính sẵn — máy thu đọc thẳng, máy chủ qua `measured_at` của khối. */
  computedAt: string | null;
  factsState: FlowFactsState;
  factsError: string | null;
};

const WINDOW_DAYS: Record<FlowWindow, number | null> = { "7d": 7, "30d": 30, all: null };

/** Ngày VN bắt đầu cửa sổ `n` ngày tính tới `now` (gồm hôm nay). */
function windowStart(n: number, now: number): Date {
  return vnDayStart(vnDayKey(now - (n - 1) * 86400000));
}

const num = (v: unknown) => Number(v ?? 0);

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- hàng pg trả về động; mỗi chỗ đọc ép kiểu tường minh
type FlowQueryFn = (text: string, values?: unknown[]) => Promise<{ rows: any[] }>;

const EMPTY_FACTS: FlowFacts = {
  sources: [],
  days: [],
  groups: [],
  shortStay: { received: 0, stored: 0, withWard: 0, latestAt: null },
  mix: { sale: 0, rentLt: 0, shortStay: 0 },
  enrichPending: 0,
  milestones: [],
};

/** «Tin mới nhất»: mỗi nguồn tối đa 150 tin (S06 ~500 tin/ngày không đẩy tin nhóm khép ra khỏi bảng). Máy thu kèm bài
 * gốc sớm nhất (cắt 600 ký tự); máy chủ không có bảng bài nên `postText`/`postGroup` null (Hỏi-1 DF1). */
const recordsSql = (withPost: boolean, withProject = false) => `
  SELECT o.offer_id, o.source, o.kind, o.property_type, o.price_vnd, o.area_m2, o.bedrooms, o.confidence,
         o.n_reposts, o.first_seen::text, o.last_seen::text,
         a.name AS ward, m.name AS market,
         -- Mức nhận diện cùng luật 600_data_flow.sql (đoạn LOCATED_PENDING, UNIQUE_ID). Định vị cấp dự án (DV7): máy thu đã áp
         -- 105 đọc nguồn chung offer_project — cùng nguồn với ô Định vị và bậc B2; cloud không có view nên không tin nào tới.
         -- Gắn căn: chưa có bảng nối (V9). Cloud không có cột unit_number, street_number → đọc qua to_jsonb.
         CASE ${withProject ? "WHEN EXISTS (SELECT 1 FROM offer_project op WHERE op.offer_id = o.offer_id AND op.status = 'mot_du_an') THEN 'located'" : ""}
              WHEN EXISTS (SELECT 1 FROM property_offers po
                           JOIN property_offers p2 ON p2.property_id = po.property_id AND p2.offer_id <> po.offer_id
                           JOIN sale_offers s2 ON s2.offer_id = p2.offer_id
                           WHERE po.offer_id = o.offer_id) THEN 'clustered' ELSE 'none' END AS muc,
         coalesce(nullif(btrim(o.block_raw), '') IS NOT NULL OR (to_jsonb(o) ->> 'unit_number') ~* 'xx', false) AS ghi_toa,
         coalesce((nullif(btrim(o.block_raw), '') IS NOT NULL AND (to_jsonb(o) ->> 'unit_number') !~* 'xx'
                   AND (to_jsonb(o) ->> 'unit_number') NOT IN ('0', '1') AND length(to_jsonb(o) ->> 'unit_number') >= 3)
                  OR ((to_jsonb(o) ->> 'street_number') NOT IN ('0', '1') AND nullif(btrim(o.street_raw), '') IS NOT NULL
                   AND a.region_type = 'submarket'), false) AS dinh_danh,
         ${withPost ? "z.text AS post_text, z.group_name AS post_group" : "NULL::text AS post_text, NULL::text AS post_group"}
  FROM (
    SELECT *, row_number() OVER (PARTITION BY source ORDER BY first_seen DESC) AS rn
    FROM sale_offers WHERE first_seen >= $1 AND source IN ('S03', 'S05', 'S06')
  ) o
  LEFT JOIN areas a ON a.id = o.area_id
  LEFT JOIN areas m ON m.id = a.parent_id
  ${
    withPost
      ? `LEFT JOIN LATERAL (
    SELECT left(s.text, 600) AS text, s.group_name FROM stg_zalo_posts s
    WHERE s.post_id = ANY (o.post_ids) ORDER BY s.posted_at LIMIT 1
  ) z ON TRUE`
      : ""
  }
  WHERE o.rn <= 150
  ORDER BY o.first_seen DESC`;

/** Kết quả đọc phần tổng hợp của một cửa sổ (máy thu hay máy chủ). */
type FactsRead = { state: FlowFactsState; at: string | null; facts: FlowFacts | null; error: string | null };

/** Số tổng hợp của một cửa sổ ở máy thu: dòng `data_flow_snapshot` (bảng vắng hay chưa làm tươi → `none`). Tuổi số
 * theo `computed_at` CŨ NHẤT của bảng — cùng luật `measured_at` của khối cloud (DF1 AC-4) — so bằng `ageState` của
 * ops-facts (một ngưỡng FACTS_STALE_MS cho hai nơi): bước làm tươi gãy quá 45′ thì `stale`. */
async function localFacts(q: FlowQueryFn, window: FlowWindow, now: number): Promise<FactsRead> {
  try {
    // Mốc ISO UTC (ms) — cùng dạng `measured_at` mà push-ops-facts ghi cho khối `dataFlow`.
    const { rows } = await q(
      `SELECT facts,
              (SELECT to_char(min(computed_at) AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') FROM data_flow_snapshot) AS oldest_at
       FROM data_flow_snapshot WHERE time_window = $1`,
      [window],
    );
    const r = rows[0];
    if (!r) return { state: "none", at: null, facts: null, error: null };
    const at = r.oldest_at as string;
    return { state: ageState(at, new Date(now)), at, facts: r.facts as FlowFacts, error: null };
  } catch (err) {
    if ((err as { code?: string }).code === "42P01") return { state: "none", at: null, facts: null, error: null };
    throw err;
  }
}

/** Số tổng hợp của một cửa sổ ở máy chủ: khối `dataFlow` của bản tin (trạng thái theo `measured_at` = computed_at). */
function cloudFacts(facts: OpsFacts, window: FlowWindow): FactsRead {
  const b = facts.blocks.dataFlow;
  if (!b) return { state: "none", at: null, facts: null, error: null };
  if (b.state === "error") return { state: "error", at: b.measuredAt, facts: null, error: b.error };
  const windows = (b.data?.windows ?? {}) as Partial<Record<FlowWindow, FlowFacts>>;
  const f = windows[window];
  if (!f) return { state: "error", at: b.measuredAt, facts: null, error: `khối không có cửa sổ ${window}` };
  return { state: b.state, at: b.measuredAt, facts: f, error: null };
}

/** Số «Hàng duyệt» ở máy thu: thẻ chờ, trừ thẻ Ghép căn đang chờ đóng băng (V7, review-dong-bang.ts). */
export const REVIEW_PENDING_SQL = `SELECT count(*) AS review FROM review_queue WHERE status = 'pending' AND ${KHONG_DONG_BANG_SQL}`;

export async function getDataFlow(
  window: FlowWindow,
  opts: {
    now?: number;
    query?: FlowQueryFn;
    /** Bỏ trống → theo nơi chạy: `VERCEL=1` → máy chủ, còn lại → máy thu (cùng quy ước collections-queries/audit).
     * Không nhận theo bảng có mặt: cloud có thể giữ bảng `stg_*` RỖNG (leak gate chỉ đòi 0 dòng) — sự cố prod 27/10. */
    mode?: "local" | "cloud";
    /** Máy chủ: đọc bản tin (mặc định readOpsFacts). */
    readFacts?: (o: { now: Date }) => Promise<OpsFacts>;
  } = {},
): Promise<DataFlow> {
  const q: FlowQueryFn = opts.query ?? ((text, values) => pool.query(text, values));
  // Chạy ở server; trang truyền mốc request (requestTime) để mọi vùng cùng một «bây giờ».
  const now = opts.now ?? Date.now();
  const mode = opts.mode ?? (process.env.VERCEL === "1" ? "cloud" : "local");
  const n = WINDOW_DAYS[window];
  const since = n ? windowStart(n, now) : null;
  const totalsStart = since ?? new Date(0);

  let reviewPending: number | null = null;
  let f: FactsRead;
  if (mode === "local") {
    const [lf, pending] = await Promise.all([
      localFacts(q, window, now),
      q(REVIEW_PENDING_SQL),
    ]);
    f = lf;
    reviewPending = num(pending.rows[0]?.review);
  } else {
    const facts = await (opts.readFacts ?? readOpsFacts)({ now: new Date(now) });
    f = cloudFacts(facts, window);
    const rq = facts.blocks.reviewQueue;
    if (rq && rq.state !== "error" && rq.data) reviewPending = num((rq.data as { total?: unknown }).total);
  }
  // Máy thu chưa áp 105 (sau gộp, trước lời áp) thì không có view — đọc câu cũ thay vì lỗi cả trang.
  const withProject = mode === "local" &&
    Boolean((await q("SELECT to_regclass('offer_project') IS NOT NULL AS co", [])).rows[0]?.co);
  const records = await q(recordsSql(mode === "local", withProject), [totalsStart]);

  return {
    ...normalizeFacts(f.facts ?? EMPTY_FACTS),
    window,
    since: since ? since.toISOString() : null,
    records: records.rows.map((r) => ({
      offerId: r.offer_id,
      source: r.source,
      kind: r.kind,
      propertyType: r.property_type ?? "unknown",
      priceVnd: r.price_vnd == null ? null : Number(r.price_vnd),
      areaM2: r.area_m2 == null ? null : Number(r.area_m2),
      bedrooms: r.bedrooms == null ? null : Number(r.bedrooms),
      ward: r.ward ?? null,
      market: r.market ?? null,
      confidence: r.confidence,
      nPosts: num(r.n_reposts),
      located: r.muc === "located" || r.muc === "unit",
      identification: {
        level: (r.muc ?? "none") as IdentificationLevel,
        locatedPending: Boolean(r.ghi_toa),
        uniqueIdPending: Boolean(r.dinh_danh),
      },
      firstSeen: r.first_seen,
      lastSeen: r.last_seen,
      postText: r.post_text ?? null,
      postGroup: r.post_group ?? null,
    })),
    reviewPending,
    mode,
    computedAt: f.at,
    factsState: f.state,
    factsError: f.error,
  };
}

export function parseFlowWindow(v: string | string[] | undefined): FlowWindow {
  const s = Array.isArray(v) ? v[0] : v;
  return (FLOW_WINDOWS as readonly string[]).includes(s ?? "") ? (s as FlowWindow) : "7d";
}

// ---- Ảnh tin của hồ sơ tin (AC-10 của ops-dong-chay-df0; NH1 media-canonical-reso AC-6) ----
// Cùng luật với Hàng duyệt: ảnh tin chỉ cho admin, chỉ ở máy thu; đọc bảng `media` (053) qua loadOfferMedia và ghép
// bằng buildMediaImages (ảnh đã tải trước, rồi URL gốc, không trùng, tối đa 12) — cho mọi nguồn, kể cả S06.

export type MediaQuery = MediaRowQuery;

/** Ảnh từng tin, khoá theo offer_id. Không phải admin → `{}` không chạm DB; cloud (42P01) → `{}`. */
export async function loadFlowMedia(
  records: Pick<FlowRecord, "offerId" | "source">[],
  user: User | null,
  query?: MediaQuery,
): Promise<Record<string, ReviewImage[]>> {
  if (!isAdmin(user)) return {};
  const ids = [...new Set(records.map((r) => r.offerId))];
  if (ids.length === 0) return {};
  let byOffer: Map<string, MediaRow[]>;
  try {
    byOffer = await loadOfferMedia(ids, query);
  } catch (err) {
    if ((err as { code?: string }).code === "42P01") return {};
    throw err;
  }
  return Object.fromEntries(ids.map((id) => [id, buildMediaImages(byOffer.get(id) ?? [])]));
}

// ---- Gom tin S03 trên /ops/quality (GT7 `ngan-bai-da-gop` AC-7) ----
// Khối `gomTin` do 600_data_flow.sql tính sẵn (cờ flow_ban_chu của refresh-data-flow.mjs); trang chỉ đọc. Máy thu đọc bảng tính sẵn,
// máy chủ đọc khối `dataFlow` của bản tin — cùng một định nghĩa số.

export type GomTinDong = { ten: string | null; bai: number; tin: number; banChu: number };
export type GomTin = { ngay: { ngay: string; bai: number; tin: number; banChu: number }[]; nhom: GomTinDong[]; nguoi: GomTinDong[] };

function laGomTin(v: unknown): v is GomTin {
  const g = v as GomTin | null;
  return !!g && Array.isArray(g.ngay) && Array.isArray(g.nhom) && Array.isArray(g.nguoi);
}

/** Khối «Gom tin S03» của cửa sổ 30 ngày, hoặc null khi chưa tính (khối vắng, bảng chưa có). */
export async function docGomTin(
  opts: { query?: FlowQueryFn; mode?: "local" | "cloud"; readFacts?: (o: { now: Date }) => Promise<OpsFacts> } = {},
): Promise<GomTin | null> {
  const mode = opts.mode ?? (process.env.VERCEL === "1" ? "cloud" : "local");
  if (mode === "cloud") {
    const facts = await (opts.readFacts ?? readOpsFacts)({ now: new Date() });
    const b = facts.blocks.dataFlow;
    const w = (b?.data?.windows ?? {}) as Partial<Record<FlowWindow, { gomTin?: unknown }>>;
    const g = w["30d"]?.gomTin;
    return laGomTin(g) ? g : null;
  }
  const q: FlowQueryFn = opts.query ?? ((text, values) => pool.query(text, values));
  try {
    const { rows } = await q(`SELECT facts -> 'gomTin' AS g FROM data_flow_snapshot WHERE time_window = '30d'`, []);
    const g = rows[0]?.g;
    return laGomTin(g) ? g : null;
  } catch (err) {
    if ((err as { code?: string }).code === "42P01") return null;
    throw err;
  }
}
