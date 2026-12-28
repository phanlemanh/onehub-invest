// MÁY SINH từ pipeline/mappings.yaml — sửa sổ rồi chạy node pipeline/vocab.mjs --write
// Sổ từ vựng một nguồn (PL6) — hằng cho pipeline/ và scripts/.

export const VOCAB = Object.freeze({
  kind: Object.freeze(["sale", "rent_lt"]),
  property_type: Object.freeze(["apartment", "house", "land", "room", "commercial", "unknown"]),
  confidence: Object.freeze(["high", "medium", "low"]),
  price_tier: Object.freeze(["P0", "P1", "P2"]),
  enrich_field: Object.freeze(["property_type", "bedrooms", "bathrooms", "street_raw", "block_raw"]),
  assertion_field: Object.freeze(["property_type", "bedrooms", "bathrooms", "street_raw", "block_raw", "offer_status", "street_number", "unit_number", "frontage_length", "lot_size_dimensions", "stories", "latitude", "longitude", "builder_name", "area_id", "floor_raw", "floor_band", "project_node_id", "subzone_node_id", "living_area", "building_area_total", "direction_faces", "lot_size_area", "universal_property_id", "universal_property_sub_id", "furnished", "documents_available", "view", "unparsed_address", "number_of_units_total", "number_of_buildings_total", "development_status", "building_id", "short_term_rental_allowed_yn", "lease_restrictions_yn", "certificate_of_occupancy_yn", "parcel_number", "zoning", "common_interest", "association_name", "project_scale", "sales_status", "handover_date", "construction_start_date", "land_use_term", "land_use_expiration_date", "delivery_standard", "building_coverage_ratio"]),
  evidence_tier: Object.freeze(["fact", "observed", "inferred"]),
  assertion_method: Object.freeze(["hitl", "source_field", "parser", "e1_rule", "e2_llm", "legacy", "registry_inherit"]),
  living_area_source: Object.freeze(["estimated"]),
  registry_status: Object.freeze(["active", "merged", "split", "retired"]),
  alias_kind: Object.freeze(["tai_khoan_nguon", "sdt_bam", "ten", "sdt", "ma_nguon"]),
  catalog_tier: Object.freeze(["xac_minh", "suy_ra_manh", "mot_loi_khai"]),
  registry_event_kind: Object.freeze(["gop", "tach", "nghi"]),
  party_role: Object.freeze(["nguoi_dang"]),
  contact_kind: Object.freeze(["sdt", "chat_profile"]),
  contact_rule: Object.freeze(["so_tren_tin", "so_trong_bai", "s03_ho_so_theo_tai_khoan"]),
  listing_intent: Object.freeze(["offer", "inquiry", "not_listing", "unknown"]),
  offer_status: Object.freeze(["active", "active_under_contract", "closed", "withdrawn", "unknown"]),
  change_type: Object.freeze(["new_listing", "price_change", "withdrawn", "back_on_market", "active_under_contract", "closed"]),
  data_level: Object.freeze(["B0", "B1", "B2", "B3", "B4", "B5"]),
  capability_level: Object.freeze(["N0", "N1", "N2", "N3", "N4"]),
  furnished: Object.freeze(["furnished", "partially", "unfurnished", "negotiable"]),
  direction_faces: Object.freeze(["east", "west", "south", "north", "northeast", "southeast", "northwest", "southwest"]),
  furnished_level: Object.freeze(["noi_that_cao_cap", "noi_that_day_du", "hoan_thien_co_ban", "ban_giao_tho", "nha_trong"]),
  documents_available: Object.freeze(["da_co_so", "dang_cho_so", "so_hong_rieng", "hop_dong_dat_coc", "hop_dong_mua_ban", "khong_co_so", "so_chung_vi_bang", "giay_to_viet_tay", "giay_to_khac"]),
  floor_band: Object.freeze(["lower", "middle", "upper"]),
  view: Object.freeze(["city", "lake", "river", "park_greenbelt", "garden", "pool", "panoramic", "other"]),
  media_check_result: Object.freeze(["cong_khai", "giay_to", "lo_nguon", "loi_doc", "loi_model", "qua_nho"]),
  rent_includes: Object.freeze(["management", "electricity", "water", "internet", "none", "other"]),
  price_basis: Object.freeze(["net", "gom_phi", "chua_gom_phi"]),
  project_scale: Object.freeze(["dai_do_thi", "khu_do_thi", "cum_toa", "toa_don"]),
  sales_status: Object.freeze(["sap_mo_ban", "dang_mo_ban", "da_ban_het"]),
  land_use_term: Object.freeze(["lau_dai", "co_thoi_han"]),
  delivery_standard: Object.freeze(["tho", "co_ban", "hoan_thien", "day_du_noi_that"]),
  development_status: Object.freeze(["proposed", "site_plan_filed", "site_plan_approved", "under_construction", "completed"]),
  common_interest: Object.freeze(["condominium", "planned_development", "community_apartment"]),
  project_documents: Object.freeze(["so_hong", "so_do", "hop_dong_mua_ban", "cho_so", "quyet_dinh_chu_truong", "giay_phep_xay_dung", "du_dieu_kien_ban"]),
});

