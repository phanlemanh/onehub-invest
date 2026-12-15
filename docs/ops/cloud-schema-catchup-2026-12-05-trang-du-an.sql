-- cloud-schema-catchup-2026-12-05-trang-du-an.sql — DA13 trang-du-an-invest: bảng project_public_profiles cho cloud (Supabase).
-- Cột bằng view của db/migrations/164_project_public_profiles.sql (máy thu là VIEW, cloud là BẢNG — sync-cloud ghi theo khoá
-- project_node_id: lượt tăng dần HT10 xoá rồi chèn dòng đổi và xoá dòng vắng, lượt trọn nạp lại hết). Áp CHỈ theo _acceptance/trang-du-an-invest/ap.md, sau khi PR gộp, qua Management API, khi có lời DDL cloud của Mạnh.
-- Trước khi áp, sync-cloud bỏ qua bảng này (BANG_TUY_CHON) với một dòng cảnh báo. Không khoá ngoại (cùng lý do offer_price_rank).
-- Quyền đọc: app Invest đọc bằng role postgres qua pooler (chủ bảng, docs/ops/supabase-lock-anon-rls.md) — như sale_offers, bảng
-- KHÔNG mở cho anon, authenticated (`sync-cloud.mjs --kiem-anon` đỏ nếu mở). Áp lại được.
-- Lùi: DROP TABLE IF EXISTS project_public_profiles; (không bảng nào tham chiếu) rồi bỏ tên khỏi FILL.

CREATE TABLE IF NOT EXISTS project_public_profiles (
  project_node_id      bigint PRIMARY KEY,
  slug                 text NOT NULL UNIQUE,
  name                 text NOT NULL,
  market_area_id       text,
  ward_area_id         text,
  subzone_count        integer,
  investor             text,
  legal_status         text,
  project_scale        text,
  development_status   text CHECK (development_status IS NULL OR development_status IN ('Complete')),
  sales_status         text CHECK (sales_status IS NULL OR sales_status IN ('OnSale')),
  status_badge         text CHECK (status_badge IS NULL OR status_badge IN ('dang_mo_ban', 'da_ban_giao')),
  building_count       integer,
  cdt_price_min_vnd    numeric,
  cdt_price_max_vnd    numeric,
  cdt_price_as_of      date,
  inventory_total      integer,
  inventory_available  integer,
  inventory_as_of      date,
  eligibility_basis    text[]
);

CREATE INDEX IF NOT EXISTS project_public_profiles_market_idx ON project_public_profiles (market_area_id);

ALTER TABLE project_public_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON project_public_profiles FROM anon, authenticated;

-- Quyền của role sync_swap (bước tráo của sync-cloud) nằm ở tệp riêng cloud-grant-2026-12-05-trang-du-an-sync-swap.sql (cần lời
-- riêng, ap.md bước 1c).

COMMENT ON TABLE project_public_profiles IS
  'DA13: hồ sơ công khai mỗi dự án đạt tiêu chí mở trang Invest; chép từ view project_public_profiles của máy thu mỗi lượt sync';
