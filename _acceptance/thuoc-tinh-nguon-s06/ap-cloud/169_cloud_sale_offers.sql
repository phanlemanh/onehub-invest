-- TS1 (thuoc-tinh-nguon-s06) — DDL cloud: ba cột theo tin đăng trên bảng sale_offers của Supabase.
-- Chỉ chạy sau khi PR gộp, từ main, theo ap-cloud/ap.md (lời Hỏi-2 của Mạnh 05/12). Không chạy trong vòng phát triển.
ALTER TABLE public.sale_offers ADD COLUMN IF NOT EXISTS direction_faces text;
ALTER TABLE public.sale_offers ADD COLUMN IF NOT EXISTS furnished text;
ALTER TABLE public.sale_offers ADD COLUMN IF NOT EXISTS documents_available text;
