-- cloud-grant-2026-12-21-so-du-an-sync-swap.sql — PB41 data-api-du-an-cho-inventory: quyền của role sync_swap (HT47, migration 139) trên
-- bảng registry_projects. Áp CHỈ theo _acceptance/data-api-du-an-cho-inventory/ap.md, SAU tệp DDL, khi có lời riêng của Mạnh.
-- Lùi: REVOKE ALL ON registry_projects FROM sync_swap;
-- Đúng quyền 139 cấp cho bảng thường (đọc, chèn, xoá; không UPDATE). Thiếu thì lượt tráo đầu sau khi áp hỏng «permission denied».
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    GRANT SELECT, INSERT, DELETE ON registry_projects TO sync_swap;
  END IF;
END $$;
