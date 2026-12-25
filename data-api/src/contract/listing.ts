/**
 * Listing (tin rao: bán, thuê dài hạn, thuê ngắn hạn) — danh sách khoá DUY NHẤT của phần tử `/v1/listings` (PB2,
 * `_acceptance/data-api-hop-dong-reso-dd-2-1`). Route dựng phần tử từ đây, `/openapi.json` sinh schema từ đây, test so mọi
 * khoá trả về với đây.
 *
 * Một Listing của VNRE = một bản ghi của resource `Property` trong RESO Data Dictionary 2.1 (RESO gọi tin rao là
 * Property; danh bạ nhà của VNRE là `/v1/properties`, khác nghĩa). Thêm khoá: tra DD 2.1 trước; không có tương đương mới
 * là extension, và extension phải có mục `api_extensions.listing` trong `pipeline/mappings.yaml`.
 */

export type KhoaListing = {
  key: string;
  resource: "Property" | "extension";
  ddField?: string;
  type: "string" | "integer" | "number" | "object" | "array";
  /** Lookup DD mà giá trị là StandardName. */
  lookup?: string;
  why: string;
};

export const LISTING_KEYS: readonly KhoaListing[] = [
  { key: "listingKey", resource: "Property", ddField: "ListingKey", type: "string", why: "khoá mờ: offer_id (băm sẵn) hoặc HMAC có khoá trên S01|id" },
  { key: "kind", resource: "extension", type: "string", why: "loại tin sale · rent_lt · rent_st — bộ lọc chính" },
  { key: "originatingSystemName", resource: "Property", ddField: "OriginatingSystemName", type: "string", why: "mã nguồn S0x; giá trị khác mẫu S + hai chữ số trả null" },
  { key: "propertyType", resource: "Property", ddField: "PropertyType", type: "string", lookup: "PropertyType", why: "nhóm loại hình theo RESO, vd Residential, Residential Lease, Land; null khi chưa biết loại hoặc RESO không có nhóm tương ứng" },
  { key: "propertySubType", resource: "Property", ddField: "PropertySubType", type: "string", lookup: "PropertySubType", why: "loại hình chi tiết theo RESO, vd Condominium; riêng Room là giá trị của VNRE, không có trong RESO; tin đất luôn null, đọc propertyType = Land; null khi không xác định được" },
  { key: "listPrice", resource: "Property", ddField: "ListPrice", type: "number", why: "giá bán (VND)" },
  { key: "leaseAmount", resource: "Property", ddField: "LeaseAmount", type: "number", why: "giá thuê (VND) theo leaseAmountFrequency" },
  { key: "leaseAmountFrequency", resource: "Property", ddField: "LeaseAmountFrequency", type: "string", lookup: "FeeFrequency", why: "Monthly cho thuê dài hạn, Daily cho thuê ngắn hạn" },
  { key: "livingArea", resource: "Property", ddField: "LivingArea", type: "number", why: "diện tích sử dụng" },
  { key: "livingAreaUnits", resource: "Property", ddField: "LivingAreaUnits", type: "string", lookup: "AreaUnits", why: "Square Meters khi có diện tích" },
  { key: "salePricePerArea", resource: "Property", ddField: "SalePricePerArea", type: "number", why: "giá/m² tin bán" },
  { key: "leasePricePerArea", resource: "Property", ddField: "LeasePricePerArea", type: "number", why: "giá/m² tin thuê dài hạn" },
  { key: "pricePerAreaUnit", resource: "Property", ddField: "PricePerAreaUnit", type: "string", lookup: "AreaUnits", why: "Square Meters khi có giá/m²" },
  { key: "bedroomsTotal", resource: "Property", ddField: "BedroomsTotal", type: "integer", why: "số phòng ngủ" },
  { key: "bathroomsTotalInteger", resource: "Property", ddField: "BathroomsTotalInteger", type: "integer", why: "số WC (ngắn hạn: làm tròn lên)" },
  { key: "city", resource: "Property", ddField: "City", type: "string", why: "tên phường/xã" },
  { key: "mlsAreaMinor", resource: "Property", ddField: "MLSAreaMinor", type: "string", why: "mã phường của cây khu vực" },
  { key: "mlsAreaMajor", resource: "Property", ddField: "MLSAreaMajor", type: "string", why: "mã thị trường của cây khu vực" },
  { key: "latitude", resource: "Property", ddField: "Latitude", type: "number", why: "vĩ độ" },
  { key: "longitude", resource: "Property", ddField: "Longitude", type: "number", why: "kinh độ" },
  // API1 (data-api-truong-vi-tri): sáu trường vị trí, ddField khớp `dd` của pipeline/mappings.yaml.
  { key: "buildingName", resource: "Property", ddField: "BuildingName", type: "string", why: "chữ toà trên tin (block_raw); null khi tin không nêu hoặc lược đồ không có cột" },
  { key: "unitFloorLocation", resource: "Property", ddField: "UnitFloorLocation", type: "string", why: "chữ tầng của căn trên tin (floor_raw)" },
  { key: "streetName", resource: "Property", ddField: "StreetName", type: "string", why: "tên đường trên tin, đã bỏ số nhà và số ngõ (chữ «Ngõ», «Hẻm» còn); null khi tin không nêu hay ô chỉ có số" },
  { key: "stories", resource: "Property", ddField: "Stories", type: "integer", why: "số tầng của nhà (stories)" },
  { key: "frontageLength", resource: "Property", ddField: "FrontageLength", type: "number", why: "mặt tiền, mét (frontage_length)" },
  // Câu nối CG7: nút cấp du_an của bảng hạng giá → asset_nodes.name.
  { key: "subdivisionName", resource: "Property", ddField: "SubdivisionName", type: "string", why: "tên dự án của tin; null khi không có" },
  { key: "onMarketTimestamp", resource: "Property", ddField: "OnMarketTimestamp", type: "string", why: "lần đầu thấy tin" },
  { key: "media", resource: "Property", ddField: "Media", type: "array", why: "ảnh kho riêng đọc từ bảng ánh xạ kho riêng (URL = gốc thùng công khai + tên tệp), không bao giờ URL ảnh của nguồn; null khi tin không có ảnh kho riêng, hoặc kho riêng chưa bật" },
  { key: "lastSeenTimestamp", resource: "extension", type: "string", why: "lần cuối thấy tin — không cùng nghĩa ModificationTimestamp" },
  { key: "confidence", resource: "extension", type: "string", why: "độ tin của tin (high · medium · low)" },
  { key: "repostCount", resource: "extension", type: "integer", why: "số lần đăng lại" },
  { key: "listingTitle", resource: "extension", type: "string", why: "tên listing thuê ngắn hạn" },
  { key: "spaceType", resource: "extension", type: "string", why: "nguyên căn / phòng riêng / phòng chung — không dùng roomType (trùng RoomType của DD)" },
  { key: "accommodates", resource: "extension", type: "integer", why: "số khách tối đa" },
  { key: "minimumNights", resource: "extension", type: "integer", why: "số đêm tối thiểu" },
  { key: "reviewCount", resource: "extension", type: "integer", why: "số đánh giá" },
  { key: "occupancyRate", resource: "extension", type: "number", why: "tỉ lệ đêm không trống (%) trên lịch" },
  { key: "averageDailyRevenue", resource: "extension", type: "number", why: "giá trung bình mỗi đêm đã đặt" },
  { key: "belowMedianPct", resource: "extension", type: "number", why: "% thấp hơn trung vị nhóm so sánh (căn giá tốt)" },
  { key: "comparableMedianPricePerArea", resource: "extension", type: "number", why: "trung vị giá/m² của nhóm so sánh" },
  { key: "priceRank", resource: "extension", type: "object", why: "khối hạng giá (cấp, nút, n, trung vị, p20, hạng %, nhãn…) khi có bảng hạng" },
];

