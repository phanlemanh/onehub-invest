-- cloud-schema-catchup-2026-12-05-danh-ba.sql — DN4 danh-ba-len-cloud: bảng danh bạ dự án → toà → căn cho cloud (Supabase).
-- Cột bằng payload sync-cloud đọc ở máy thu (pipeline/sync-cloud.mjs: DANH_BA_DN4, BANG_CHIEU_DN4; tên cloud theo RENAME): tám bảng danh
-- bạ chép theo bảng máy thu, toa_nut_vung chép view v_toa_nut_vung (đã trừ toà L4), registry_catalog_counts là bảng chiếu bốn cột.
-- project_attributes (bảng thứ 11, chiếu v_project_attributes của DA15) thêm vào tệp này khi DA15 gộp main — trước đó tệp có mười bảng.
-- Áp CHỈ theo _acceptance/danh-ba-len-cloud/ap.md, sau khi PR gộp, từ main, qua Management API (lời riêng của Mạnh, sổ
-- d-20261205T134006Z-27: phủ đúng tệp này và các bước của ap.md; tệp đổi bảng, cột hay quyền thì xin lời mới).
-- Trước khi áp, sync-cloud bỏ qua các bảng này (BANG_TUY_CHON) với một dòng cảnh báo. KHÔNG khoá ngoại (sync nạp lại theo bảng, thứ tự
-- tự do; cùng lý do offer_price_rank, VT1). Bí danh vật thể lên tên registry_object_aliases: leakGate giữ «registry_aliases trên cloud
-- phải rỗng» và soát thêm object_key 'pty_' (bí danh người không lên). Áp lại được (IF NOT EXISTS).
-- Lùi: DROP TABLE IF EXISTS buildings, stacks, units, registry_object_aliases, project_links, s08_project_links, s10_project_links,
--      project_link_rules, toa_nut_vung, registry_catalog_counts; (không bảng nào khác tham chiếu) rồi revert PR để gỡ khỏi FILL.

CREATE TABLE IF NOT EXISTS buildings (
  building_key    text PRIMARY KEY,
  status          text NOT NULL,
  merged_into     text,
  region_node_id  bigint NOT NULL,
  upi             text NOT NULL,
  iso_region      text NOT NULL,
  catalog_tier    text NOT NULL,
  created_at      timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS stacks (
  stack_key     text PRIMARY KEY,
  status        text NOT NULL,
  merged_into   text,
  building_key  text NOT NULL,
  catalog_tier  text NOT NULL,
  created_at    timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS units (
  unit_key      text PRIMARY KEY,
  status        text NOT NULL,
  merged_into   text,
  building_key  text NOT NULL,
  stack_key     text,
  floor         text,
  sub_id        text NOT NULL,
  catalog_tier  text NOT NULL,
  created_at    timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS registry_object_aliases (
  id          bigint PRIMARY KEY,
  object_key  text NOT NULL,
  kind        text NOT NULL,
  value       text NOT NULL,
  source      text NOT NULL,
  first_seen  timestamptz NOT NULL,
  retired_at  timestamptz
);

CREATE TABLE IF NOT EXISTS project_links (
  source             text NOT NULL,
  source_project_id  text NOT NULL,
  asset_node_id      bigint,
  status             text NOT NULL,
  can_cu             text,
  ly_do              text,
  rule_id            bigint,
  updated_at         timestamptz NOT NULL,
  PRIMARY KEY (source, source_project_id)
);

CREATE TABLE IF NOT EXISTS s08_project_links (
  project_id     text PRIMARY KEY,
  asset_node_id  bigint,
  status         text NOT NULL,
  ly_do          text,
  updated_at     timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS s10_project_links (
  project_id     text PRIMARY KEY,
  asset_node_id  bigint,
  status         text NOT NULL,
  ly_do          text,
  updated_at     timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS project_link_rules (
  id          bigint PRIMARY KEY,
  source      text NOT NULL,
  can_cu      text NOT NULL,
  mau_bam     text NOT NULL,
  so_ma       integer NOT NULL,
  decided_by  text NOT NULL,
  decided_at  timestamptz NOT NULL,
  dao_by      text,
  dao_at      timestamptz
);

CREATE TABLE IF NOT EXISTS toa_nut_vung (
  building_key        text PRIMARY KEY,
  region_node_id      bigint,
  region_node_id_goc  bigint,
  nguon               text
);

CREATE TABLE IF NOT EXISTS registry_catalog_counts (
  node_id  bigint NOT NULL,
  source   text NOT NULL,
  n        integer NOT NULL,
  as_of    date NOT NULL,
  PRIMARY KEY (node_id, source)
);

-- Chỉ mục đọc của trang /ops/registry (bí danh theo vật, căn và trục theo toà) — không phải bảng.
CREATE INDEX IF NOT EXISTS registry_object_aliases_object_idx ON registry_object_aliases (object_key);
CREATE INDEX IF NOT EXISTS units_building_idx ON units (building_key);
CREATE INDEX IF NOT EXISTS stacks_building_idx ON stacks (building_key);

REVOKE ALL ON buildings, stacks, units, registry_object_aliases, project_links, s08_project_links, s10_project_links,
  project_link_rules, toa_nut_vung, registry_catalog_counts FROM anon, authenticated;

COMMENT ON TABLE registry_object_aliases IS
  'DN4: bí danh vật thể (toà, trục, căn, nút) của danh bạ máy thu registry_aliases, trừ bí danh người (pty_) và vật của toà L4; chỉ /ops đọc';
COMMENT ON TABLE toa_nut_vung IS
  'DN4: nút vùng hiệu lực của toà (view v_toa_nut_vung máy thu, đã trừ toà L4); chép mỗi lượt sync';
COMMENT ON TABLE registry_catalog_counts IS
  'DN4: số đếm danh mục dự án đã nạp theo nút và nguồn (S08, S09, quỹ S09); node_id > 0 đã nối, 0 có dòng nối chưa duyệt, -1 chưa có dòng nối';
