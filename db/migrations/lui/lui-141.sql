-- lui-141.sql — lùi 141_khach_api.sql (PB13 khach-api-bon-bang-va-quyen). Chỉ chạy trên DB máy thu hay DB thử khi bốn bảng rỗng;
-- trên Supabase cần lời riêng của Mạnh như chính 141.
--
-- Xoá bốn bảng theo thứ tự FK (policy và quyền trên bảng đi theo bảng), hàm kiểm lớp, quyền schema của role trong database này.
-- Role onehub_data_api có phạm vi cả cụm (dùng chung với các DB thử khác trên :5433): DROP ROLE CHỈ khi role không còn quyền,
-- policy hay đối tượng ở database nào khác — còn thì in một dòng «role còn dùng ở <db>» và dừng, không lỗi, không xoá.

DO $$
DECLARE
  n bigint;
BEGIN
  IF to_regclass('public.api_clients') IS NOT NULL THEN
    EXECUTE 'SELECT (SELECT count(*) FROM api_clients) + (SELECT count(*) FROM api_agreements)
                  + (SELECT count(*) FROM api_keys) + (SELECT count(*) FROM api_usage_daily)' INTO n;
    IF n > 0 THEN
      RAISE EXCEPTION 'lui-141: bốn bảng khách API còn % dòng — không lùi khi có dữ liệu', n;
    END IF;
  END IF;
END $$;

DROP TABLE IF EXISTS api_usage_daily;
DROP TABLE IF EXISTS api_keys;
DROP TABLE IF EXISTS api_agreements;
DROP TABLE IF EXISTS api_clients;
DROP FUNCTION IF EXISTS api_layers_khong_trung(text[]);

DO $$
DECLARE
  r oid;
  con text;
BEGIN
  SELECT oid INTO r FROM pg_roles WHERE rolname = 'onehub_data_api';
  IF r IS NULL THEN
    RETURN;
  END IF;
  EXECUTE 'REVOKE ALL ON SCHEMA public FROM onehub_data_api';
  -- Còn phụ thuộc (quyền, policy, chủ đối tượng) ở database khác của cụm?
  SELECT string_agg(DISTINCT d.datname, ', ' ORDER BY d.datname) INTO con
    FROM pg_shdepend s JOIN pg_database d ON d.oid = s.dbid
   WHERE s.refclassid = 'pg_authid'::regclass AND s.refobjid = r AND d.datname <> current_database();
  IF con IS NOT NULL THEN
    RAISE NOTICE 'lui-141: role còn dùng ở %', con;
    RETURN;
  END IF;
  -- Còn phụ thuộc trong chính database này (đối tượng ngoài hàng) thì cũng giữ role.
  IF EXISTS (SELECT 1 FROM pg_shdepend s WHERE s.refclassid = 'pg_authid'::regclass AND s.refobjid = r
              AND s.dbid = (SELECT oid FROM pg_database WHERE datname = current_database())) THEN
    RAISE NOTICE 'lui-141: role còn dùng ở %', current_database();
    RETURN;
  END IF;
  EXECUTE 'DROP ROLE onehub_data_api';
END $$;