export const LISTING_KEY_NAMES = LISTING_KEYS.map((k) => k.key);

/** Khoá của một phần tử ảnh trong `media` (PB4) — tra DD 2.1 resource `Media`: MediaKey, Order, MediaURL, MediaCategory,
 *  ImageWidth, ImageHeight. `MediaType` không trả: webp chỉ có trong DD 2.2 bản nháp. */
export const MEDIA_KEYS = ["mediaKey", "order", "mediaUrl", "mediaCategory", "imageWidth", "imageHeight"] as const;
const MEDIA_SCHEMA: Record<(typeof MEDIA_KEYS)[number], { type: string[]; description: string }> = {
  mediaKey: { type: ["string", "null"], description: "MediaKey — khoá mờ của ảnh công khai" },
  order: { type: ["integer", "null"], description: "Order — thứ tự ảnh trong tin" },
  mediaUrl: { type: ["string"], description: "MediaURL — gốc thùng công khai + tên tệp; không bao giờ URL của nguồn" },
  mediaCategory: { type: ["string"], description: "MediaCategory — luôn Photo" },
  imageWidth: { type: ["integer", "null"], description: "ImageWidth — cỡ ảnh thu nhỏ" },
  imageHeight: { type: ["integer", "null"], description: "ImageHeight — cỡ ảnh thu nhỏ" },
};