export const KIND = Object.freeze({ sale: "sale", rent_lt: "rent_lt" });
export const PROPERTY_TYPE = Object.freeze({ apartment: "apartment", house: "house", land: "land", room: "room", commercial: "commercial", unknown: "unknown" });
export const CONFIDENCE = Object.freeze({ high: "high", medium: "medium", low: "low" });
export const PRICE_TIER = Object.freeze({ P0: "P0", P1: "P1", P2: "P2" });
export const ENRICH_FIELD = Object.freeze({ property_type: "property_type", bedrooms: "bedrooms", bathrooms: "bathrooms", street_raw: "street_raw", block_raw: "block_raw" });
export const ASSERTION_FIELD = Object.freeze({ property_type: "property_type", bedrooms: "bedrooms", bathrooms: "bathrooms", street_raw: "street_raw", block_raw: "block_raw", offer_status: "offer_status", street_number: "street_number", unit_number: "unit_number", frontage_length: "frontage_length", lot_size_dimensions: "lot_size_dimensions", stories: "stories", latitude: "latitude", longitude: "longitude", builder_name: "builder_name", area_id: "area_id", floor_raw: "floor_raw", floor_band: "floor_band", project_node_id: "project_node_id", subzone_node_id: "subzone_node_id", living_area: "living_area", building_area_total: "building_area_total", direction_faces: "direction_faces", lot_size_area: "lot_size_area", universal_property_id: "universal_property_id", universal_property_sub_id: "universal_property_sub_id", furnished: "furnished", documents_available: "documents_available", view: "view", unparsed_address: "unparsed_address", number_of_units_total: "number_of_units_total", number_of_buildings_total: "number_of_buildings_total", development_status: "development_status", building_id: "building_id", short_term_rental_allowed_yn: "short_term_rental_allowed_yn", lease_restrictions_yn: "lease_restrictions_yn", certificate_of_occupancy_yn: "certificate_of_occupancy_yn", parcel_number: "parcel_number", zoning: "zoning", common_interest: "common_interest", association_name: "association_name", project_scale: "project_scale", sales_status: "sales_status", handover_date: "handover_date", construction_start_date: "construction_start_date", land_use_term: "land_use_term", land_use_expiration_date: "land_use_expiration_date", delivery_standard: "delivery_standard", building_coverage_ratio: "building_coverage_ratio" });
export const EVIDENCE_TIER = Object.freeze({ fact: "fact", observed: "observed", inferred: "inferred" });
export const ASSERTION_METHOD = Object.freeze({ hitl: "hitl", source_field: "source_field", parser: "parser", e1_rule: "e1_rule", e2_llm: "e2_llm", legacy: "legacy", registry_inherit: "registry_inherit" });
export const LIVING_AREA_SOURCE = Object.freeze({ estimated: "estimated" });
export const REGISTRY_STATUS = Object.freeze({ active: "active", merged: "merged", split: "split", retired: "retired" });
export const ALIAS_KIND = Object.freeze({ tai_khoan_nguon: "tai_khoan_nguon", sdt_bam: "sdt_bam", ten: "ten", sdt: "sdt", ma_nguon: "ma_nguon" });
export const CATALOG_TIER = Object.freeze({ xac_minh: "xac_minh", suy_ra_manh: "suy_ra_manh", mot_loi_khai: "mot_loi_khai" });
export const REGISTRY_EVENT_KIND = Object.freeze({ gop: "gop", tach: "tach", nghi: "nghi" });
export const PARTY_ROLE = Object.freeze({ nguoi_dang: "nguoi_dang" });
export const CONTACT_KIND = Object.freeze({ sdt: "sdt", chat_profile: "chat_profile" });
export const CONTACT_RULE = Object.freeze({ so_tren_tin: "so_tren_tin", so_trong_bai: "so_trong_bai", s03_ho_so_theo_tai_khoan: "s03_ho_so_theo_tai_khoan" });
export const LISTING_INTENT = Object.freeze({ offer: "offer", inquiry: "inquiry", not_listing: "not_listing", unknown: "unknown" });
export const OFFER_STATUS = Object.freeze({ active: "active", active_under_contract: "active_under_contract", closed: "closed", withdrawn: "withdrawn", unknown: "unknown" });
export const CHANGE_TYPE = Object.freeze({ new_listing: "new_listing", price_change: "price_change", withdrawn: "withdrawn", back_on_market: "back_on_market", active_under_contract: "active_under_contract", closed: "closed" });
export const DATA_LEVEL = Object.freeze({ B0: "B0", B1: "B1", B2: "B2", B3: "B3", B4: "B4", B5: "B5" });
export const CAPABILITY_LEVEL = Object.freeze({ N0: "N0", N1: "N1", N2: "N2", N3: "N3", N4: "N4" });
export const FURNISHED = Object.freeze({ furnished: "furnished", partially: "partially", unfurnished: "unfurnished", negotiable: "negotiable" });
export const DIRECTION_FACES = Object.freeze({ east: "east", west: "west", south: "south", north: "north", northeast: "northeast", southeast: "southeast", northwest: "northwest", southwest: "southwest" });
export const FURNISHED_LEVEL = Object.freeze({ noi_that_cao_cap: "noi_that_cao_cap", noi_that_day_du: "noi_that_day_du", hoan_thien_co_ban: "hoan_thien_co_ban", ban_giao_tho: "ban_giao_tho", nha_trong: "nha_trong" });
export const DOCUMENTS_AVAILABLE = Object.freeze({ da_co_so: "da_co_so", dang_cho_so: "dang_cho_so", so_hong_rieng: "so_hong_rieng", hop_dong_dat_coc: "hop_dong_dat_coc", hop_dong_mua_ban: "hop_dong_mua_ban", khong_co_so: "khong_co_so", so_chung_vi_bang: "so_chung_vi_bang", giay_to_viet_tay: "giay_to_viet_tay", giay_to_khac: "giay_to_khac" });
export const FLOOR_BAND = Object.freeze({ lower: "lower", middle: "middle", upper: "upper" });
export const VIEW = Object.freeze({ city: "city", lake: "lake", river: "river", park_greenbelt: "park_greenbelt", garden: "garden", pool: "pool", panoramic: "panoramic", other: "other" });
export const MEDIA_CHECK_RESULT = Object.freeze({ cong_khai: "cong_khai", giay_to: "giay_to", lo_nguon: "lo_nguon", loi_doc: "loi_doc", loi_model: "loi_model", qua_nho: "qua_nho" });
export const RENT_INCLUDES = Object.freeze({ management: "management", electricity: "electricity", water: "water", internet: "internet", none: "none", other: "other" });
export const PRICE_BASIS = Object.freeze({ net: "net", gom_phi: "gom_phi", chua_gom_phi: "chua_gom_phi" });
export const PROJECT_SCALE = Object.freeze({ dai_do_thi: "dai_do_thi", khu_do_thi: "khu_do_thi", cum_toa: "cum_toa", toa_don: "toa_don" });
export const SALES_STATUS = Object.freeze({ sap_mo_ban: "sap_mo_ban", dang_mo_ban: "dang_mo_ban", da_ban_het: "da_ban_het" });
export const LAND_USE_TERM = Object.freeze({ lau_dai: "lau_dai", co_thoi_han: "co_thoi_han" });
export const DELIVERY_STANDARD = Object.freeze({ tho: "tho", co_ban: "co_ban", hoan_thien: "hoan_thien", day_du_noi_that: "day_du_noi_that" });
export const DEVELOPMENT_STATUS = Object.freeze({ proposed: "proposed", site_plan_filed: "site_plan_filed", site_plan_approved: "site_plan_approved", under_construction: "under_construction", completed: "completed" });
export const COMMON_INTEREST = Object.freeze({ condominium: "condominium", planned_development: "planned_development", community_apartment: "community_apartment" });
export const PROJECT_DOCUMENTS = Object.freeze({ so_hong: "so_hong", so_do: "so_do", hop_dong_mua_ban: "hop_dong_mua_ban", cho_so: "cho_so", quyet_dinh_chu_truong: "quyet_dinh_chu_truong", giay_phep_xay_dung: "giay_phep_xay_dung", du_dieu_kien_ban: "du_dieu_kien_ban" });

