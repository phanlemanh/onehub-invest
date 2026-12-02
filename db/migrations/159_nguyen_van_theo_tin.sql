-- 159_nguyen_van_theo_tin.sql — PL37 hien-toa-phan-khu-nguyen-van: toà, phân khu «theo tin đăng» đọc từ chữ bài S03.
-- Thiết kế: docs/superpowers/specs/2026-12-02-hien-toa-phan-khu-nguyen-van-design.md §4. Số 159 do giám sát cấp 02/12.
-- RESO: BuildingName, SubdivisionName (DD 2.1) — biến thể theo tin đăng, khai ở pipeline/mappings.yaml.
-- Bên ghi: pipeline/lib/nguyen-van-theo-tin-ghi.mjs (sau bước gắn PL20, PL36). Không đụng block_raw, field_assertions.
-- Ở máy thu sale_offers là view trên sale_offer_records (044): cột thêm vào bảng gốc, view dựng lại giữ nguyên mọi cột và thứ tự
-- của 079, hai cột mới nối cuối (CREATE OR REPLACE VIEW chỉ cho thêm cột ở cuối).
-- Chạy lại an toàn. Lùi: dựng lại view đúng thân của 079 rồi
--   ALTER TABLE sale_offer_records DROP COLUMN IF EXISTS building_name_post, DROP COLUMN IF EXISTS subdivision_name_post;
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS building_name_post text;
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS subdivision_name_post text;
COMMENT ON COLUMN sale_offer_records.building_name_post IS 'PL37: tên toà theo tin đăng (đọc gộp S03, trích có thật, tên trong trích); NULL khi tin đã gắn nút';
COMMENT ON COLUMN sale_offer_records.subdivision_name_post IS 'PL37: tên phân khu, cụm theo tin đăng (đọc gộp S03); NULL khi tin đã gắn nút';

CREATE OR REPLACE VIEW sale_offers AS
SELECT offer_id, area_id, kind, price_vnd, area_m2, price_perm2, bedrooms, phuong_raw, confidence, first_seen, last_seen,
       n_reposts, post_ids, source, price_tier, district_raw, seller_name, seller_phone, seller_phone_hash, seller_ref,
       bait_gap_pct, listing_url, property_type, street_raw, block_raw, floor_raw, bathrooms, retired_at, retired_reason,
       superseded_by, originating_system_key, field_provenance, offer_status, street_number, unit_number, frontage_length,
       lot_size_dimensions, stories, latitude, longitude,
       (seller_phone IS NOT NULL
        AND ((source = 'S06' AND field_provenance -> 'seller_phone' ->> 'rule_id' IS DISTINCT FROM 's06-so-tren-tin')
             OR field_provenance -> 'seller_phone' ->> 'rule_id' IS NOT DISTINCT FROM 's03-qua-nguoi-dang')) AS seller_phone_inferred,
       building_name_post, subdivision_name_post
  FROM sale_offer_records
 WHERE retired_at IS NULL;
