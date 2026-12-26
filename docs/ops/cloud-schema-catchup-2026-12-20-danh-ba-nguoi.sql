-- Lùi: DROP TABLE IF EXISTS parties, party_aliases, party_roles, party_contacts, party_activity_stats, party_activity_weeks; DROP INDEX IF EXISTS sale_offers_nguon_khoa_idx; ALTER TABLE sale_offers DROP COLUMN IF EXISTS originating_system_key;
-- cloud-schema-catchup-2026-12-20-danh-ba-nguoi.sql — NG5 danh-ba-nguoi-len-cloud: sáu bảng danh bạ Người cho cloud (Supabase), đọc ở
-- /ops/people và hồ sơ một người (vai ops trở lên). Cột bằng đúng CLOUD_ALLOW của pipeline/sync-cloud.mjs (BANG_NGUOI); máy thu:
-- party_aliases là VIEW của db/migrations/177_party_aliases.sql, năm bảng kia là bảng 055, 079, 151. Cloud là BẢNG — sync-cloud nạp lại.
-- Áp CHỈ theo _acceptance/danh-ba-nguoi-len-cloud/ap.md, sau khi PR gộp, qua Management API, khi có lời riêng của Mạnh (DDL cloud).
-- Trước khi áp, sync-cloud bỏ qua sáu bảng (BANG_TUY_CHON) với một dòng mỗi bảng.
-- Không khoá ngoại (sync tráo từng bảng; khoá ngoại tới parties buộc thứ tự tráo mà không thêm bảo đảm nào — máy thu đã có khoá ngoại).
-- Không CHECK enum: sổ từ vựng máy thu đổi trước thì cloud từ chối cả lượt; cổng dữ liệu là máy thu và bộ soát leakGate.
-- party_aliases.value cho NULL: bí danh tên chứa tên nguồn thật về NULL trước khi rời máy (AGENTS.md luật 6, lời 02/11).
-- Không cột nào khớp mẫu cấm ngày sinh, giới tính, mã tài khoản Zalo (MAU_COT_CAM); run_id của party_roles, party_contacts ở lại máy.
-- Áp lại được.

