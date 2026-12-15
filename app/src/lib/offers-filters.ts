import { fmtInt } from "./format";
import { KIND, PROPERTY_TYPE, SOURCE_HIDDEN } from "./vocab.generated";

/**
 * Tin rao trên cổng Invest — phần thuần (không "use client", không chạm DB): hằng số, kiểu, đọc bộ lọc từ query string.
 * Component client và trang server đều import được; truy vấn nằm ở `offers-public.ts`.
 */

/** Nguồn không bao giờ hiển thị (AGENTS.md luật 5, 6) — một nguồn: `nguon_khong_hien_thi` của pipeline/mappings.yaml (PB7). */
export const OFFER_HIDDEN_SOURCES = SOURCE_HIDDEN;
/** Nguồn tin nhóm chưa đối chiếu với nguồn khác: thẻ hiện nhãn «Chưa xác minh» (s03-len-cong). */
export const OFFER_UNVERIFIED_SOURCE = "S03";
/** Trần hiển thị: đo 02/11 có 8 tin trên 30 tầng và 3 tin mặt tiền trên 100 m, nghi bóc sai nên thẻ không hiện. */
export const OFFER_MAX_STORIES = 30;
export const OFFER_MAX_FRONTAGE_M = 100;
/** Chia hết cho 2, 3, 4 cột nên hàng cuối của lưới thẻ không lẻ. */
export const OFFERS_PAGE_SIZE = 24;
export const OFFERS_MAX_LIMIT = 50;
/** Chặn phân trang sâu: quá mốc này người dùng thu hẹp bộ lọc, không cào hết kho bằng offset. */
export const OFFERS_MAX_OFFSET = 960;
/** Một tài khoản đứng từ ngần này tên trở lên thì tên trên tin không chỉ một người — không hiện như tên người. */
export const OFFER_MANY_NAMES = 3;
/** Tin cập nhật trong cửa sổ này mới hiện. */
export const OFFER_RECENT_DAYS = 30;
/** Giá dưới sàn hoặc từ trần là gõ nhầm đơn vị hay giá theo m²: ẩn, không sửa gốc (đo 02/11: 137 tin). */
export const OFFER_SALE_MIN_VND = 500_000_000;
export const OFFER_RENT_MIN_VND = 500_000;
export const OFFER_RENT_MAX_VND = 500_000_000;

/** Ba loại của Listing (ROADMAP §3 mục 21); dữ liệu còn ở hai bảng, `rent_st` chưa có trong bộ mã của `sale_offers`. */
export const LISTING_KIND = { sale: KIND.sale, rent_lt: KIND.rent_lt, rent_st: "rent_st" } as const;
export type ListingKind = (typeof LISTING_KIND)[keyof typeof LISTING_KIND];
export const isListingKind = (v: string | null | undefined): v is ListingKind =>
  v === LISTING_KIND.sale || v === LISTING_KIND.rent_lt || v === LISTING_KIND.rent_st;

export type OfferSort = "newest" | "price-asc" | "price-desc" | "perm2-asc" | "best-deal";
export const OFFER_SORTS: readonly OfferSort[] = ["newest", "price-asc", "price-desc", "perm2-asc", "best-deal"];

/**
 * Căn giá tốt trên Invest (hồ sơ can-gia-tot-tren-invest): chỉ nhãn «Giá tốt» cấp dự án của bảng hạng (`offer_price_rank`), cùng
 * ngưỡng loại của Ops — rẻ hơn trung vị quá 50% thì không mang nhãn (`NGUONG_LOAI_PCT`, lib/deals-chi-tiet.ts).
 */
export const OFFER_DEAL_MAX_PCT = 50;
/** Rẻ hơn trung vị quá ngưỡng này → «Cần xác minh»: vẫn hiện, đứng cuối (`NGHI_NGO_PCT`, cột `can_xac_minh`). */
export const OFFER_DEAL_SUSPECT_PCT = 35;
/** «+N tin tương tự»: số tin cùng nhóm gom liệt kê trong thẻ; còn lại ghi «và M tin khác». */
export const OFFER_SIMILAR_MAX = 10;

