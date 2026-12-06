-- 141_khach_api.sql — PB13 khach-api-bon-bang-va-quyen: bốn bảng khách API (khách, thoả thuận, khoá băm, lượt dùng mỗi ngày)
-- và role onehub_data_api chỉ đọc ba bảng khách, chỉ ghi bảng lượt dùng. Mặt điều khiển của data-api (ROADMAP §3 mục 65,
-- 28/11); không phải dữ liệu BĐS nên không có field RESO tương ứng. Thiết kế:
-- docs/superpowers/specs/2026-11-29-khach-api-bon-bang-va-quyen-design.md §2 (Hỏi-1..4 Mạnh duyệt theo khuyến nghị 30/11).
--
-- Áp cloud cần lời riêng của Mạnh (DDL và quyền role trên Supabase). Hàng này chỉ áp trên máy thu và DB thử.
-- Không sync cloud: pipeline/sync-cloud.mjs chỉ đẩy bảng trong CLOUD_ALLOW; bốn bảng sống trên cloud, ở máy thu có nhưng rỗng.
-- Không thuộc tầng A (AGENTS.md luật 6, sửa đổi 28/11 06:00Z). Bảng khoá không giữ khoá thô — chỉ SHA-256 hex.
-- Cách lùi: db/migrations/lui/lui-141.sql (chỉ khi bốn bảng rỗng).
--
-- Idempotent: CREATE … IF NOT EXISTS, CREATE OR REPLACE, DROP POLICY IF EXISTS rồi CREATE, GRANT/REVOKE chạy lại không đổi thêm.

SET lock_timeout = '15s';

-- Role nhóm của data-api: NOLOGIN. Đăng nhập, mật khẩu, user pooler trên cloud là việc triển khai (AH2), cần lời riêng.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'onehub_data_api') THEN
    CREATE ROLE onehub_data_api NOLOGIN;
  ELSE
    ALTER ROLE onehub_data_api NOLOGIN;
  END IF;
END $$;

-- Lớp dữ liệu của thoả thuận: không trùng phần tử (CHECK không nhận truy vấn con nên đi qua hàm bất biến).
CREATE OR REPLACE FUNCTION api_layers_khong_trung(ls text[]) RETURNS boolean
  LANGUAGE sql IMMUTABLE STRICT AS $$ SELECT count(*) = count(DISTINCT x) FROM unnest(ls) AS x $$;

-- Khách. status = disabled là chỗ «owner tắt được từng khách» (mục 65 câu 7).
CREATE TABLE IF NOT EXISTS api_clients (
  id            uuid        NOT NULL DEFAULT gen_random_uuid(),
  org_name      text        NOT NULL,
  contact_name  text,
  contact_email text,
  kind          text        NOT NULL,
  status        text        NOT NULL DEFAULT 'active',
  notes         text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  created_by    text        NOT NULL,
  CONSTRAINT api_clients_pkey PRIMARY KEY (id),
  CONSTRAINT api_clients_org_name_check CHECK (length(btrim(org_name)) > 0),
  CONSTRAINT api_clients_kind_check CHECK (kind IN ('internal', 'partner')),
  CONSTRAINT api_clients_status_check CHECK (status IN ('active', 'disabled'))
);

-- Thoả thuận (Hỏi-1: mỗi lần đổi điều khoản là một dòng mới, dòng cũ đóng bằng valid_to; Hỏi-3: lớp và hai hạn mức ở đây,
-- khoá của khách thừa hưởng).
CREATE TABLE IF NOT EXISTS api_agreements (
  id                  uuid        NOT NULL DEFAULT gen_random_uuid(),
  client_id           uuid        NOT NULL,
  layers              text[]      NOT NULL,
  daily_call_quota    integer     NOT NULL,
  daily_contact_quota integer     NOT NULL,
  valid_from          timestamptz NOT NULL DEFAULT now(),
  valid_to            timestamptz,
  document_ref        text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  created_by          text        NOT NULL,
  CONSTRAINT api_agreements_pkey PRIMARY KEY (id),
  CONSTRAINT api_agreements_client_id_fkey FOREIGN KEY (client_id) REFERENCES api_clients (id) ON DELETE RESTRICT,
  CONSTRAINT api_agreements_layers_nonempty_check CHECK (cardinality(layers) > 0),
  CONSTRAINT api_agreements_layers_known_check CHECK (layers <@ ARRAY['L0', 'L1', 'L2', 'L3']::text[]),
  CONSTRAINT api_agreements_layers_distinct_check CHECK (api_layers_khong_trung(layers)),
  CONSTRAINT api_agreements_daily_call_quota_check CHECK (daily_call_quota > 0),
  CONSTRAINT api_agreements_daily_contact_quota_check CHECK (daily_contact_quota >= 0),
  CONSTRAINT api_agreements_valid_range_check CHECK (valid_to IS NULL OR valid_to > valid_from)
);
-- Mỗi khách đúng một thoả thuận đang hiệu lực.
CREATE UNIQUE INDEX IF NOT EXISTS api_agreements_one_active_idx ON api_agreements (client_id) WHERE valid_to IS NULL;

