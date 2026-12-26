-- lui-183.sql — lùi 183_tran_chung_tien_model.sql (HT87 tran-chung-tien-model). Chỉ chạy trên DB máy thu hay DB thử.
-- Thứ tự: trả mã về bản trước HT87 TRƯỚC, rồi mới chạy tệp này; mã HT87 mà thiếu ai_spend thì từ chối mọi lời gọi model.
-- Sổ tiền từ lúc áp không dựng lại được trọn từ ai_calls (mức giữ, lời bị từ chối): sao lưu trước (pg_dump -t ai_spend -t ai_model_prices).
-- ai_calls không bị đụng.
BEGIN;
DROP TABLE IF EXISTS ai_spend;
ALTER TABLE ai_model_prices DROP CONSTRAINT IF EXISTS ai_model_prices_bac;
ALTER TABLE ai_model_prices DROP CONSTRAINT IF EXISTS ai_model_prices_don_vi_check;
-- Bảng giá đồng trước 183 chỉ có dòng giá 0; mọi dòng giá USD (183 thêm, hay lệnh đồng bộ giá thêm) không đọc được bằng đơn vị đồng.
DELETE FROM ai_model_prices WHERE gia_vao <> 0 OR gia_ra <> 0 OR ghi_chu LIKE 'HT87:%';
ALTER TABLE ai_model_prices DROP COLUMN IF EXISTS gia_ra_tren;
ALTER TABLE ai_model_prices DROP COLUMN IF EXISTS gia_vao_tren;
ALTER TABLE ai_model_prices DROP COLUMN IF EXISTS nguong_token;
ALTER TABLE ai_model_prices ALTER COLUMN don_vi SET DEFAULT 'VND/1M token';
UPDATE ai_model_prices SET don_vi = 'VND/1M token';
ALTER TABLE ai_model_prices ADD CONSTRAINT ai_model_prices_don_vi_check CHECK (don_vi = 'VND/1M token');
COMMENT ON TABLE ai_model_prices IS
  'PL29: đơn giá model (đồng / triệu token). Model local giá 0; model không có dòng → chi phí NULL.';
COMMIT;
