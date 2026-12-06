-- Đo đường đọc, ghi của app trên cloud bằng role thật (PB16 Ngoài-10). App Vercel nối pooler bằng user postgres.<ref> → role
-- postgres (docs/ops/supabase-lock-anon-rls.md). Khối chạy trọn chuỗi khách → thoả thuận → khoá → tắt → thu hồi → lượt dùng như
-- app/src/lib/khach-api.ts, đếm lại, rồi LUÔN kết bằng RAISE EXCEPTION: giao dịch huỷ, không dòng nào ở lại.
-- Kỳ vọng: lệnh trả LỖI có chữ «duong-app-ok role=postgres dem=1/2/1/1» (hai thoả thuận: dòng cũ đóng + dòng mới); chữ khác (permission denied, relation does not exist)
-- là đường app hỏng. Sau đó cloud-141-kiem-sau.sql phải còn so_dong = 0.
SET ROLE postgres;
DO $$
DECLARE
  c uuid := gen_random_uuid();
  k uuid := gen_random_uuid();
  dem text;
BEGIN
  INSERT INTO api_clients (id, org_name, kind, created_by) VALUES (c, 'Thử đường app', 'partner', 'ap-cloud-141');
  INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by)
    VALUES (c, ARRAY['L0', 'L1'], 1000, 0, 'ap-cloud-141');
  INSERT INTO api_keys (id, client_id, key_prefix, key_hash, created_by)
    VALUES (k, c, 'ohk_thu_ap', repeat('0', 64), 'ap-cloud-141');
  PERFORM id FROM api_clients WHERE id = c FOR UPDATE;
  PERFORM id FROM api_keys WHERE id = k AND client_id = c FOR UPDATE;
  UPDATE api_agreements SET valid_to = clock_timestamp() WHERE client_id = c AND valid_to IS NULL;
  INSERT INTO api_agreements (client_id, layers, daily_call_quota, daily_contact_quota, created_by, valid_from)
    VALUES (c, ARRAY['L0', 'L1', 'L2'], 2000, 100, 'ap-cloud-141', clock_timestamp());
  UPDATE api_keys SET expires_at = least(coalesce(expires_at, 'infinity'::timestamptz), now() + interval '24 hours') WHERE id = k;
  UPDATE api_clients SET status = 'disabled' WHERE id = c;
  UPDATE api_keys SET revoked_at = now(), revoked_by = 'ap-cloud-141' WHERE id = k;
  INSERT INTO api_usage_daily (key_id, day, calls) VALUES (k, current_date, 1);
  SELECT (SELECT count(*) FROM api_clients WHERE id = c) || '/' || (SELECT count(*) FROM api_agreements WHERE client_id = c)
         || '/' || (SELECT count(*) FROM api_keys WHERE id = k) || '/' || (SELECT count(*) FROM api_usage_daily WHERE key_id = k)
    INTO dem;
  RAISE EXCEPTION 'duong-app-ok role=% dem=%', current_user, dem;
END $$;