-- Khoá băm (Hỏi-4: SHA-256 hex của khoá đầy đủ do máy sinh 256 bit ngẫu nhiên; Hỏi-2: expires_at trống = không hạn).
-- Thu hồi = điền revoked_at, không xoá dòng (lượt dùng cũ vẫn trỏ được).
CREATE TABLE IF NOT EXISTS api_keys (
  id         uuid        NOT NULL DEFAULT gen_random_uuid(),
  client_id  uuid        NOT NULL,
  key_prefix text        NOT NULL,
  key_hash   text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by text        NOT NULL,
  expires_at timestamptz,
  revoked_at timestamptz,
  revoked_by text,
  CONSTRAINT api_keys_pkey PRIMARY KEY (id),
  CONSTRAINT api_keys_client_id_fkey FOREIGN KEY (client_id) REFERENCES api_clients (id) ON DELETE RESTRICT,
  CONSTRAINT api_keys_key_hash_key UNIQUE (key_hash),
  CONSTRAINT api_keys_key_hash_check CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  CONSTRAINT api_keys_key_prefix_check CHECK (length(key_prefix) BETWEEN 8 AND 16),
  CONSTRAINT api_keys_revoked_by_check CHECK (revoked_at IS NULL OR (revoked_by IS NOT NULL AND length(btrim(revoked_by)) > 0))
);

-- Lượt dùng theo ngày (giờ Việt Nam — PB15 chốt cách tính). PB15 ghi bằng INSERT … ON CONFLICT (key_id, day) DO UPDATE.
CREATE TABLE IF NOT EXISTS api_usage_daily (
  key_id           uuid        NOT NULL,
  day              date        NOT NULL,
  calls            integer     NOT NULL DEFAULT 0,
  contact_listings integer     NOT NULL DEFAULT 0,
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT api_usage_daily_pkey PRIMARY KEY (key_id, day),
  CONSTRAINT api_usage_daily_key_id_fkey FOREIGN KEY (key_id) REFERENCES api_keys (id) ON DELETE RESTRICT,
  CONSTRAINT api_usage_daily_calls_check CHECK (calls >= 0),
  CONSTRAINT api_usage_daily_contact_listings_check CHECK (contact_listings >= 0)
);

-- Quyền: SELECT ba bảng khách; SELECT, INSERT, UPDATE bảng lượt dùng (SELECT bắt buộc để ON CONFLICT DO UPDATE SET calls =
-- api_usage_daily.calls + 1 chạy). Không DELETE, không TRUNCATE ở đâu; không ghi bảng nào khác của public.
GRANT USAGE ON SCHEMA public TO onehub_data_api;
GRANT SELECT ON api_clients, api_agreements, api_keys TO onehub_data_api;
GRANT SELECT, INSERT, UPDATE ON api_usage_daily TO onehub_data_api;
GRANT EXECUTE ON FUNCTION api_layers_khong_trung(text[]) TO onehub_data_api;

-- Khoá hàng ở MỌI DB (cùng lệ 037): RLS bật, policy chỉ cho onehub_data_api. Role khác (anon, authenticated nếu có) bị từ chối
-- mọi dòng; chủ bảng vẫn đọc ghi vì không FORCE.
ALTER TABLE api_clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_agreements ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_usage_daily ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_data_api_select ON api_clients;
CREATE POLICY p_data_api_select ON api_clients FOR SELECT TO onehub_data_api USING (true);
DROP POLICY IF EXISTS p_data_api_select ON api_agreements;
CREATE POLICY p_data_api_select ON api_agreements FOR SELECT TO onehub_data_api USING (true);
DROP POLICY IF EXISTS p_data_api_select ON api_keys;
CREATE POLICY p_data_api_select ON api_keys FOR SELECT TO onehub_data_api USING (true);
DROP POLICY IF EXISTS p_data_api_select ON api_usage_daily;
CREATE POLICY p_data_api_select ON api_usage_daily FOR SELECT TO onehub_data_api USING (true);
DROP POLICY IF EXISTS p_data_api_insert ON api_usage_daily;
CREATE POLICY p_data_api_insert ON api_usage_daily FOR INSERT TO onehub_data_api WITH CHECK (true);
DROP POLICY IF EXISTS p_data_api_update ON api_usage_daily;
CREATE POLICY p_data_api_update ON api_usage_daily FOR UPDATE TO onehub_data_api USING (true) WITH CHECK (true);

-- Supabase cấp anon/authenticated quyền trên bảng mới ở public (037 đo 23/10): bảng khoá băm không được phơi qua PostgREST dù
-- một giây. DB không có role anon (máy thu, DB thử) → bỏ qua.
DO $$
DECLARE
  roles text;
BEGIN
  SELECT string_agg(quote_ident(rolname), ', ' ORDER BY rolname) INTO roles
    FROM pg_roles WHERE rolname IN ('anon', 'authenticated');
  IF roles IS NULL THEN
    RAISE NOTICE '141: không có role anon/authenticated — bỏ qua REVOKE';
    RETURN;
  END IF;
  EXECUTE format('REVOKE ALL ON api_clients, api_agreements, api_keys, api_usage_daily FROM %s', roles);
  EXECUTE format('REVOKE ALL ON FUNCTION api_layers_khong_trung(text[]) FROM %s', roles);
END $$;
