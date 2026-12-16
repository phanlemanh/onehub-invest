-- cloud-schema-catchup-2026-12-16-danh-ba-api.sql — DN4 danh-ba-len-cloud: bốn bảng cho cloud (Supabase) nhận bản chiếu danh bạ
-- mà /v1/properties và /v1/projects của data-api đọc. Cột bằng bốn view của db/migrations/173_danh_ba_len_cloud.sql (máy thu là VIEW,
-- cloud là BẢNG — sync-cloud nạp lại trọn mỗi lượt). registry_buildings đã có từ VT1 (cloud-schema-catchup-2026-12-01-gan-tin.sql).
-- Áp CHỈ theo _acceptance/danh-ba-len-cloud/ap.md, sau khi PR gộp, qua Management API, khi có lời riêng của Mạnh gõ ở phiên giữ việc.
-- Trước khi áp, sync-cloud bỏ qua bốn bảng (BANG_TUY_CHON) với một dòng. Không khoá ngoại (sync tráo từng bảng; khoá ngoại tới
-- registry_buildings làm thứ tự tráo buộc nhau mà không thêm bảo đảm nào — view máy thu đã lọc theo chính registry_buildings).
-- Mã nguồn không có ở đây dưới dạng chữ: chỉ HMAC-SHA256 có khoá (khoá ở máy thu và biến môi trường của data-api). Áp lại được.
-- Lùi: DROP TABLE IF EXISTS registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts;
-- (không bảng nào khác tham chiếu) rồi bỏ bốn tên khỏi FILL của pipeline/sync-cloud.mjs.

CREATE TABLE IF NOT EXISTS registry_building_names (
  building_key  text NOT NULL,
  name          text NOT NULL,
  PRIMARY KEY (building_key, name)
);

CREATE TABLE IF NOT EXISTS registry_units (
  unit_key       text PRIMARY KEY,
  building_key   text NOT NULL,
  floor          text,
  status         text NOT NULL CHECK (status IN ('active', 'merged')),
  merged_into    text,
  living_area    text,
  bedrooms       text,
  bathrooms      text,
  property_type  text
);

CREATE TABLE IF NOT EXISTS registry_code_hashes (
  code_hmac       text NOT NULL CHECK (code_hmac ~ '^[0-9a-f]{64}$'),
  unit_code_hmac  text CHECK (unit_code_hmac IS NULL OR unit_code_hmac ~ '^[0-9a-f]{64}$'),
  object_key      text NOT NULL,
  building_key    text,           -- NULL ở dòng mã của nút dự án, phân khu (view 174)
  PRIMARY KEY (code_hmac, object_key)
);

CREATE TABLE IF NOT EXISTS registry_building_listing_counts (
  building_key          text PRIMARY KEY,
  active_listing_count  integer NOT NULL
);

CREATE INDEX IF NOT EXISTS registry_units_building_idx ON registry_units (building_key);
CREATE INDEX IF NOT EXISTS registry_code_hashes_unit_code_idx ON registry_code_hashes (unit_code_hmac) WHERE unit_code_hmac IS NOT NULL;
CREATE INDEX IF NOT EXISTS registry_code_hashes_building_idx ON registry_code_hashes (building_key);
CREATE INDEX IF NOT EXISTS registry_building_names_building_idx ON registry_building_names (building_key);
CREATE INDEX IF NOT EXISTS registry_buildings_region_idx ON registry_buildings (region_node_id);

REVOKE ALL ON registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts FROM anon, authenticated;

-- Quyền của role sync_swap trên bốn bảng nằm ở tệp riêng cloud-grant-2026-12-16-danh-ba-api-sync-swap.sql (ap.md, cùng lời riêng).

COMMENT ON TABLE registry_building_names IS
  'DN4: mọi tên đang dùng của toà trong bản chiếu; chép từ view registry_building_names của máy thu mỗi lượt sync';
COMMENT ON TABLE registry_units IS
  'DN4: căn active và căn đã gộp của toà trong bản chiếu, bốn thuộc tính theo luật thắng; chép từ view registry_units mỗi lượt sync';
COMMENT ON TABLE registry_code_hashes IS
  'DN4: HMAC-SHA256 có khoá của mã nguồn (cả mã, phần căn sau dấu /) → vật thể; không có mã chữ rõ; chép từ view registry_code_hashes';
COMMENT ON TABLE registry_building_listing_counts IS
  'DN4: số tin đang rao gắn mức toà, mỗi toà một dòng; không có mã tin; chép từ view registry_building_listing_counts';
