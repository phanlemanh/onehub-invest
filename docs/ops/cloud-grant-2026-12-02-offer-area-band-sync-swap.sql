-- cloud-grant-2026-12-02-offer-area-band-sync-swap.sql — GC3: quyền của role tráo sync_swap (migration 139) trên offer_area_band.
-- Áp ngay sau tệp DDL, theo ap.md bước cấp quyền (lời Hỏi-5 của Mạnh). Đúng ba quyền buildSwapSql cần: SELECT, INSERT, DELETE.
-- Lùi: REVOKE ALL ON offer_area_band FROM sync_swap;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sync_swap') THEN
    GRANT SELECT, INSERT, DELETE ON offer_area_band TO sync_swap;
  END IF;
END $$;
