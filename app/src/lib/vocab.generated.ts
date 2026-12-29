// MÁY SINH từ pipeline/mappings.yaml — sửa sổ rồi chạy node pipeline/vocab.mjs --write
// Sổ từ vựng một nguồn (PL6) — hằng cho app/.

export const VOCAB = {
  kind: ["sale", "rent_lt"],
  property_type: ["apartment", "house", "land", "room", "commercial", "unknown"],
  confidence: ["high", "medium", "low"],
  price_tier: ["P0", "P1", "P2"],
  enrich_field: ["property_type", "bedrooms", "bathrooms", "street_raw", "block_raw"],
  assertion_field: ["property_type", "bedrooms", "bathrooms", "street_raw", "block_raw", "offer_status", "street_number", "unit_number", "frontage_length", "lot_size_dimensions", "stories", "latitude", "longitude", "builder_name", "area_id", "floor_raw", "floor_band", "project_node_id", "subzone_node_id", "living_area", "building_area_total", "direction_faces", "lot_size_area", "universal_property_id", "universal_property_sub_id", "furnished", "documents_available", "view", "unparsed_address", "number_of_units_total", "number_of_buildings_total", "development_status", "building_id", "short_term_rental_allowed_yn", "lease_restrictions_yn", "certificate_of_occupancy_yn", "parcel_number", "zoning", "common_interest", "association_name", "project_scale", "sales_status", "handover_date", "construction_start_date", "land_use_term", "land_use_expiration_date", "delivery_standard", "building_coverage_ratio"],
  evidence_tier: ["fact", "observed", "inferred"],
  assertion_method: ["hitl", "source_field", "parser", "e1_rule", "e2_llm", "legacy", "registry_inherit"],
  living_area_source: ["estimated"],
  registry_status: ["active", "merged", "split", "retired"],
  alias_kind: ["tai_khoan_nguon", "sdt_bam", "ten", "sdt", "ma_nguon"],
  catalog_tier: ["xac_minh", "suy_ra_manh", "mot_loi_khai"],
  registry_event_kind: ["gop", "tach", "nghi"],
  party_role: ["nguoi_dang"],
  contact_kind: ["sdt", "chat_profile"],
  contact_rule: ["so_tren_tin", "so_trong_bai", "s03_ho_so_theo_tai_khoan"],
  listing_intent: ["offer", "inquiry", "not_listing", "unknown"],
  offer_status: ["active", "active_under_contract", "closed", "withdrawn", "unknown"],
  change_type: ["new_listing", "price_change", "withdrawn", "back_on_market", "active_under_contract", "closed"],
  data_level: ["B0", "B1", "B2", "B3", "B4", "B5"],
  capability_level: ["N0", "N1", "N2", "N3", "N4"],
  furnished: ["furnished", "partially", "unfurnished", "negotiable"],
  direction_faces: ["east", "west", "south", "north", "northeast", "southeast", "northwest", "southwest"],
  furnished_level: ["noi_that_cao_cap", "noi_that_day_du", "hoan_thien_co_ban", "ban_giao_tho", "nha_trong"],
  documents_available: ["da_co_so", "dang_cho_so", "so_hong_rieng", "hop_dong_dat_coc", "hop_dong_mua_ban", "khong_co_so", "so_chung_vi_bang", "giay_to_viet_tay", "giay_to_khac"],
  floor_band: ["lower", "middle", "upper"],
  view: ["city", "lake", "river", "park_greenbelt", "garden", "pool", "panoramic", "other"],
  media_check_result: ["cong_khai", "giay_to", "lo_nguon", "loi_doc", "loi_model", "qua_nho"],
  rent_includes: ["management", "electricity", "water", "internet", "none", "other"],
  price_basis: ["net", "gom_phi", "chua_gom_phi"],
  project_scale: ["dai_do_thi", "khu_do_thi", "cum_toa", "toa_don"],
  sales_status: ["sap_mo_ban", "dang_mo_ban", "da_ban_het"],
  land_use_term: ["lau_dai", "co_thoi_han"],
  delivery_standard: ["tho", "co_ban", "hoan_thien", "day_du_noi_that"],
  development_status: ["proposed", "site_plan_filed", "site_plan_approved", "under_construction", "completed"],
  common_interest: ["condominium", "planned_development", "community_apartment"],
  project_documents: ["so_hong", "so_do", "hop_dong_mua_ban", "cho_so", "quyet_dinh_chu_truong", "giay_phep_xay_dung", "du_dieu_kien_ban"],
} as const;

