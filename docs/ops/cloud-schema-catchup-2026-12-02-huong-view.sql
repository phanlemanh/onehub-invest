-- cloud-schema-catchup-2026-12-02-huong-view.sql — CG12 huong-view-noi-that: bốn cột lọc của tin trên cloud (Supabase).
-- Cùng kiểu với db/migrations/161_huong_view_noi_that.sql §3 (cloud giữ sale_offers là bảng thường, sync đổ từ view máy thu).
-- Áp: hồ sơ áp sau Cổng Bằng chứng (Hỏi-2, Mạnh 02/12 «có, áp DDL bốn cột lên Supabase sau Cổng Bằng chứng»), qua Management API.
-- Trước khi áp, sync-cloud bỏ bốn cột với dòng «lệch schema: cloud thiếu cột», /ops/deals trên cloud ẩn bốn ô lọc.
-- Lùi: ALTER TABLE sale_offers DROP COLUMN IF EXISTS <cột> cho từng cột dưới.

ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS direction_faces text;
ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS furnished text;
ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS legal_status text;
ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS "view" text[];
