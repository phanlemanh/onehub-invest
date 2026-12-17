-- Chụp trước khi áp 141 lên cloud (chỉ đọc catalog). Một dòng; lưu nguyên văn ở thư mục nháp của phiên áp.
-- Kỳ vọng trước áp: bon_bang=0, role=0. quyen_khac_md5 phải bằng giá trị cùng tên ở cloud-141-kiem-sau.sql sau áp.
SELECT now() AS luc,
       (SELECT count(*) FROM pg_tables WHERE schemaname = 'public') AS bang_public,
       (SELECT count(*) FROM pg_tables WHERE schemaname = 'public'
          AND tablename IN ('api_clients', 'api_agreements', 'api_keys', 'api_usage_daily')) AS bon_bang,
       (SELECT count(*) FROM pg_roles WHERE rolname = 'onehub_data_api') AS role,
       (SELECT md5(coalesce(string_agg(grantee || ':' || table_name || ':' || privilege_type, ',' ORDER BY 1), ''))
          FROM information_schema.role_table_grants
         WHERE table_schema = 'public'
           AND table_name NOT IN ('api_clients', 'api_agreements', 'api_keys', 'api_usage_daily')) AS quyen_khac_md5,
       current_user AS chay_bang;