export const CANONICAL_FIELDS = Object.freeze(["offer_id", "source", "kind", "price_vnd", "area_m2", "price_perm2", "bedrooms", "phuong_raw", "district_raw", "confidence", "first_seen", "last_seen", "n_reposts", "post_ids", "price_tier", "seller_name", "seller_phone", "seller_phone_inferred", "seller_phone_hash", "seller_ref", "bait_gap_pct", "listing_url", "property_type", "street_raw", "block_raw", "floor_raw", "floor_band", "project_node_id", "subzone_node_id", "living_area", "building_area_total", "lot_size_area", "direction_faces", "view", "area_id", "bathrooms", "street_number", "unit_number", "frontage_length", "lot_size_dimensions", "stories", "latitude", "longitude", "building_name_post", "subdivision_name_post", "original_list_price", "previous_list_price", "price_change_timestamp"]);

/** Quyền dùng của từng nguồn theo loại dữ liệu (source_rights của mappings.yaml); mảng rỗng = chưa khai, bị chặn. */
export const SOURCE_RIGHTS = Object.freeze([{ code: "S01", listings: ["portal", "api"], media: ["portal"], project_info: [], developer_price: [], aggregate_index: [] }, { code: "S02", listings: ["calibration"], media: [], project_info: [], developer_price: [], aggregate_index: ["calibration"] }, { code: "S03", listings: ["portal", "api"], media: ["portal", "api"], project_info: ["portal", "api"], developer_price: [], aggregate_index: [] }, { code: "S04", listings: [], media: [], project_info: ["portal", "api"], developer_price: [], aggregate_index: [] }, { code: "S05", listings: ["portal", "api"], media: ["internal"], project_info: [], developer_price: [], aggregate_index: [] }, { code: "S06", listings: ["portal", "api"], media: ["portal", "api"], project_info: ["portal", "api"], developer_price: [], aggregate_index: ["internal"] }, { code: "S07", listings: ["internal"], media: [], project_info: ["portal", "api"], developer_price: [], aggregate_index: ["internal"] }, { code: "S08", listings: ["internal"], media: [], project_info: ["portal", "api"], developer_price: ["portal", "api"], aggregate_index: [] }, { code: "S09", listings: [], media: [], project_info: ["portal", "api"], developer_price: ["portal", "api"], aggregate_index: [] }, { code: "S10", listings: [], media: [], project_info: ["internal"], developer_price: ["internal"], aggregate_index: [] }, { code: "S11", listings: [], media: [], project_info: ["portal", "api"], developer_price: [], aggregate_index: [] }, { code: "S12", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }, { code: "S13", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }, { code: "S14", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }, { code: "S15", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }, { code: "S16", listings: ["internal"], media: [], project_info: ["portal", "api"], developer_price: ["internal"], aggregate_index: [] }, { code: "S17", listings: [], media: [], project_info: ["internal"], developer_price: [], aggregate_index: [] }]);

/** Nguồn được dùng một loại dữ liệu ở một mặt. */
export function sourcesAllowed(kind, surface) {
  return SOURCE_RIGHTS.filter((r) => r[kind].includes(surface)).map((r) => r.code);
}

/** Danh sách code nối bằng `|` — cho chuỗi enum trong prompt LLM. */
export function promptEnum(axis) {
  return VOCAB[axis].join("|");
}