/** Một tin khác trong nhóm gom (cùng người bán, dự án, loại tin, số phòng ngủ, m² làm tròn). */
export type OfferSimilar = { offerId: string; priceVnd: number; areaM2: number | null; firstSeenDays: number };

/** Lý do «Giá tốt» của một tin: so với bao nhiêu căn của dự án nào, thấp hơn trung vị bao nhiêu. */
export type OfferDeal = {
  /** Số căn của nhóm so sánh. */
  n: number;
  projectName: string;
  /** Thấp hơn trung vị, phần trăm dương. */
  belowMedianPct: number;
  /** Rẻ hơn trung vị quá 35%: «Cần xác minh». */
  suspect: boolean;
  /** Trung vị của nhóm theo thước (giá/m² hay giá tháng). */
  median: number;
  metric: "gia-m2" | "gia-thang-pn";
  /** Tin khác cùng nhóm gom; chỉ có ở chế độ «Chỉ căn giá tốt». */
  similar: OfferSimilar[];
  /** Tổng số tin khác trong nhóm gom (có thể lớn hơn `similar.length`). */
  similarCount: number;
};

export type OfferFilters = {
  kind: typeof KIND.sale | typeof KIND.rent_lt;
  wards: string[];
  types: string[];
  priceMin: number | null;
  priceMax: number | null;
  areaMin: number | null;
  areaMax: number | null;
  bedroomsMin: number | null;
  hasPhone: boolean;
  /** «Chỉ căn giá tốt» (`?deal=1`). */
  deal: boolean;
  /** «Ẩn tin cần xác minh» (`?hide_suspect=1`); chỉ có tác dụng khi `deal`. */
  hideSuspect: boolean;
  /**
   * Mã nút dự án đã chọn (`?project=<id>,<id>`, CG14). Chỉ lọc khi `deal` bật; chế độ thường bỏ qua nhưng vẫn đọc để bật lại giá
   * tốt thì lọc áp lại (AC-4).
   */
  projects: string[];
  sort: OfferSort;
  limit: number;
  offset: number;
};

/** Dải diện tích suy ra (GC2/GC3) của tin S03 thiếu m²: p10–p90 tin có số cùng trục, toà hay phân khu × số phòng ngủ. */
export type OfferAreaBand = { low: number; high: number; muc: "truc" | "toa" | "phan_khu" };

export type PublicOffer = {
  offerId: string;
  kind: string;
  propertyType: string;
  priceVnd: number;
  /** null khi tin chỉ có dải suy ra (GC3) — không bao giờ đổi thành 0. */
  areaM2: number | null;
  /** Dải diện tích suy ra; null/vắng khi tin có m² hay không có dải. */
  areaBand?: OfferAreaBand | null;
  pricePerm2: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  /** Số tầng; giá trị phi lý về null. */
  stories: number | null;
  /** Mặt tiền, mét; giá trị phi lý về null. */
  frontageLength: number | null;
  ward: { id: string; name: string };
  street: string | null;
  sellerName: string | null;
  sellerManyNames: boolean;
  hasPhone: boolean;
  /** Số chưa xác minh: suy ra từ tin khác cùng tài khoản, hoặc thiếu bằng chứng trực tiếp. */
  phoneInferred: boolean;
  /** Tin chưa đối chiếu nguồn: cờ thay cho mã nguồn, mã nguồn không rời máy chủ. */
  unverified: boolean;
  updatedAt: string;
  /** Số ngày từ lần đầu hệ thống thấy tin, theo ngày VN. Không phải ngày đăng gốc. */
  firstSeenDays: number;
  /** Nhãn «Giá tốt» cấp dự án; null khi tin không mang nhãn hoặc DB chưa có bảng hạng. */
  deal?: OfferDeal | null;
  /**
   * Tên dự án của tin (AC-11): tên nút của dòng hạng cấp dự án, mọi nhãn; null khi tin không có dòng đó hay nút không tên. Chỉ có
   * trên trang Invest (chỗ gọi có bảng hạng), không có trong API danh sách.
   */
  projectName?: string | null;
  /** Slug trang dự án (DA13) khi dự án của tin có hồ sơ công khai; null thì tên dự án là chữ thường. */
  projectSlug?: string | null;
  /** Đường tới trang dự án, theo thị trường của dự án: `/vn/hanoi/projects/<slug>`. */
  projectHref?: string | null;
  /**
   * Tên đầy đủ của thị trường (tổ tiên `region_type = market` của khu tin) khi tin gắn dưới cấp thị trường (VT0); null khi tin gắn ở
   * chính thị trường hay khu không có thị trường tổ tiên. Chỉ có trên trang Invest, không có trong API danh sách.
   */
  marketName?: string | null;
};

