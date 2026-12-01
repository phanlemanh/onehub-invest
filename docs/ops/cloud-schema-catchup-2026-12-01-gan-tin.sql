-- cloud-schema-catchup-2026-12-01-gan-tin.sql — VT1 gan-tin-len-cloud: hai bảng cho cloud (Supabase) nhận nơi gắn danh bạ của tin.
-- Cột bằng hai view của db/migrations/148_gan_tin_len_cloud.sql (máy thu là VIEW, cloud là BẢNG — sync-cloud nạp lại trọn mỗi lượt).
-- Áp CHỈ theo _acceptance/gan-tin-len-cloud/ap.md, sau khi PR gộp, qua Management API (Mạnh duyệt ở Cổng Phạm vi 01/12, nêu lại lúc áp).
-- Trước khi áp, sync-cloud bỏ qua hai bảng (BANG_TUY_CHON) với một dòng cảnh báo. Không khoá ngoại tới bảng tin (cùng lý do
-- offer_price_rank: sale_offers trên cloud là bảng thường, sync chép bảng con của tin sống). Áp lại được.
-- Lùi: DROP TABLE IF EXISTS offer_registry_link, registry_buildings; (không bảng nào khác tham chiếu) rồi bỏ hai tên khỏi FILL.

CREATE TABLE IF NOT EXISTS registry_buildings (
  building_key           text PRIMARY KEY,
  universal_property_id  text NOT NULL UNIQUE,
  region_node_id         bigint,
  building_name          text,
  iso_region             text,
  catalog_tier           text
);

CREATE TABLE IF NOT EXISTS offer_registry_link (
  offer_id                   text PRIMARY KEY,
  muc                        text CHECK (muc IS NULL OR muc IN ('du_an', 'phan_khu', 'toa', 'truc', 'can')),
  project_node_id            bigint,
  project_evidence           text,
  subzone_node_id            bigint,
  universal_property_id      text,
  building_key               text,
  stack_key                  text,
  unit_floor_location        text,
  unit_key                   text,
  universal_property_sub_id  text,
  xung_dot                   boolean NOT NULL DEFAULT false,
  xung_dot_muc               text CHECK (xung_dot_muc IS NULL OR xung_dot_muc IN ('du_an', 'toa', 'truc'))
);

CREATE INDEX IF NOT EXISTS offer_registry_link_upi_idx ON offer_registry_link (universal_property_id) WHERE universal_property_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS offer_registry_link_du_an_idx ON offer_registry_link (project_node_id) WHERE project_node_id IS NOT NULL;

REVOKE ALL ON registry_buildings, offer_registry_link FROM anon, authenticated;

-- Bước tráo đi pooler bằng role sync_swap (HT47, migration 139): cấp đúng quyền 139 cấp cho bảng FILL thường (đọc, chèn, xoá; không
-- UPDATE vì hai bảng không phải bảng giữ-chỗ). Thiếu dòng này thì lượt tráo đầu sau khi áp hỏng «permission denied».
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    GRANT SELECT, INSERT, DELETE ON registry_buildings, offer_registry_link TO sync_swap;
  END IF;
END $$;

COMMENT ON TABLE registry_buildings IS
  'VT1: toà active của danh bạ (khoá, UPI, nút vùng, tên toà); chép từ view registry_buildings của máy thu mỗi lượt sync';
COMMENT ON TABLE offer_registry_link IS
  'VT1: nơi gắn danh bạ đã phân xử của mỗi tin (UPI, SubId, mức gắn, cờ xung đột); chép từ view offer_registry_link của máy thu mỗi lượt sync';