CREATE TABLE IF NOT EXISTS parties (
  party_key   text PRIMARY KEY,
  status      text NOT NULL,
  merged_into text,
  source      text NOT NULL,
  created_at  timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS party_aliases (
  id         bigint PRIMARY KEY,
  object_key text NOT NULL,
  kind       text NOT NULL,
  value      text,
  source     text NOT NULL,
  first_seen timestamptz NOT NULL,
  retired_at timestamptz
);

CREATE TABLE IF NOT EXISTS party_roles (
  id             bigint PRIMARY KEY,
  party_key      text NOT NULL,
  role           text NOT NULL,
  subject_key    text NOT NULL,
  evidence_tier  text NOT NULL,
  method         text NOT NULL,
  evidence       jsonb NOT NULL,
  observed_at    timestamptz NOT NULL,
  retracted_at   timestamptz,
  retract_reason text
);

CREATE TABLE IF NOT EXISTS party_contacts (
  id             bigint PRIMARY KEY,
  party_key      text NOT NULL,
  kind           text NOT NULL,
  value          text NOT NULL,
  evidence_tier  text NOT NULL,
  method         text NOT NULL,
  rule_id        text NOT NULL,
  evidence       jsonb NOT NULL,
  observed_at    timestamptz NOT NULL,
  created_at     timestamptz NOT NULL,
  retracted_at   timestamptz,
  retract_reason text
);

CREATE TABLE IF NOT EXISTS party_activity_stats (
  party_key            text PRIMARY KEY,
  source               text NOT NULL,
  n_offers_active      integer NOT NULL,
  n_offers_unknown     integer NOT NULL,
  n_offers_retired     integer NOT NULL,
  n_sale_active        integer NOT NULL,
  n_rent_active        integer NOT NULL,
  n_offers_new_30d     integer NOT NULL,
  first_seen           timestamptz,
  last_seen            timestamptz,
  main_area_id         text,
  main_area_offers     integer,
  n_areas              integer,
  main_project_node_id bigint,
  main_project_offers  integer,
  n_projects           integer,
  sale_price_p25       numeric,
  sale_price_p50       numeric,
  sale_price_p75       numeric,
  rent_price_p25       numeric,
  rent_price_p50       numeric,
  rent_price_p75       numeric,
  active_weeks_13      integer NOT NULL,
  contact_level        text NOT NULL,
  potential_score      numeric(4,3) NOT NULL,
  potential_evidence   jsonb NOT NULL,
  as_of                date NOT NULL,
  run_id               text NOT NULL
);

CREATE TABLE IF NOT EXISTS party_activity_weeks (
  party_key    text NOT NULL,
  week_start   date NOT NULL,
  n_new_offers integer NOT NULL,
  n_new_sale   integer NOT NULL,
  n_new_rent   integer NOT NULL,
  as_of        date NOT NULL,
  run_id       text NOT NULL,
  PRIMARY KEY (party_key, week_start)
);

-- Khoá tin tại nguồn: party_roles.subject_key = <S0x>:<originating_system_key> nối sang tin trên cloud (hồ sơ một người, mục Tin).
ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS originating_system_key text;

CREATE INDEX IF NOT EXISTS party_aliases_object_key_idx ON party_aliases (object_key);
CREATE INDEX IF NOT EXISTS party_aliases_kind_value_idx ON party_aliases (kind, value);
CREATE INDEX IF NOT EXISTS party_roles_party_key_idx ON party_roles (party_key);
CREATE INDEX IF NOT EXISTS party_contacts_party_key_idx ON party_contacts (party_key);
CREATE INDEX IF NOT EXISTS sale_offers_nguon_khoa_idx ON sale_offers (source, originating_system_key);

REVOKE ALL ON parties, party_aliases, party_roles, party_contacts, party_activity_stats, party_activity_weeks FROM anon, authenticated;

-- Nhãn ref_lookup mà app/src/lib/ops/people*.ts đọc (055, 060, 079, 082, 151 ở máy thu). Nhãn kind, property_type cloud đã có từ 043.
INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('registry_status', 'active', NULL, 'Đang dùng', true, 1),
  ('registry_status', 'merged', NULL, 'Đã gộp', true, 2),
  ('registry_status', 'split', NULL, 'Đã tách', true, 3),
  ('registry_status', 'retired', NULL, 'Đã nghỉ', true, 4),
  ('alias_kind', 'tai_khoan_nguon', NULL, 'Tài khoản tại nguồn', true, 1),
  ('alias_kind', 'sdt_bam', NULL, 'SĐT băm', true, 2),
  ('alias_kind', 'ten', NULL, 'Tên hiển thị', true, 3),
  ('alias_kind', 'sdt', NULL, 'SĐT số gốc', true, 4),
  ('alias_kind', 'ma_nguon', NULL, 'Mã tại nguồn', true, 5),
  ('assertion_method', 'hitl', NULL, 'Người quyết', true, 1),
  ('assertion_method', 'source_field', NULL, 'Trường có cấu trúc của nguồn', true, 2),
  ('assertion_method', 'parser', NULL, 'Bộ đọc tin', true, 3),
  ('assertion_method', 'e1_rule', NULL, 'Luật E1', true, 4),
  ('assertion_method', 'e2_llm', NULL, 'LLM E2', true, 5),
  ('assertion_method', 'legacy', NULL, 'Giá trị có trước', true, 6),
  ('assertion_method', 'registry_inherit', NULL, 'Kế thừa từ danh bạ', true, 7),
  ('evidence_tier', 'fact', NULL, 'Sự thật', true, 1),
  ('evidence_tier', 'observed', NULL, 'Quan sát có trích dẫn', true, 2),
  ('evidence_tier', 'inferred', NULL, 'Suy luận', true, 3),
  ('registry_event_kind', 'gop', NULL, 'Gộp', true, 1),
  ('registry_event_kind', 'tach', NULL, 'Tách', true, 2),
  ('registry_event_kind', 'nghi', NULL, 'Nghỉ', true, 3),
  ('contact_kind', 'sdt', NULL, 'Số điện thoại', true, 1),
  ('contact_kind', 'chat_profile', NULL, 'Hồ sơ chat', true, 2)
ON CONFLICT (lookup_name, lookup_value) DO NOTHING;

-- Quyền của role sync_swap trên sáu bảng ở tệp riêng cloud-grant-2026-12-20-danh-ba-nguoi-sync-swap.sql (ap.md, lời riêng).