/**
 * Câu hạng giá trên Trang tin (HG1): dòng duy nhất của bảng hạng cho tin (cấp do pipeline/sql/422 chọn). `pct` là mức dưới trung
 * vị đã làm tròn một chữ số (dương = thấp hơn, âm = cao hơn); `groupName` là tên dự án (cấp dự án) hay tên phường (cấp phường).
 */
export type OfferRank = { cap: "du_an" | "phuong"; n: number; groupName: string; pct: number };
/** Trần lệch so với trung vị: quá mức này (hai chiều) không hiện câu — cùng trần 50% của nhãn «Giá tốt» (CG7). */
export const OFFER_RANK_MAX_PCT = OFFER_DEAL_MAX_PCT;
/** Nhãn ô chữ toà của tin (`block_raw`, RESO `BuildingName`) trên Trang tin — chữ người đăng viết, chưa đối chiếu Danh bạ (VT0). */
export const OFFER_BLOCK_LABEL = "Toà · theo tin đăng";

/** Nhãn ô chữ phân khu, cụm đọc từ bài (`subdivision_name_post`, RESO `SubdivisionName`) — chưa đối chiếu Danh bạ (PL37). */
export const OFFER_SUBZONE_LABEL = "Phân khu · theo tin đăng";

/** TS1: bốn dòng Thông số đọc từ trường người đăng điền trong tin (`floor_raw`, `direction_faces`, `furnished`, `documents_available`). */
export const OFFER_FLOOR_LABEL = "Tầng · theo tin đăng";
export const OFFER_DIRECTION_LABEL = "Hướng · theo tin đăng";
export const OFFER_FURNISHED_LABEL = "Nội thất · theo tin đăng";
export const OFFER_DOCUMENTS_LABEL = "Pháp lý · theo tin đăng";

/** Tên thị trường dạng ngắn cho dòng vị trí của thẻ: bỏ tiền tố hành chính «Thành phố »/«Tỉnh ». */
export const marketShortName = (name: string): string => name.replace(/^(Thành phố|Tỉnh)\s+/u, "");

export type OfferWard = { id: string; name: string; n: number };

/** Một lựa chọn của bộ lọc «Dự án» (CG14): mã nút, tên, số tin giá tốt trước gom. Chỉ ba trường này xuống trình duyệt (AC-7). */
export type OfferDealProject = { id: string; name: string; n: number };

/** Chữ của bộ lọc «Dự án» (CG14) — một chỗ, để test và probe so chuỗi. */
export const OFFER_PROJECT_LABEL = "Dự án";
/** Tên thay khi mã dự án trên URL không có nút có tên (AC-5): không bao giờ chuỗi rỗng hay «undefined». */
export const OFFER_PROJECT_FALLBACK = "dự án đã chọn";
export const OFFER_PROJECT_ALL = "Xem mọi dự án";
export const offerProjectCountText = (n: number): string => `${fmtInt(n)} căn giá tốt`;

/**
 * Độ tin cậy của phép so giá tốt (CG14 AC-6, Hỏi-2): theo số căn của nhóm so cấp dự án (`n` của dòng hạng). Dưới 10 căn không có
 * nhãn giá tốt (luật 09/11), nên không có mức. Ngưỡng và chữ một chỗ để thẻ, Trang tin, test và probe so cùng chuỗi.
 */
