import { pool } from "./db";
import { countPublicOffers, getPublicOffers, hasDealRanks, parseOfferFilters, type PublicOffer } from "./offers-public";
import { docSourceNameEntriesVoi, findSourceNames, type SourceNameEntry } from "./mask-source-names";
import { tenPhanKhuCuaDuAn, type NutPhanKhu } from "./phan-khu-tra-ra";
import { KIND } from "./vocab.generated";
import type { ProjectOfferKind } from "@/components/project/project-kind-toggle";
import type { ProjectStatusBadge, ProjectView } from "@/components/project/project-types";

/**
 * Trang dự án trên Invest (DA13, hồ sơ trang-du-an-invest). Chỉ đọc bảng hồ sơ `project_public_profiles` (máy thu: view 164;
 * cloud: bảng sync chép) cộng cây danh bạ và toà; mọi tiêu chí «dự án nào có trang» nằm trong view, không ở đây.
 * Tin của dự án đi qua cùng bộ lọc công khai của trang Bán (`offers-public.ts`), nên tin S02, S08 không bao giờ có.
 */

export const PROJECT_OFFERS_PAGE = 24;
/** Slug hợp lệ của nút dự án; sai dạng thì không truy vấn (Review Focus 3: chữ hoa, dấu, `%2F`, khoảng trắng → 404). */
export const PROJECT_SLUG = /^[a-z0-9-]{1,120}$/;

export type PublicProject = ProjectView & { nodeId: string };

const UNDEFINED_TABLE = "42P01";
const BADGES: readonly ProjectStatusBadge[] = ["dang_mo_ban", "da_ban_giao"];

/** `vn-hanoi` → `/vn/hanoi`: đoạn đầu là quốc gia, phần còn lại là thị trường (như route `[country]/[market]`). */
export const marketPathOf = (marketId: string): string => {
  const i = marketId.indexOf("-");
  return i < 0 ? `/${marketId}` : `/${marketId.slice(0, i)}/${marketId.slice(i + 1)}`;
};

const toNum = (v: unknown): number | null => (v === null || v === undefined ? null : Number(v));

/** Mã nguồn dạng `S08` đứng riêng trong chữ. */
const MA_NGUON = /\bS\d{2}\b/;

/**
 * Bộ lọc chữ tự do của hồ sơ (chủ đầu tư, pháp lý, quy mô, tên toà, phân khu): giá trị mang tên nguồn thật hay mã `S0x` thì coi
 * như không có (AC-7). Trên cloud không có `source_registry` — sync đã che trước khi gửi, ở đây chỉ còn lọc mã.
 */
async function boLocChu(): Promise<(v: string | null) => string | null> {
  const { rows } = await pool.query<{ r: string | null }>(`SELECT to_regclass('source_registry')::text AS r`);
  const entries: SourceNameEntry[] | null = rows[0]?.r == null ? null : await docSourceNameEntriesVoi(pool);
  return (v) => {
    if (v === null) return null;
    if (MA_NGUON.test(v)) return null;
    // Có bảng mà rỗng thì không biết tên nào cần che: coi mọi giá trị là trúng (cùng luật offers-public).
    if (entries !== null && (entries.length === 0 || findSourceNames(v, entries).length > 0)) return null;
    return v;
  };
}

/** Bộ lọc mặc định của trang Bán cho một loại tin; trang dự án không có bộ lọc riêng. */
function filtersOf(kind: ProjectOfferKind, page = 1) {
  const f = parseOfferFilters(new URLSearchParams());
  return { ...f, kind: kind === "rent" ? KIND.rent_lt : KIND.sale, limit: PROJECT_OFFERS_PAGE, offset: (Math.max(1, page) - 1) * PROJECT_OFFERS_PAGE };
}

/** Số tin hiện công khai gắn dự án, theo loại. Tin gắn ở nhiều mức (dự án, toà…) đếm một lần. */
export async function countProjectOffers(projectNodeId: string): Promise<Record<ProjectOfferKind, number>> {
  const [sale, rent] = await Promise.all([
    countPublicOffers(null, filtersOf("sale"), projectNodeId),
    countPublicOffers(null, filtersOf("rent"), projectNodeId),
  ]);
  return { sale, rent };
}

/** Một trang tin của dự án (24 tin), mới nhất trước; nhãn «Giá tốt» khi DB có bảng hạng. */
export async function getProjectOffers(projectNodeId: string, kind: ProjectOfferKind, page: number): Promise<PublicOffer[]> {
  const ranks = await hasDealRanks();
  return (await getPublicOffers(null, filtersOf(kind, page), ranks, projectNodeId)).rows;
}

/** Tên toà dưới cây của dự án (dự án, phân khu); bảng toà chưa có trên DB thì không toà nào. */
async function buildingsOf(projectNodeId: string): Promise<string[]> {
  const { rows: co } = await pool.query<{ r: string | null }>(`SELECT to_regclass('registry_buildings')::text AS r`);
  if (co[0]?.r == null) return [];
  const { rows } = await pool.query<{ name: string }>(
    `WITH RECURSIVE cay (id) AS (
       SELECT $1::bigint UNION ALL SELECT n.id FROM asset_nodes n JOIN cay ON n.parent_id = cay.id
     )
     SELECT DISTINCT btrim(b.building_name) AS name FROM registry_buildings b JOIN cay ON cay.id = b.region_node_id
     WHERE NULLIF(btrim(b.building_name), '') IS NOT NULL ORDER BY 1`,
    [projectNodeId],
  );
  return rows.map((r) => r.name).sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
}