export type VocabAxis = keyof typeof VOCAB;
export type Kind = (typeof VOCAB.kind)[number];
export type PropertyType = (typeof VOCAB.property_type)[number];
export type Confidence = (typeof VOCAB.confidence)[number];
export type PriceTier = (typeof VOCAB.price_tier)[number];
export type EnrichField = (typeof VOCAB.enrich_field)[number];
export type AssertionField = (typeof VOCAB.assertion_field)[number];
export type EvidenceTier = (typeof VOCAB.evidence_tier)[number];
export type AssertionMethod = (typeof VOCAB.assertion_method)[number];
export type LivingAreaSource = (typeof VOCAB.living_area_source)[number];
export type RegistryStatus = (typeof VOCAB.registry_status)[number];
export type AliasKind = (typeof VOCAB.alias_kind)[number];
export type CatalogTier = (typeof VOCAB.catalog_tier)[number];
export type RegistryEventKind = (typeof VOCAB.registry_event_kind)[number];
export type PartyRole = (typeof VOCAB.party_role)[number];
export type ContactKind = (typeof VOCAB.contact_kind)[number];
export type ContactRule = (typeof VOCAB.contact_rule)[number];
export type ListingIntent = (typeof VOCAB.listing_intent)[number];
export type OfferStatus = (typeof VOCAB.offer_status)[number];
export type ChangeType = (typeof VOCAB.change_type)[number];
export type DataLevel = (typeof VOCAB.data_level)[number];
export type CapabilityLevel = (typeof VOCAB.capability_level)[number];
export type Furnished = (typeof VOCAB.furnished)[number];
export type DirectionFaces = (typeof VOCAB.direction_faces)[number];
export type FurnishedLevel = (typeof VOCAB.furnished_level)[number];
export type DocumentsAvailable = (typeof VOCAB.documents_available)[number];
export type FloorBand = (typeof VOCAB.floor_band)[number];
export type View = (typeof VOCAB.view)[number];
export type MediaCheckResult = (typeof VOCAB.media_check_result)[number];
export type RentIncludes = (typeof VOCAB.rent_includes)[number];
export type PriceBasis = (typeof VOCAB.price_basis)[number];
export type ProjectScale = (typeof VOCAB.project_scale)[number];
export type SalesStatus = (typeof VOCAB.sales_status)[number];
export type LandUseTerm = (typeof VOCAB.land_use_term)[number];
export type DeliveryStandard = (typeof VOCAB.delivery_standard)[number];
export type DevelopmentStatus = (typeof VOCAB.development_status)[number];
export type CommonInterest = (typeof VOCAB.common_interest)[number];
export type ProjectDocuments = (typeof VOCAB.project_documents)[number];

