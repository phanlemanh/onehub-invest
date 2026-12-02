-- 159_nguyen_van_theo_tin.sql — PL37 hien-toa-phan-khu-nguyen-van: toà, phân khu «theo tin đăng» đọc từ chữ bài S03.
-- Thiết kế: docs/superpowers/specs/2026-12-02-hien-toa-phan-khu-nguyen-van-design.md §4. Số 159 do giám sát cấp 02/12.
-- RESO: BuildingName, SubdivisionName (DD 2.1) — biến thể theo tin đăng, khai ở pipeline/mappings.yaml.
-- Bên ghi: pipeline/lib/nguyen-van-theo-tin-ghi.mjs (sau bước gắn PL20, PL36). Không đụng block_raw, field_assertions.
-- Chạy lại an toàn. Lùi: ALTER TABLE sale_offers DROP COLUMN IF EXISTS building_name_post, DROP COLUMN IF EXISTS subdivision_name_post;
ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS building_name_post text;
ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS subdivision_name_post text;
COMMENT ON COLUMN sale_offers.building_name_post IS 'PL37: tên toà theo tin đăng (đọc gộp S03, trích có thật, tên trong trích); NULL khi tin đã gắn nút';
COMMENT ON COLUMN sale_offers.subdivision_name_post IS 'PL37: tên phân khu, cụm theo tin đăng (đọc gộp S03); NULL khi tin đã gắn nút';