/** Tên phân khu dưới cây của dự án. */
async function subzonesOf(projectNodeId: string): Promise<string[]> {
  const { rows } = await pool.query<NutPhanKhu>(
    `WITH RECURSIVE cay (id) AS (
       SELECT $1::bigint UNION ALL SELECT n.id FROM asset_nodes n JOIN cay ON n.parent_id = cay.id
     )
     SELECT n.id, n.name, n.aliases, n.node_type, n.parent_id, COALESCE((n.meta ->> 'nghi')::boolean, false) AS nghi
       FROM asset_nodes n JOIN cay ON cay.id = n.id WHERE n.node_type = 'subzone'`,
    [projectNodeId],
  );
  return tenPhanKhuCuaDuAn(rows);
}

/**
 * Ngày lịch của bản chụp danh mục («YYYY-MM-DD», cột `date` đọc `::text`) — giữ nguyên ngày, không đổi qua múi giờ (một ngày lịch
 * không phải thời điểm; `fmtVnDate` đòi chuỗi có múi nên trả «—» cho nó). Không đúng dạng → `null`, trang không in dòng nguồn.
 */
export function ngayLich(v: unknown): string | null {
  const s = typeof v === "string" ? v.trim() : "";
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

/** Khoá so tên toà: bỏ dấu, đ→d, viết hoa, gộp khoảng trắng — «Toà A1» và «TOA A1» cùng một khoá. */
const khoaToa = (s: string) =>
  s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toUpperCase().replace(/\s+/g, " ").trim();

/**
 * Tên toà trùng do nguồn viết hai kiểu (một bản có dấu, một bản viết hoa không dấu) chỉ hiện một lần; giữ bản có dấu, rồi bản xuất
 * hiện trước. Không gộp bí danh khác chữ (việc của danh bạ).
 */
export function gopToaTrung(ten: string[]): string[] {
  const chon = new Map<string, string>();
  const coDau = (s: string) => s.normalize("NFD") !== s.normalize("NFD").replace(/\p{M}/gu, "") || /đ/i.test(s);
  for (const t of ten) {
    const k = khoaToa(t);
    const cu = chon.get(k);
    if (cu === undefined || (!coDau(cu) && coDau(t))) chon.set(k, t);
  }
  const giu = new Set(chon.values());
  return ten.filter((t) => giu.has(t) && chon.get(khoaToa(t)) === t).filter((t, i, a) => a.indexOf(t) === i);
}

/** Số thập phân viết dấu chấm trước đơn vị diện tích (dữ liệu nguồn «423.6 ha») → dấu phẩy như lối viết số của cổng. */
export function soThapPhanVn(s: string | null): string | null {
  return s === null ? null : s.replace(/(\d)\.(\d{1,2})(?=\s*(?:ha|m²|m2)\b)/giu, "$1,$2");
}

/**
 * Hồ sơ một dự án theo slug; `null` khi slug sai dạng, không có dòng hồ sơ (dự án không đạt, phân khu, slug lạ) hay DB chưa có
 * bảng hồ sơ (cloud trước khi áp DDL) — mọi trường hợp đều là 404, không lỗi 500.
 */
export async function getPublicProject(slug: string): Promise<PublicProject | null> {
  if (!PROJECT_SLUG.test(slug)) return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- dòng pg chưa định kiểu, như mọi truy vấn của app
  let r: any;
  try {
    const { rows } = await pool.query(
      `SELECT p.project_node_id::text AS node_id, p.slug, p.name, p.ward_area_id, w.name AS ward_name, p.market_area_id,
              m.name AS market_name, p.status_badge, p.investor, p.legal_status, p.project_scale, p.development_status,
              p.cdt_price_min_vnd, p.cdt_price_max_vnd, p.inventory_total, p.inventory_available,
              coalesce(p.inventory_as_of, p.cdt_price_as_of)::text AS as_of
         FROM project_public_profiles p
         LEFT JOIN areas w ON w.id = p.ward_area_id
         LEFT JOIN areas m ON m.id = p.market_area_id
        WHERE p.slug = $1`,
      [slug],
    );
    r = rows[0];
  } catch (e) {
    if ((e as { code?: string }).code === UNDEFINED_TABLE) return null;
    throw e;
  }
  if (!r || !r.market_area_id) return null;
  const [buildings, subzones, offerCount, loc] = await Promise.all([
    buildingsOf(r.node_id), subzonesOf(r.node_id), countProjectOffers(r.node_id), boLocChu(),
  ]);
  const min = toNum(r.cdt_price_min_vnd);
  const max = toNum(r.cdt_price_max_vnd);
  const total = toNum(r.inventory_total);
  return {
    nodeId: r.node_id,
    slug: r.slug,
    name: r.name,
    ward: { id: r.ward_area_id, name: r.ward_name ?? "" },
    market: { id: r.market_area_id, name: r.market_name ?? "", path: marketPathOf(r.market_area_id) },
    statusBadge: BADGES.includes(r.status_badge) ? r.status_badge : null,
    investor: loc(r.investor),
    legalStatus: loc(r.legal_status),
    projectScale: soThapPhanVn(loc(r.project_scale)),
    // Chữ tiến độ nguồn không lên cloud (bang-phu-ca): «Tình trạng» chỉ ghi điều đã ánh xạ được, còn lại «Chưa có thông tin».
    developmentStatusText: r.development_status === "Complete" ? "Đã bàn giao" : null,
    subzones: subzones.filter((x) => loc(x) !== null),
    buildings: gopToaTrung(buildings.filter((x) => loc(x) !== null)),
    offerCount,
    cdtPrice: min !== null && max !== null ? { min, max } : null,
    inventory: total !== null && total > 0 ? { total, available: toNum(r.inventory_available) ?? 0 } : null,
    catalogAsOf: ngayLich(r.as_of),
  };
}
