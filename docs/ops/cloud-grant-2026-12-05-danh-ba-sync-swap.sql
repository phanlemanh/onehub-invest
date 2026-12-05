-- cloud-grant-2026-12-05-danh-ba-sync-swap.sql — DN4 danh-ba-len-cloud: quyền của role sync_swap (HT47, migration 139) trên mười bảng danh
-- bạ của cloud-schema-catchup-2026-12-05-danh-ba.sql. Áp CHỈ theo _acceptance/danh-ba-len-cloud/ap.md, SAU tệp DDL và khi có lời riêng của
-- Mạnh cho việc cấp quyền role trên cloud (tách khỏi lời DDL, như VT1).
-- Lùi: REVOKE ALL ON buildings, stacks, units, registry_object_aliases, project_links, s08_project_links, s10_project_links,
--      project_link_rules, toa_nut_vung, registry_catalog_counts FROM sync_swap;
-- Bước tráo đi pooler bằng role sync_swap: cấp đúng quyền 139 cấp cho bảng FILL thường (đọc, chèn, xoá; không UPDATE vì không bảng nào là
-- bảng giữ-chỗ). Thiếu tệp này thì lượt tráo đầu sau khi áp DDL hỏng «permission denied».
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    GRANT SELECT, INSERT, DELETE ON buildings, stacks, units, registry_object_aliases, project_links, s08_project_links, s10_project_links,
      project_link_rules, toa_nut_vung, registry_catalog_counts TO sync_swap;
  END IF;
END $$;