export const OFFER_DEAL_CONFIDENCE = [
  { min: 50, label: "cao" },
  { min: 20, label: "trung bình" },
  { min: 10, label: "thấp" },
] as const;
export type OfferDealConfidence = (typeof OFFER_DEAL_CONFIDENCE)[number]["label"];
/** Vế cuối dòng lý do, ví dụ «độ tin cậy cao». */
export const offerDealConfidenceText = (label: OfferDealConfidence): string => `độ tin cậy ${label}`;

/**
 * Tiêu đề trạng thái trống khi lọc dự án mà không còn căn giá tốt (AC-5): một dự án ghi tên (danh sách lựa chọn trước, rồi tên
 * nút), nhiều dự án ghi «các dự án đã chọn», không tên ghi «dự án đã chọn».
 */
export function dealProjectEmptyTitle(ids: string[], names: Record<string, string>): string {
  if (ids.length > 1) return "Chưa có căn giá tốt ở các dự án đã chọn";
  const ten = names[ids[0] ?? ""]?.trim();
  return `Chưa có căn giá tốt ở ${ten || OFFER_PROJECT_FALLBACK}`;
}

// Số quá cỡ (kể cả gõ nhầm thêm số 0) bỏ qua như chữ: Postgres báo lỗi nếu vượt kiểu cột, cả trang đổ theo.
const positive = (v: string | null, max = Number.MAX_SAFE_INTEGER): number | null => {
  const n = Number(v);
  return v !== null && v !== "" && Number.isFinite(n) && n > 0 && n <= max ? n : null;
};
/** Số nguyên từ 1 trở lên, số lẻ làm tròn xuống; dưới 1 bỏ qua, nên `page=0.5` không thành OFFSET âm. */
const whole = (v: string | null, max?: number): number | null => {
  const n = positive(v, max);
  return n !== null && n >= 1 ? Math.floor(n) : null;
};
const INT4_MAX = 2_147_483_647;
const list = (v: string | null): string[] => (v ? v.split(",").map((x) => x.trim()).filter(Boolean) : []);
/** Mã nút dự án: số nguyên dương viết thường (không «0», dấu, phần lẻ); bỏ trùng, giữ thứ tự gõ. */
const PROJECT_ID = /^[1-9]\d*$/;
const projectIds = (v: string | null): string[] => [...new Set(list(v).filter((x) => PROJECT_ID.test(x)))];

/** Đọc bộ lọc từ query string. Giá trị sai bỏ qua; `limit`, `offset` luôn nằm trong trần. */
export function parseOfferFilters(q: URLSearchParams): OfferFilters {
  const sort = q.get("sort") as OfferSort | null;
  const limit = whole(q.get("limit")) ?? OFFERS_PAGE_SIZE;
  const page = whole(q.get("page")) ?? 1;
  const offset = q.has("offset") ? (whole(q.get("offset")) ?? 0) : (page - 1) * OFFERS_PAGE_SIZE;
  const deal = q.get("deal") === "1";
  const types = new Set<string>(Object.values(PROPERTY_TYPE).filter((t) => t !== PROPERTY_TYPE.unknown));
  return {
    kind: q.get("kind") === KIND.rent_lt ? KIND.rent_lt : KIND.sale,
    wards: list(q.get("ward") ?? q.get("area")),
    types: list(q.get("type")).filter((t) => types.has(t)),
    priceMin: whole(q.get("price_min")),
    priceMax: whole(q.get("price_max")),
    areaMin: positive(q.get("area_min")),
    areaMax: positive(q.get("area_max")),
    bedroomsMin: whole(q.get("bedrooms"), INT4_MAX),
    hasPhone: q.get("has_phone") === "1",
    deal,
    hideSuspect: deal && q.get("hide_suspect") === "1",
    projects: projectIds(q.get("project")),
    // «Giá tốt nhất» chỉ có nghĩa trong chế độ giá tốt; bật chế độ mà không chọn kiểu sắp thì đó là mặc định.
    sort: sort && OFFER_SORTS.includes(sort) && (sort !== "best-deal" || deal) ? sort : deal ? "best-deal" : "newest",
    limit: Math.min(OFFERS_MAX_LIMIT, limit),
    offset: Math.min(OFFERS_MAX_OFFSET, offset),
  };
}
