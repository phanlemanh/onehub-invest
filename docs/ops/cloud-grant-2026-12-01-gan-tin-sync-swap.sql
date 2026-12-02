-- cloud-grant-2026-12-01-gan-tin-sync-swap.sql — VT1 gan-tin-len-cloud: quyền của role sync_swap (HT47, migration 139) trên hai bảng
-- mới. Áp CHỈ theo _acceptance/gan-tin-len-cloud/ap.md bước 1c, SAU tệp DDL và khi có lời riêng (b) của Mạnh (cấp quyền role trên cloud).
-- Lùi: REVOKE ALL ON registry_buildings, offer_registry_link FROM sync_swap;
-- Bước tráo đi pooler bằng role sync_swap (HT47, migration 139): cấp đúng quyền 139 cấp cho bảng FILL thường (đọc, chèn, xoá; không
-- UPDATE vì hai bảng không phải bảng giữ-chỗ). Thiếu dòng này thì lượt tráo đầu sau khi áp hỏng «permission denied».
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    GRANT SELECT, INSERT, DELETE ON registry_buildings, offer_registry_link TO sync_swap;
  END IF;
END $$;
