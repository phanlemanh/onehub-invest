import type { KhoaHopDong } from "./property.js";

/**
 * Project (danh bạ dự án) — danh sách khoá DUY NHẤT của phần tử dự án mà `GET /v1/projects` và `GET /v1/projects/<projectId>`
 * trả ra (DN4, hồ sơ danh-ba-len-cloud AC-11, AC-12). Route dựng phần tử từ đây, `/openapi.json` sinh schema từ đây,
 * test so mọi khoá trả về với đây.
 *
 * Dự án là nút `project` của danh bạ (ADR-0013 §2: dự án → SubdivisionName). Trường hồ sơ (chủ đầu tư, pháp lý, quy mô, giá chủ
 * đầu tư, quỹ căn) là thông tin dự án công khai (AGENTS.md luật 5, sửa đổi 08/11) đọc từ `project_public_profiles`; dự án chỉ có
 * toà mà chưa có hồ sơ trả các khoá ấy null. Tra DD 2.1 ngày 16/12: SubdivisionName, BuilderName, City, DevelopmentStatus có ở
 * resource Building; các khoá còn lại là extension, khai ở `pipeline/mappings.yaml` mục `api_extensions.project`.
 *
 * `alternateNames` là bí danh đã lọc ở máy thu (PB41, `pipeline/lam-tuoi-so-du-an.mjs`), không phải `aliases` thô của nút.
 * Cố ý KHÔNG có: `aliases` thô, `meta`, căn cứ lên danh sách (`eligibility_basis`), tên hay mã nguồn. Thêm khoá thì xếp nó vào một
 * nhóm của `NHOM_TRUONG` ở tệp ấy (test gọi tên khoá chưa xếp).
 */
export const PROJECT_KEYS: readonly KhoaHopDong[] = [
  { key: "projectId", resource: "extension", type: "integer", why: "id nút dự án của kho — cùng khoá với ?project= của /v1/properties" },
  { key: "subdivisionName", resource: "Building", ddField: "SubdivisionName", type: "string", why: "tên dự án" },
  { key: "slug", resource: "extension", type: "string", why: "slug của nút dự án, như trang dự án của cổng Invest" },
  { key: "alternateNames", resource: "extension", type: "string[]", why: "tên khác của dự án, gồm tên cũ sau khi đổi tên; mảng rỗng khi không có" },
  { key: "city", resource: "Building", ddField: "City", type: "string", lookup: "City", localValue: "tên phường/xã (ADR-0013 §4: địa chỉ VN chỉ còn phường/xã + tỉnh)", why: "phường của dự án: phường hồ sơ khai, không thì nút nằm trong đúng một phường" },
  { key: "stateOrProvince", resource: "Building", ddField: "StateOrProvince", type: "string", lookup: "StateOrProvince", localValue: "mã ISO 3166-2:VN (DD chỉ có bang Mỹ, Canada)", why: "tỉnh theo ISO 3166-2, vd VN-HN; null khi chưa xác định được đúng một tỉnh" },
  { key: "buildingCount", resource: "extension", type: "integer", why: "số toà của dự án có trong danh bạ VNRE — bằng meta.total của /v1/properties?project=; khác NumberOfBuildings (số toà chủ đầu tư công bố)" },
  { key: "subzoneCount", resource: "extension", type: "integer", why: "số phân khu có tên riêng của dự án, không gồm cụm toà bên trong phân khu và khu theo loại hàng (thương mại dịch vụ, bãi xe); null khi chưa có thông tin" },
  { key: "unitCount", resource: "extension", type: "integer", why: "số căn đang dùng của dự án có trong danh bạ VNRE; 0 khi danh bạ chưa có căn nào của dự án" },
  { key: "builderName", resource: "Building", ddField: "BuilderName", type: "string", why: "chủ đầu tư" },
  { key: "legalStatus", resource: "extension", type: "string", why: "pháp lý công bố (chữ tự do, vd «Sở hữu lâu dài») — DD không có trường pháp lý" },
  { key: "projectScale", resource: "extension", type: "string", why: "quy mô dự án công bố (chữ tự do)" },
  { key: "developmentStatus", resource: "Building", ddField: "DevelopmentStatus", type: "string", lookup: "DevelopmentStatus", localValue: "chữ tự do của nguồn, chưa đổi sang lookup DD", why: "tình trạng xây dựng của dự án" },
  { key: "salesStatus", resource: "extension", type: "string", why: "tình trạng mở bán (vd OnSale) — DD không có trạng thái bán của dự án" },
  { key: "catalogTier", resource: "extension", type: "string", why: "bậc danh mục của dự án: xac_minh (đã xác minh) · mot_loi_khai (mới có một lời khai)" },
  { key: "status", resource: "extension", type: "string", why: "trạng thái của mã dự án: active · merged (đã gộp vào mergedInto) · retired (đã ngừng)" },
  { key: "mergedInto", resource: "extension", type: "integer", why: "projectId của dự án nhận khi status là merged; null ở các trạng thái khác" },
  { key: "modificationTimestamp", resource: "Building", ddField: "ModificationTimestamp", type: "string", why: "giờ dòng dự án đổi lần cuối (UTC, ISO 8601 có mili giây); không tính sáu trường giá và quỹ căn" },
  { key: "builderPriceMinVnd", resource: "extension", type: "number", why: "giá chủ đầu tư thấp nhất (đồng)" },
  { key: "builderPriceMaxVnd", resource: "extension", type: "number", why: "giá chủ đầu tư cao nhất (đồng)" },
  { key: "builderPriceAsOf", resource: "extension", type: "string", why: "ngày của giá chủ đầu tư (YYYY-MM-DD)" },
  { key: "inventoryTotal", resource: "extension", type: "integer", why: "tổng số căn của quỹ căn chủ đầu tư" },
  { key: "inventoryAvailable", resource: "extension", type: "integer", why: "số căn còn trong quỹ căn" },
  { key: "inventoryAsOf", resource: "extension", type: "string", why: "ngày của số quỹ căn (YYYY-MM-DD)" },
];

export const PROJECT_KEY_NAMES = PROJECT_KEYS.map((k) => k.key);
