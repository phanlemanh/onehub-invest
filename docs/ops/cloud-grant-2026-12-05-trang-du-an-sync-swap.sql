-- cloud-grant-2026-12-05-trang-du-an-sync-swap.sql — DA13: quyền của role sync_swap (bước tráo của sync-cloud) trên bảng mới.
-- Tách khỏi tệp DDL vì cấp quyền role trên cloud là lời riêng của Mạnh (ap.md bước 1c). Bảng nạp lại trọn mỗi lượt: đọc, chèn,
-- xoá; không UPDATE. Lùi: REVOKE ALL ON project_public_profiles FROM sync_swap;

GRANT SELECT, INSERT, DELETE ON project_public_profiles TO sync_swap;
