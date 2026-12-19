-- cloud-schema-catchup-2026-12-02-media-public.sql — AC1 anh-tin-cong-khai: bảng media_public cho cloud (Supabase).
-- Cùng khuôn với db/migrations/157_media_public.sql phần media_public; khác đúng một chỗ: không khoá ngoại tới bảng tin (cloud giữ
-- sale_offers là bảng thường, sync chép bảng con như property_offers). media_anh_kiem KHÔNG lên cloud (Hỏi-5).
-- Áp sau Cổng Bằng chứng (Hỏi-1, Mạnh 02/12) qua Management API. Trước khi áp, sync bỏ bảng này với một dòng (BANG_TUY_CHON).
-- Quyền: thu quyền anon, authenticated cùng khuôn hai catch-up trước (gan-tin, 043) — bảng ở schema public không RLS, đặc quyền
-- mặc định của Supabase cho hai role ấy ghi, xoá được qua PostgREST. Quyền của sync_swap ở tệp riêng
-- cloud-grant-2026-12-02-media-public-sync-swap.sql (cần lời riêng của Mạnh, như VT1).
-- Lùi: DROP TABLE IF EXISTS media_public;

CREATE TABLE IF NOT EXISTS media_public (
  media_key               text PRIMARY KEY CONSTRAINT media_public_key_mo CHECK (media_key ~ '^[A-Za-z0-9_-]{22}$'),
  originating_system_name text NOT NULL CONSTRAINT media_public_ma_nguon CHECK (originating_system_name ~ '^S[0-9]{2}$'),
  resource_record_key     text NOT NULL,
  media_order             integer NOT NULL CONSTRAINT media_public_order_nonneg CHECK (media_order >= 0),
  object_key              text NOT NULL CONSTRAINT media_public_object_key CHECK (object_key ~ '^[A-Za-z0-9_-]{8,128}\.webp$'),
  image_width             integer NOT NULL CONSTRAINT media_public_width CHECK (image_width > 0),
  image_height            integer NOT NULL CONSTRAINT media_public_height CHECK (image_height > 0),
  created_at              timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT media_public_mot_anh UNIQUE (originating_system_name, resource_record_key, media_order)
);

REVOKE ALL ON media_public FROM anon, authenticated;
