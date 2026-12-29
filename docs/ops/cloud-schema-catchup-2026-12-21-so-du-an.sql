-- cloud-schema-catchup-2026-12-21-so-du-an.sql — PB41 data-api-du-an-cho-inventory: bảng registry_projects cho cloud (Supabase), sổ dự
-- án mà /v1/projects của data-api đọc. Cột bằng view registry_projects của db/migrations/180_so_du_an_cong_khai.sql (máy thu là VIEW,
-- cloud là BẢNG; sync-cloud ghi theo khoá project_node_id). Áp CHỈ theo _acceptance/data-api-du-an-cho-inventory/ap.md, sau khi PR gộp,
-- qua Management API, khi có lời riêng của Mạnh gõ ở phiên giữ việc.
-- Trước khi áp, sync-cloud bỏ qua bảng này (BANG_TUY_CHON) với một dòng. Bản data-api 0.2.0 không đọc bảng này; từ 0.3.0, chưa có bảng
-- hay bảng rỗng thì /v1/projects trả 503 DIRECTORY_UNAVAILABLE. Vì vậy phải áp tệp này và đợi lượt sync chép đủ dòng trước khi đẩy data-api 0.3.0.
-- Không khoá ngoại: sổ giữ cả dự án đã gộp, đã ngừng. Quyền đọc: data-api đọc bằng chủ bảng, không mở cho anon, authenticated. Áp lại được.
-- Lùi: DROP TABLE IF EXISTS registry_projects; (không bảng nào tham chiếu; máy thu còn nguyên sổ, lượt sync sau bỏ qua bảng).

CREATE TABLE IF NOT EXISTS registry_projects (
  project_node_id     bigint PRIMARY KEY,
  name                text NOT NULL,
  slug                text NOT NULL,
  alternate_names     text[] NOT NULL,
  iso_region          text,
  city                text,
  building_count      integer NOT NULL,
  subzone_count       integer,
  unit_count          integer NOT NULL,
  investor            text,
  legal_status        text,
  project_scale       text,
  development_status  text,
  sales_status        text,
  catalog_tier        text,
  status              text NOT NULL CHECK (status IN ('active', 'merged', 'retired')),
  merged_into         bigint,
  modified_at         timestamptz(3) NOT NULL
);

REVOKE ALL ON registry_projects FROM anon, authenticated;

-- Quyền của role sync_swap nằm ở tệp riêng cloud-grant-2026-12-21-so-du-an-sync-swap.sql (ap.md, cùng lời riêng).

COMMENT ON TABLE registry_projects IS
  'PB41: sổ dự án từng công bố, kèm trạng thái và giờ đổi; chép từ view registry_projects của máy thu mỗi lượt sync';
