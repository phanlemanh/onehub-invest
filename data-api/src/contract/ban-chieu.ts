/**
 * Bảng danh bạ mà route đọc trên cloud (DN4, `_acceptance/danh-ba-len-cloud`): vắng một bảng thì route trả 503
 * DIRECTORY_UNAVAILABLE. Để ở tệp riêng, không import DB client: test dựng lược đồ bản chiếu từ danh sách này TRƯỚC khi client
 * mở pool.
 */

/** Bảng `/v1/properties` đọc. */
export const BANG_PROPERTIES = [
  "registry_buildings",
  "registry_building_names",
  "registry_units",
  "registry_code_hashes",
  "registry_building_listing_counts",
  "asset_nodes",
  "areas",
] as const;

/** Bảng `/v1/projects` đọc: sổ dự án, cộng bí danh để tìm và sáu trường giá, quỹ căn (PB41). */
export const BANG_PROJECTS = ["registry_projects", "registry_code_hashes", "asset_nodes", "project_public_profiles"] as const;
