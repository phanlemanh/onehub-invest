-- Kiểm sau khi áp 141 lên cloud (chỉ đọc catalog). Một dòng, so từng cột với kỳ vọng trong ap-cloud.md «Lệnh kiểm sau».
SELECT (SELECT string_agg(tablename || '=' || tableowner || '/rls=' || rowsecurity::text, ' ' ORDER BY tablename)
          FROM pg_tables WHERE schemaname = 'public' AND tablename LIKE 'api\_%') AS chu_bang,
       (SELECT count(*) FROM pg_policies WHERE schemaname = 'public' AND tablename LIKE 'api\_%') AS policy,
       (SELECT rolcanlogin::text || '/' || rolbypassrls::text FROM pg_roles WHERE rolname = 'onehub_data_api') AS role_login_bypass,
       (SELECT string_agg(r || '.' || t || '='
                 || (CASE WHEN has_table_privilege(r, 'public.' || t, 'SELECT') THEN 'S' ELSE '-' END)
                 || (CASE WHEN has_table_privilege(r, 'public.' || t, 'INSERT') THEN 'I' ELSE '-' END)
                 || (CASE WHEN has_table_privilege(r, 'public.' || t, 'UPDATE') THEN 'U' ELSE '-' END)
                 || (CASE WHEN has_table_privilege(r, 'public.' || t, 'DELETE') THEN 'D' ELSE '-' END), ' ' ORDER BY r, t)
          FROM unnest(ARRAY['anon', 'authenticated', 'onehub_data_api']) r,
               unnest(ARRAY['api_agreements', 'api_clients', 'api_keys', 'api_usage_daily']) t) AS ma_tran,
       (SELECT md5(coalesce(string_agg(grantee || ':' || table_name || ':' || privilege_type, ',' ORDER BY 1), ''))
          FROM information_schema.role_table_grants
         WHERE table_schema = 'public'
           AND table_name NOT IN ('api_clients', 'api_agreements', 'api_keys', 'api_usage_daily')) AS quyen_khac_md5,
       (SELECT (SELECT count(*) FROM api_clients) + (SELECT count(*) FROM api_agreements)
             + (SELECT count(*) FROM api_keys) + (SELECT count(*) FROM api_usage_daily)) AS so_dong;