export const KIND = { sale: "sale", rent_lt: "rent_lt" } as const;
export const PROPERTY_TYPE = { apartment: "apartment", house: "house", land: "land", room: "room", commercial: "commercial", unknown: "unknown" } as const;
export const CONFIDENCE = { high: "high", medium: "medium", low: "low" } as const;
export const PRICE_TIER = { P0: "P0", P1: "P1", P2: "P2" } as const;
export const ENRICH_FIELD = { property_type: "property_type", bedrooms: "bedrooms", bathrooms: "bathrooms", street_raw: "street_raw", block_raw: "block_raw" } as const;
export const ASSERTION_FIELD = { property_type: "property_type", bedrooms: "bedrooms", bathrooms: "bathrooms", street_raw: "street_raw", block_raw: "block_raw", offer_status: "offer_status", street_number: "street_number", unit_number: "unit_number", frontage_length: "frontage_length", lot_size_dimensions: "lot_size_dimensions", stories: "stories", latitude: "latitude", longitude: "longitude", builder_name: "builder_name", area_id: "area_id", floor_raw: "floor_raw", floor_band: "floor_band", project_node_id: "project_node_id", subzone_node_id: "subzone_node_id", living_area: "living_area", building_area_total: "building_area_total", direction_faces: "direction_faces", lot_size_area: "lot_size_area", universal_property_id: "universal_property_id", universal_property_sub_id: "universal_property_sub_id", furnished: "furnished", documents_available: "documents_available", view: "view", unparsed_address: "unparsed_address", number_of_units_total: "number_of_units_total", number_of_buildings_total: "number_of_buildings_total", development_status: "development_status", building_id: "building_id", short_term_rental_allowed_yn: "short_term_rental_allowed_yn", lease_restrictions_yn: "lease_restrictions_yn", certificate_of_occupancy_yn: "certificate_of_occupancy_yn", parcel_number: "parcel_number", zoning: "zoning", common_interest: "common_interest", association_name: "association_name", project_scale: "project_scale", sales_status: "sales_status", handover_date: "handover_date", construction_start_date: "construction_start_date", land_use_term: "land_use_term", land_use_expiration_date: "land_use_expiration_date", delivery_standard: "delivery_standard", building_coverage_ratio: "building_coverage_ratio" } as const;
export const EVIDENCE_TIER = { fact: "fact", observed: "observed", inferred: "inferred" } as const;
export const ASSERTION_METHOD = { hitl: "hitl", source_field: "source_field", parser: "parser", e1_rule: "e1_rule", e2_llm: "e2_llm", legacy: "legacy", registry_inherit: "registry_inherit" } as const;
export const LIVING_AREA_SOURCE = { estimated: "estimated" } as const;
export const REGISTRY_STATUS = { active: "active", merged: "merged", split: "split", retired: "retired" } as const;
export const ALIAS_KIND = { tai_khoan_nguon: "tai_khoan_nguon", sdt_bam: "sdt_bam", ten: "ten", sdt: "sdt", ma_nguon: "ma_nguon" } as const;
export const CATALOG_TIER = { xac_minh: "xac_minh", suy_ra_manh: "suy_ra_manh", mot_loi_khai: "mot_loi_khai" } as const;
export const REGISTRY_EVENT_KIND = { gop: "gop", tach: "tach", nghi: "nghi" } as const;
export const PARTY_ROLE = { nguoi_dang: "nguoi_dang" } as const;
export const CONTACT_KIND = { sdt: "sdt", chat_profile: "chat_profile" } as const;
export const CONTACT_RULE = { so_tren_tin: "so_tren_tin", so_trong_bai: "so_trong_bai", s03_ho_so_theo_tai_khoan: "s03_ho_so_theo_tai_khoan" } as const;
export const LISTING_INTENT = { offer: "offer", inquiry: "inquiry", not_listing: "not_listing", unknown: "unknown" } as const;
export const OFFER_STATUS = { active: "active", active_under_contract: "active_under_contract", closed: "closed", withdrawn: "withdrawn", unknown: "unknown" } as const;
export const CHANGE_TYPE = { new_listing: "new_listing", price_change: "price_change", withdrawn: "withdrawn", back_on_market: "back_on_market", active_under_contract: "active_under_contract", closed: "closed" } as const;
export const DATA_LEVEL = { B0: "B0", B1: "B1", B2: "B2", B3: "B3", B4: "B4", B5: "B5" } as const;
export const CAPABILITY_LEVEL = { N0: "N0", N1: "N1", N2: "N2", N3: "N3", N4: "N4" } as const;
export const FURNISHED = { furnished: "furnished", partially: "partially", unfurnished: "unfurnished", negotiable: "negotiable" } as const;
export const DIRECTION_FACES = { east: "east", west: "west", south: "south", north: "north", northeast: "northeast", southeast: "southeast", northwest: "northwest", southwest: "southwest" } as const;
export const FURNISHED_LEVEL = { noi_that_cao_cap: "noi_that_cao_cap", noi_that_day_du: "noi_that_day_du", hoan_thien_co_ban: "hoan_thien_co_ban", ban_giao_tho: "ban_giao_tho", nha_trong: "nha_trong" } as const;
export const DOCUMENTS_AVAILABLE = { da_co_so: "da_co_so", dang_cho_so: "dang_cho_so", so_hong_rieng: "so_hong_rieng", hop_dong_dat_coc: "hop_dong_dat_coc", hop_dong_mua_ban: "hop_dong_mua_ban", khong_co_so: "khong_co_so", so_chung_vi_bang: "so_chung_vi_bang", giay_to_viet_tay: "giay_to_viet_tay", giay_to_khac: "giay_to_khac" } as const;
export const FLOOR_BAND = { lower: "lower", middle: "middle", upper: "upper" } as const;
export const VIEW = { city: "city", lake: "lake", river: "river", park_greenbelt: "park_greenbelt", garden: "garden", pool: "pool", panoramic: "panoramic", other: "other" } as const;
export const MEDIA_CHECK_RESULT = { cong_khai: "cong_khai", giay_to: "giay_to", lo_nguon: "lo_nguon", loi_doc: "loi_doc", loi_model: "loi_model", qua_nho: "qua_nho" } as const;
export const RENT_INCLUDES = { management: "management", electricity: "electricity", water: "water", internet: "internet", none: "none", other: "other" } as const;
export const PRICE_BASIS = { net: "net", gom_phi: "gom_phi", chua_gom_phi: "chua_gom_phi" } as const;
export const PROJECT_SCALE = { dai_do_thi: "dai_do_thi", khu_do_thi: "khu_do_thi", cum_toa: "cum_toa", toa_don: "toa_don" } as const;
export const SALES_STATUS = { sap_mo_ban: "sap_mo_ban", dang_mo_ban: "dang_mo_ban", da_ban_het: "da_ban_het" } as const;
export const LAND_USE_TERM = { lau_dai: "lau_dai", co_thoi_han: "co_thoi_han" } as const;
export const DELIVERY_STANDARD = { tho: "tho", co_ban: "co_ban", hoan_thien: "hoan_thien", day_du_noi_that: "day_du_noi_that" } as const;
export const DEVELOPMENT_STATUS = { proposed: "proposed", site_plan_filed: "site_plan_filed", site_plan_approved: "site_plan_approved", under_construction: "under_construction", completed: "completed" } as const;
export const COMMON_INTEREST = { condominium: "condominium", planned_development: "planned_development", community_apartment: "community_apartment" } as const;
export const PROJECT_DOCUMENTS = { so_hong: "so_hong", so_do: "so_do", hop_dong_mua_ban: "hop_dong_mua_ban", cho_so: "cho_so", quyet_dinh_chu_truong: "quyet_dinh_chu_truong", giay_phep_xay_dung: "giay_phep_xay_dung", du_dieu_kien_ban: "du_dieu_kien_ban" } as const;

