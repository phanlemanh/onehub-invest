-- 180_so_du_an_cong_khai.sql — PB41 data-api-du-an-cho-inventory: sổ dự án công khai của máy thu và view đưa sổ lên cloud.
-- Thiết kế: docs/superpowers/specs/2026-12-21-data-api-du-an-cho-inventory-design.md · hồ sơ _acceptance/data-api-du-an-cho-inventory/
-- (Mạnh duyệt Cổng Phạm vi và kế hoạch 21/12). Số 180 do giám sát cấp; tệp không đọc vật nào của 177, 178, 179.
--
-- Vì sao: /v1/projects tính tập dự án tại chỗ, nên dự án hết tin rao là mất mã, và không dòng nào có giờ đổi. Đối tác giữ bản sao danh
-- sách cần mã tra được mãi và giờ đổi từng dòng.
--   danh_ba_so_du_an       — mỗi dự án từng công bố một dòng, không bao giờ xoá; ghi bởi pipeline/lam-tuoi-so-du-an.mjs. ten_cu (tên
--                            trước khi đổi) và lan_dau chỉ ở máy thu.
--   danh_ba_so_du_an_phien — một dòng: lượt làm tươi cuối (giờ, số dòng sổ, số dòng đổi).
--   registry_projects      — view 18 cột được phép rời máy; sync-cloud chép thành BẢNG cùng tên trên cloud (DDL cloud ở
--                            docs/ops/cloud-schema-catchup-2026-12-21-so-du-an.sql, cần lời riêng của Mạnh).
-- RESO DD 2.1 (tra 21/12): name ≈ SubdivisionName · city ≈ City · iso_region ≈ StateOrProvince · investor ≈ BuilderName ·
-- development_status ≈ DevelopmentStatus · modified_at ≈ ModificationTimestamp (đều ở Building). alternate_names, unit_count,
-- catalog_tier, status, merged_into không có trong DD: khai ở pipeline/mappings.yaml `api_extensions.project`; status theo khung
-- ObjectStatus của ADR-0016 §3.
-- KHÔNG sync cloud: hai bảng danh_ba_so_du_an*. Không khoá ngoại tới asset_nodes: sổ phải sống cả khi nút bị xoá.
-- Áp lại được. Lùi: db/migrations/lui/lui-180.sql (mất giờ đổi và mã của dự án đã hết tin: sao lưu bảng trước).

CREATE TABLE IF NOT EXISTS danh_ba_so_du_an (
  project_node_id    bigint PRIMARY KEY,
  name               text NOT NULL,
  slug               text NOT NULL,
  alternate_names    text[] NOT NULL DEFAULT '{}',
  iso_region         text,
  city               text,
  building_count     integer NOT NULL,
  subzone_count      integer,
  unit_count         integer NOT NULL,
  investor           text,
  legal_status       text,
  project_scale      text,
  development_status text,
  sales_status       text,
  catalog_tier       text,
  status             text NOT NULL CHECK (status IN ('active', 'merged', 'retired')),
  merged_into        bigint,
  modified_at        timestamptz(3) NOT NULL,
  ten_cu             text[] NOT NULL DEFAULT '{}',
  lan_dau            timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT danh_ba_so_du_an_gop_chk CHECK ((status = 'merged') = (merged_into IS NOT NULL))
);
COMMENT ON TABLE danh_ba_so_du_an IS
  'PB41: sổ dự án từng công bố, mỗi dự án một dòng, không xoá; chỉ pipeline/lam-tuoi-so-du-an.mjs ghi; không sync cloud nguyên bảng';

CREATE TABLE IF NOT EXISTS danh_ba_so_du_an_phien (
  mot_dong boolean PRIMARY KEY DEFAULT true CHECK (mot_dong),
  lam_luc  timestamptz NOT NULL,
  so_dong  integer NOT NULL,
  so_doi   integer NOT NULL
);
COMMENT ON TABLE danh_ba_so_du_an_phien IS 'PB41: lượt làm tươi cuối của danh_ba_so_du_an; chỉ máy thu';

CREATE OR REPLACE VIEW registry_projects AS
SELECT project_node_id, name, slug, alternate_names, iso_region, city, building_count, subzone_count, unit_count, investor,
       legal_status, project_scale, development_status, sales_status, catalog_tier, status, merged_into, modified_at
  FROM danh_ba_so_du_an;
COMMENT ON VIEW registry_projects IS
  'PB41: 18 cột của sổ dự án được phép rời máy; sync-cloud chép thành bảng cùng tên, /v1/projects đọc';
