-- cloud-grant-2026-12-02-media-public-sync-swap.sql — AC1 anh-tin-cong-khai: quyền của role sync_swap (HT47, migration 139) trên
-- media_public. Áp SAU tệp DDL cloud-schema-catchup-2026-12-02-media-public.sql và khi có lời riêng của Mạnh (cấp quyền role trên cloud).
-- Cùng khuôn VT1 (cloud-grant-2026-12-01-gan-tin-sync-swap.sql): đọc, chèn, xoá; không UPDATE vì không phải bảng giữ-chỗ. Thiếu tệp
-- này thì lượt tráo đầu sau khi áp DDL hỏng «permission denied».
-- Lùi: REVOKE ALL ON media_public FROM sync_swap;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    GRANT SELECT, INSERT, DELETE ON media_public TO sync_swap;
  END IF;
END $$;
