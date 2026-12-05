-- lui.sql — lùi migration 166_gan_tin_bang_tinh_san.sql (NG1 noi-gan-doc-theo-mot-tin) trên DB máy thu.
-- Bảng là dữ liệu suy ra từ view, không cần sao dữ liệu. Sau lùi, bước lam-tuoi-gan-tin của cloud-sync tự «bỏ qua» (thiếu hàm).
BEGIN;
DROP FUNCTION IF EXISTS lam_tuoi_offer_registry_link();
DO $$
BEGIN
  IF (SELECT relkind FROM pg_class WHERE oid = to_regclass('public.offer_registry_link')) = 'r' THEN
    DROP TABLE offer_registry_link;
  END IF;
  IF to_regclass('public.v_offer_registry_link') IS NOT NULL AND to_regclass('public.offer_registry_link') IS NULL THEN
    ALTER VIEW v_offer_registry_link RENAME TO offer_registry_link;
    COMMENT ON VIEW offer_registry_link IS
      'VT1: nơi gắn danh bạ đã phân xử của mỗi tin sống (UPI, SubId, mức gắn, cờ xung đột); chỉ đọc, sync-cloud chép thành bảng trên cloud';
  END IF;
END $$;
COMMIT;
