-- cloud-grant-2026-12-16-danh-ba-api-sync-swap.sql — DN4 danh-ba-len-cloud: quyền của role sync_swap (HT47, migration 139) trên bốn
-- bảng chiếu mới. Áp CHỈ theo _acceptance/danh-ba-len-cloud/ap.md, SAU tệp DDL, khi có lời riêng của Mạnh (cấp quyền role trên cloud).
-- Lùi: REVOKE ALL ON registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts FROM sync_swap;
-- Cấp đúng quyền 139 cấp cho bảng FILL thường (đọc, chèn, xoá; không UPDATE). Thiếu thì lượt tráo đầu sau khi áp hỏng «permission denied».
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    GRANT SELECT, INSERT, DELETE ON registry_building_names, registry_units, registry_code_hashes, registry_building_listing_counts TO sync_swap;
  END IF;
END $$;