export const CANONICAL_FIELDS = ["offer_id", "source", "kind", "price_vnd", "area_m2", "price_perm2", "bedrooms", "phuong_raw", "district_raw", "confidence", "first_seen", "last_seen", "n_reposts", "post_ids", "price_tier", "seller_name", "seller_phone", "seller_phone_inferred", "seller_phone_hash", "seller_ref", "bait_gap_pct", "listing_url", "property_type", "street_raw", "block_raw", "floor_raw", "floor_band", "project_node_id", "subzone_node_id", "living_area", "building_area_total", "lot_size_area", "direction_faces", "view", "area_id", "bathrooms", "street_number", "unit_number", "frontage_length", "lot_size_dimensions", "stories", "latitude", "longitude", "building_name_post", "subdivision_name_post", "original_list_price", "previous_list_price", "price_change_timestamp"] as const;

/** Quyền dùng của từng nguồn theo loại dữ liệu (source_rights của mappings.yaml); mảng rỗng = chưa khai, bị chặn. */
export const SOURCE_RIGHTS = [{ code: "S01", listings: ["portal", "api"], media: ["portal"], project_info: [], developer_price: [], aggregate_index: [] }, { code: "S02", listings: ["calibration"], media: [], project_info: [], developer_price: [], aggregate_index: ["calibration"] }, { code: "S03", listings: ["portal", "api"], media: ["portal", "api"], project_info: ["portal", "api"], developer_price: [], aggregate_index: [] }, { code: "S04", listings: [], media: [], project_info: ["portal", "api"], developer_price: [], aggregate_index: [] }, { code: "S05", listings: ["portal", "api"], media: ["internal"], project_info: [], developer_price: [], aggregate_index: [] }, { code: "S06", listings: ["portal", "api"], media: ["portal", "api"], project_info: ["portal", "api"], developer_price: [], aggregate_index: ["internal"] }, { code: "S07", listings: ["internal"], media: [], project_info: ["portal", "api"], developer_price: [], aggregate_index: ["internal"] }, { code: "S08", listings: ["internal"], media: [], project_info: ["portal", "api"], developer_price: ["portal", "api"], aggregate_index: [] }, { code: "S09", listings: [], media: [], project_info: ["portal", "api"], developer_price: ["portal", "api"], aggregate_index: [] }, { code: "S10", listings: [], media: [], project_info: ["internal"], developer_price: ["internal"], aggregate_index: [] }, { code: "S11", listings: [], media: [], project_info: ["portal", "api"], developer_price: [], aggregate_index: [] }, { code: "S12", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }, { code: "S13", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }, { code: "S14", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }, { code: "S15", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }, { code: "S16", listings: ["internal"], media: [], project_info: ["portal", "api"], developer_price: ["internal"], aggregate_index: [] }, { code: "S17", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }] as const;

