// MÁY SINH từ pipeline/mappings.yaml — sửa sổ rồi chạy node pipeline/vocab.mjs --write
// Sổ từ vựng một nguồn (PL6) — hằng cho agent/.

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

/** Danh sách code nối bằng `|` — cho chuỗi enum trong prompt LLM. */
export function promptEnum(axis: VocabAxis): string {
  return VOCAB[axis].join("|");
}
