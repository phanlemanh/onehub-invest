-- cloud-grant-2026-12-20-danh-ba-nguoi-sync-swap.sql — NG5 danh-ba-nguoi-len-cloud: quyền của role sync_swap (HT47, migration 139) trên
-- sáu bảng Người. Áp CHỈ theo _acceptance/danh-ba-nguoi-len-cloud/ap.md, SAU tệp DDL, khi có lời riêng của Mạnh (quyền role trên cloud).
-- Lùi: REVOKE ALL ON parties, party_aliases, party_roles, party_contacts, party_activity_stats, party_activity_weeks FROM sync_swap;
-- Cấp đúng quyền 139 cấp cho bảng FILL thường (đọc, chèn, xoá; không UPDATE). Thiếu thì lượt tráo đầu sau khi áp hỏng «permission denied».
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    GRANT SELECT, INSERT, DELETE ON parties, party_aliases, party_roles, party_contacts, party_activity_stats, party_activity_weeks TO sync_swap;
  END IF;
END $$;
