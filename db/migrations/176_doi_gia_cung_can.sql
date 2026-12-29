-- 176_doi_gia_cung_can.sql — GT6 doi-gia-cung-can: lịch sử giá theo bài và ba cột tín hiệu đổi giá của tin.
-- Thiết kế: docs/superpowers/specs/2026-12-18-doi-gia-cung-can-design.md §2.3, §2.6 · hồ sơ _acceptance/doi-gia-cung-can (AC-5, AC-9, AC-10).
-- Số 176 do giám sát cấp 18/12, giữ lại 20/12 (177 cấp cho NG5).
-- RESO (ADR-0011, DD 2.1 tra 18/12): Property.OriginalListPrice, Property.PreviousListPrice, Property.PriceChangeTimestamp;
-- HistoryTransactional.OriginatingSystemHistoryKey (post_id của bài mang giá mới).
--
-- KHÔNG sync cloud (Hỏi-3, Mạnh duyệt Cổng Phạm vi 18/12): ba cột tín hiệu và cột khoá bài chỉ ở máy thu; CLOUD_ALLOW của
-- pipeline/sync-cloud.mjs không đổi. Đưa lên cloud là hàng sau, cần lời riêng của Mạnh cho DDL cloud.
-- Chạy lại an toàn: ADD COLUMN IF NOT EXISTS, CREATE … IF NOT EXISTS, CREATE OR REPLACE; view sale_offers dựng lại từ định nghĩa đang
-- có (khuôn 169, 170), ba cột nối cuối, dừng khi đã có. Lùi: db/migrations/lui/176_doi_gia_cung_can.sql.

-- 1. Ba cột tín hiệu trên tin (bên ghi: transform-zalo khi công tắc gom-tin:doi-gia bật; tắt thì giữ nguyên).
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS original_list_price bigint;      -- giá bài đầu của tin
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS previous_list_price bigint;      -- giá ngay trước lần đổi gần nhất
ALTER TABLE sale_offer_records ADD COLUMN IF NOT EXISTS price_change_timestamp timestamptz; -- posted_at của lần đổi gần nhất

-- 2. Khoá bài của dòng lịch sử: mỗi (tin, trường, bài) nhiều nhất một dòng — nạp lại không nhân dòng. Dòng của trigger 059 không có khoá.
ALTER TABLE history_transactional ADD COLUMN IF NOT EXISTS originating_system_history_key text;
CREATE UNIQUE INDEX IF NOT EXISTS history_transactional_bai_uq
  ON history_transactional (resource_record_key, field_name, originating_system_history_key)
  WHERE originating_system_history_key IS NOT NULL;

-- 3. Trigger 059 không ghi trùng: lượt nạp bật GT6 đặt set_config('onehub.gia_tu_bai', 'bat', true) trong giao dịch và tự ghi lịch sử
--    theo bài; lượt khác (GT6 tắt, S05, S06, sửa tay) không đặt biến, trigger chạy y như 059.
CREATE OR REPLACE FUNCTION history_doi_gia()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('onehub.gia_tu_bai', true) = 'bat' THEN
    RETURN NULL;
  END IF;
  INSERT INTO history_transactional (resource_record_key, field_name, previous_value, new_value, change_type)
  VALUES (NEW.offer_id, 'ListPrice', OLD.price_vnd::text, NEW.price_vnd::text, 'price_change');
  RETURN NULL;
END $$;

-- 4. View sale_offers: giữ mọi cột và thứ tự đang có, ba cột mới nối cuối (khuôn 170 §5).
DO $do$
DECLARE
  dinh_nghia text := pg_get_viewdef('sale_offers'::regclass, true);
  moc        constant text := E'\n   FROM sale_offer_records';
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema = 'public' AND table_name = 'sale_offers' AND column_name = 'original_list_price') THEN
    RETURN;   -- đã thêm
  END IF;
  IF (length(dinh_nghia) - length(replace(dinh_nghia, moc, ''))) / length(moc) <> 1 THEN
    RAISE EXCEPTION 'MOC-176: view sale_offers không còn đúng một «FROM sale_offer_records», phải sửa tay 176';
  END IF;
  EXECUTE 'CREATE OR REPLACE VIEW sale_offers AS ' ||
    replace(dinh_nghia, moc, E',\n    original_list_price,\n    previous_list_price,\n    price_change_timestamp' || moc);
END $do$;