/**
 * Khối liên hệ người bán `listAgent` (PB18, ROADMAP §3 mục 65 câu 6–9) — khoá TUỲ CHỌN của Listing: chỉ có khi khoá khách có lớp
 * L3 và còn hạn mức tin có liên hệ hôm nay; vắng hẳn ở mọi trường hợp khác (không `null`). RESO DD 2.1: `Property.ListAgent` dẫn
 * sang resource `Member` — MemberFullName, MemberPreferredPhone; `phoneBasis` là extension (`api_extensions.listing` trong
 * `pipeline/mappings.yaml`). Không bao giờ: ngày sinh, giới tính, mã tài khoản nhắn tin (rào mục 65).
 */
export const LISTING_OPTIONAL_KEYS: readonly KhoaListing[] = [
  { key: "listAgent", resource: "Property", ddField: "ListAgent", type: "object", why: "liên hệ người bán (Member) — chỉ khoá lớp L3, trong hạn mức tin có liên hệ mỗi ngày" },
];
export const LIST_AGENT_KEYS = ["memberFullName", "memberPreferredPhone", "phoneBasis"] as const;
export const PHONE_BASIS = ["posted", "linked"] as const;
const LIST_AGENT_SCHEMA: Record<(typeof LIST_AGENT_KEYS)[number], { type: string[]; description: string; enum?: readonly (string | null)[] }> = {
  memberFullName: { type: ["string", "null"], description: "Member.MemberFullName — tên người đăng tin" },
  memberPreferredPhone: { type: ["string", "null"], description: "Member.MemberPreferredPhone — SĐT E.164 (+84…); null khi số nguồn không đúng khuôn" },
  phoneBasis: { type: ["string", "null"], enum: [...PHONE_BASIS, null], description: "extension — posted: số in trên chính tin; linked: số ghép từ tin khác của cùng người" },
};

/** Khoá của khối priceRank (giữ nguyên các khoá con của khối rank cũ). */
export const PRICE_RANK_KEYS = ["level", "node", "n", "median", "p20", "percentile", "label", "needsVerification", "metric", "bedroomsGroup", "reason"] as const;

type LoaiHinh = { propertyType: string | null; propertySubType: string | null };
const TRONG: LoaiHinh = { propertyType: null, propertySubType: null };

/** Bảng loại hình design §3: loại nội bộ → [PropertyType bán, PropertyType thuê dài hạn, PropertySubType bán, SubType thuê]
 *  (StandardName DD 2.1; null = ô không có loại chuẩn). unknown, null, giá trị lạ: «chưa biết» không gửi ra API. */
const BANG_LOAI_HINH: Readonly<Record<string, readonly [string | null, string | null, string | null, string | null]>> = {
  apartment: ["Residential", "Residential Lease", "Condominium", "Condominium"],
  house: ["Residential", "Residential Lease", null, null], // Townhouse / Single Family Residence chưa phân biệt (khung §7, Q7)
  land: ["Land", "Land", null, null], // DD không có loại con nào cho đất ở, đất nền: đọc ở nhóm Land
  commercial: ["Commercial Sale", "Commercial Lease", null, null],
  room: ["Residential", "Residential Lease", "Room", "Room"], // Room: giá trị local, đã khai từ migration 025; sale × room thêm sau Cổng 1 (sổ d-20261127T095403Z-30)
};

export function loaiHinh(kind: string, loai: string | null): LoaiHinh {
  if (kind === "rent_st") return { propertyType: "Residential Lease", propertySubType: null };
  const o = loai ? BANG_LOAI_HINH[loai] : undefined;
  if (!o) return TRONG;
  const thue = kind === "rent_lt";
  return { propertyType: thue ? o[1] : o[0], propertySubType: thue ? o[3] : o[2] };
}

/** Schema JSON (OpenAPI) của phần tử Listing. */
export function schemaListing() {
  return {
    type: "object",
    required: LISTING_KEY_NAMES,
    properties: Object.fromEntries(
      LISTING_KEYS.map((k) => [
        k.key,
        k.key === "media"
          ? { type: [k.type, "null"], description: k.why, items: { type: "object", required: [...MEDIA_KEYS], properties: MEDIA_SCHEMA } }
          : { type: [k.type, "null"], description: k.why },
      ]).concat(
        LISTING_OPTIONAL_KEYS.map((k) => [
          k.key,
          { type: [k.type], description: k.why, required: [...LIST_AGENT_KEYS], properties: LIST_AGENT_SCHEMA },
        ]),
      ),
    ),
  };
}
