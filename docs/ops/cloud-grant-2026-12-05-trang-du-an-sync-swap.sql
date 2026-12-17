-- cloud-grant-2026-12-05-trang-du-an-sync-swap.sql — DA13: quyền của role sync_swap (bước tráo của sync-cloud) trên bảng mới.
-- Tách khỏi tệp DDL vì cấp quyền role trên cloud là lời riêng của Mạnh (ap.md bước 1c). Áp SAU tệp DDL. Bảng thường (không giữ-chỗ),
-- lượt tráo xoá rồi chèn theo khoá: đọc, chèn, xoá; không UPDATE (cùng khuôn cloud-grant-2026-12-01-gan-tin-sync-swap.sql, migration 139). Thiếu dòng này thì lượt
-- tráo đầu sau khi áp hỏng «permission denied». Áp lại được.
-- Lùi: REVOKE ALL ON project_public_profiles FROM sync_swap;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    GRANT SELECT, INSERT, DELETE ON project_public_profiles TO sync_swap;
  END IF;
END $$;