export type SourceRightKind = Exclude<keyof (typeof SOURCE_RIGHTS)[number], "code">;
export type SourceSurface = "portal" | "api" | "calibration" | "internal";
/** Nguồn được dùng một loại dữ liệu ở một mặt. */
export function sourcesAllowed(kind: SourceRightKind, surface: SourceSurface): string[] {
  return SOURCE_RIGHTS.filter((r) => (r[kind] as readonly string[]).includes(surface)).map((r) => r.code);
}

/** Căn cứ các quyền của từng nguồn, theo thứ tự ô (luat:N = AGENTS.md, roadmap:N = ROADMAP §3, ho-so:<slug> = _acceptance). */
export const SOURCE_RIGHTS_BASIS: Record<string, readonly string[]> = { S01: ["luat:5", "ho-so:data-api-tin-hien-thi", "roadmap:84"], S02: ["luat:5"], S03: ["luat:6", "ho-so:gan-tin-len-cloud", "ho-so:danh-ba-len-cloud"], S04: ["roadmap:84"], S05: ["roadmap:84"], S06: ["luat:6", "ho-so:trang-du-an-invest", "ho-so:data-api-du-an-cho-inventory", "roadmap:27"], S07: ["roadmap:84", "luat:5", "roadmap:27"], S08: ["luat:6", "luat:5"], S09: ["luat:5", "ho-so:trang-du-an-invest", "ho-so:data-api-du-an-cho-inventory"], S10: ["roadmap:84"], S11: ["luat:5"], S12: ["roadmap:84"], S13: ["roadmap:84"], S14: ["roadmap:84"], S15: ["roadmap:84"], S16: ["roadmap:84"], S17: ["roadmap:84"] };

