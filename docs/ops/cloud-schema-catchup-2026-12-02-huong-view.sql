-- cloud-schema-catchup-2026-12-02-huong-view.sql — CG12 huong-view-noi-that: cột view của tin trên cloud (Supabase).
-- Cùng kiểu với db/migrations/170_view_cua_tin.sql §3 (cloud giữ sale_offers là bảng thường, sync đổ từ view máy thu). Ba cột
-- hướng, nội thất, pháp lý (direction_faces, furnished, documents_available) là của TS1 (169), áp theo hồ sơ áp cloud của TS1.
-- Áp: hồ sơ áp sau Cổng Bằng chứng (Hỏi-2, Mạnh 02/12 «có, áp DDL bốn cột lên Supabase sau Cổng Bằng chứng»), qua Management API.
-- Trước khi áp, sync-cloud bỏ cột với dòng «lệch schema: cloud thiếu cột», /ops/deals trên cloud ẩn bốn ô lọc.
-- Lùi: ALTER TABLE sale_offers DROP COLUMN IF EXISTS "view".

ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS "view" text[];