/** Nhãn tiếng Việt từng giá trị (label_vi của sổ). */
export const LABELS_VI = {
  kind: { sale: "Bán", rent_lt: "Cho thuê" }, // Loại tin
  property_type: { apartment: "Căn hộ", house: "Nhà riêng", land: "Đất", room: "Phòng", commercial: "Mặt bằng", unknown: "Chưa rõ" }, // Loại hình
  confidence: { high: "cao", medium: "trung bình", low: "thấp" }, // Độ tin trích xuất
  price_tier: { P0: "giá giao dịch (P0)", P1: "giá nội bộ (P1)", P2: "giá công khai (P2)" }, // Bậc giá
  enrich_field: { property_type: "Loại hình", bedrooms: "Phòng ngủ", bathrooms: "WC", street_raw: "Đường", block_raw: "Toà" }, // Trường làm giàu
  assertion_field: { property_type: "Loại hình", bedrooms: "Phòng ngủ", bathrooms: "WC", street_raw: "Đường", block_raw: "Toà", offer_status: "Trạng thái chào", street_number: "Số nhà", unit_number: "Mã căn", frontage_length: "Mặt tiền", lot_size_dimensions: "Ngang × dài", stories: "Số tầng", latitude: "Vĩ độ", longitude: "Kinh độ", builder_name: "Chủ đầu tư", area_id: "Phường", floor_raw: "Tầng", floor_band: "Dải tầng", project_node_id: "Dự án", subzone_node_id: "Phân khu", living_area: "Diện tích thông thuỷ", building_area_total: "Diện tích tim tường", direction_faces: "Hướng", lot_size_area: "Diện tích đất", universal_property_id: "Toà của tin", universal_property_sub_id: "Trục, căn của tin", furnished: "Nội thất", documents_available: "Pháp lý", view: "View", unparsed_address: "Địa chỉ đầy đủ", number_of_units_total: "Tổng số căn", number_of_buildings_total: "Tổng số toà", development_status: "Tiến độ", building_id: "Mã công trình", short_term_rental_allowed_yn: "Được cho thuê ngắn hạn", lease_restrictions_yn: "Hạn chế cho thuê", certificate_of_occupancy_yn: "Đủ điều kiện ở", parcel_number: "Số thửa đất", zoning: "Quy hoạch", common_interest: "Hình thức sở hữu", association_name: "Ban quản trị", project_scale: "Quy mô dự án", sales_status: "Tình trạng bán", handover_date: "Ngày bàn giao", construction_start_date: "Ngày khởi công", land_use_term: "Thời hạn sử dụng đất", land_use_expiration_date: "Ngày hết hạn sử dụng đất", delivery_standard: "Chuẩn bàn giao", building_coverage_ratio: "Mật độ xây dựng" }, // Trường phát biểu
  evidence_tier: { fact: "Sự thật", observed: "Quan sát có trích dẫn", inferred: "Suy luận" }, // Lớp căn cứ
  assertion_method: { hitl: "Người quyết", source_field: "Trường có cấu trúc của nguồn", parser: "Bộ đọc tin", e1_rule: "Luật E1", e2_llm: "LLM E2", legacy: "Giá trị có trước", registry_inherit: "Kế thừa từ danh bạ" }, // Phương pháp phát biểu
  living_area_source: { estimated: "Ước tính (máy suy)" }, // Nguồn diện tích
  registry_status: { active: "Đang dùng", merged: "Đã gộp", split: "Đã tách", retired: "Đã nghỉ" }, // Trạng thái danh bạ
  alias_kind: { tai_khoan_nguon: "Tài khoản tại nguồn", sdt_bam: "SĐT băm", ten: "Tên hiển thị", sdt: "SĐT số gốc", ma_nguon: "Mã tại nguồn" }, // Loại bí danh
  catalog_tier: { xac_minh: "Xác minh", suy_ra_manh: "Suy ra mạnh", mot_loi_khai: "Một lời khai" }, // Bậc dòng danh mục
  registry_event_kind: { gop: "Gộp", tach: "Tách", nghi: "Nghỉ" }, // Sự kiện danh bạ
  party_role: { nguoi_dang: "Người đăng" }, // Vai của người
  contact_kind: { sdt: "Số điện thoại", chat_profile: "Hồ sơ chat" }, // Loại liên lạc
  contact_rule: { so_tren_tin: "Số trên tin của chính người đăng", so_trong_bai: "Số trong bài khác của người đăng", s03_ho_so_theo_tai_khoan: "Hồ sơ chat theo mã tài khoản" }, // Luật liên lạc
  listing_intent: { offer: "Tin rao", inquiry: "Yêu cầu", not_listing: "Không phải tin rao", unknown: "Chưa rõ" }, // Ý định tin
  offer_status: { active: "Đang chào", active_under_contract: "Đã cọc", closed: "Đã bán", withdrawn: "Đã gỡ", unknown: "Chưa rõ" }, // Trạng thái chào
  change_type: { new_listing: "Tin mới", price_change: "Đổi giá", withdrawn: "Gỡ tin", back_on_market: "Chào lại", active_under_contract: "Đã cọc", closed: "Đã bán" }, // Loại thay đổi
  data_level: { B0: "Có lời khai", B1: "Tin", B2: "Định vị", B3: "Gắn căn", B4: "Làm giàu", B5: "Sống" }, // Bậc dữ liệu
  capability_level: { N0: "Thu được", N1: "Đọc được", N2: "Đo được", N3: "Tự động ở ngưỡng", N4: "Tự duy trì" }, // Bậc năng lực
  furnished: { furnished: "Đủ nội thất", partially: "Nội thất cơ bản", unfurnished: "Nhà trống", negotiable: "Thoả thuận" }, // Nội thất
  direction_faces: { east: "Đông", west: "Tây", south: "Nam", north: "Bắc", northeast: "Đông Bắc", southeast: "Đông Nam", northwest: "Tây Bắc", southwest: "Tây Nam" }, // Hướng
  furnished_level: { noi_that_cao_cap: "Nội thất cao cấp", noi_that_day_du: "Nội thất đầy đủ", hoan_thien_co_ban: "Hoàn thiện cơ bản", ban_giao_tho: "Bàn giao thô", nha_trong: "Nhà trống" }, // Mức nội thất
  documents_available: { da_co_so: "Đã có sổ", dang_cho_so: "Đang chờ sổ", so_hong_rieng: "Sổ hồng riêng", hop_dong_dat_coc: "Hợp đồng đặt cọc", hop_dong_mua_ban: "Hợp đồng mua bán", khong_co_so: "Không có sổ", so_chung_vi_bang: "Sổ chung / công chứng vi bằng", giay_to_viet_tay: "Giấy tờ viết tay", giay_to_khac: "Giấy tờ khác" }, // Pháp lý
  floor_band: { lower: "Tầng thấp", middle: "Tầng trung", upper: "Tầng cao" }, // Dải tầng
  view: { city: "Thành phố", lake: "Hồ", river: "Sông", park_greenbelt: "Công viên", garden: "Vườn, nội khu", pool: "Bể bơi", panoramic: "Toàn cảnh", other: "Khác" }, // View
  media_check_result: { cong_khai: "Công khai", giay_to: "Giấy tờ", lo_nguon: "Lộ dấu nguồn", loi_doc: "Lỗi đọc tệp", loi_model: "Lỗi model", qua_nho: "Ảnh quá nhỏ" }, // Kết quả kiểm ảnh
  rent_includes: { management: "Phí quản lý", electricity: "Điện", water: "Nước", internet: "Internet", none: "Không gồm gì", other: "Khác" }, // Phí đã gồm
  price_basis: { net: "Thu về (NET)", gom_phi: "Đã gồm phí", chua_gom_phi: "Chưa gồm phí" }, // Cơ sở giá
  project_scale: { dai_do_thi: "Đại đô thị", khu_do_thi: "Khu đô thị", cum_toa: "Cụm toà", toa_don: "Toà đơn" }, // Quy mô dự án
  sales_status: { sap_mo_ban: "Sắp mở bán", dang_mo_ban: "Đang mở bán", da_ban_het: "Đã bán hết" }, // Tình trạng bán
  land_use_term: { lau_dai: "Lâu dài", co_thoi_han: "Có thời hạn" }, // Thời hạn sử dụng đất
  delivery_standard: { tho: "Thô", co_ban: "Cơ bản", hoan_thien: "Hoàn thiện", day_du_noi_that: "Đầy đủ nội thất" }, // Chuẩn bàn giao
  development_status: { proposed: "Đề xuất", site_plan_filed: "Đã nộp quy hoạch", site_plan_approved: "Đã duyệt quy hoạch", under_construction: "Đang xây", completed: "Đã hoàn thành" }, // Tiến độ dự án
  common_interest: { condominium: "Sở hữu căn hộ", planned_development: "Khu quy hoạch chung", community_apartment: "Căn hộ sở hữu cộng đồng" }, // Hình thức sở hữu
  project_documents: { so_hong: "Sổ hồng", so_do: "Sổ đỏ", hop_dong_mua_ban: "Hợp đồng mua bán", cho_so: "Chờ sổ", quyet_dinh_chu_truong: "Quyết định chủ trương", giay_phep_xay_dung: "Giấy phép xây dựng", du_dieu_kien_ban: "Đủ điều kiện bán" }, // Giấy tờ dự án
} as const satisfies Record<VocabAxis, Record<string, string>>;

/** Danh sách code nối bằng `|` — cho chuỗi enum trong prompt LLM. */
export function promptEnum(axis: VocabAxis): string {
  return VOCAB[axis].join("|");
}
