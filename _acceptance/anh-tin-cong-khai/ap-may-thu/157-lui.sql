-- 157-lui.sql — AC1: lùi migration 157 trên DB máy thu. Chạy trong MỘT giao dịch (psql -1). Không CASCADE: có đối tượng khác dựa
-- trên hai bảng thì câu DROP lỗi và cả khối không đổi gì. Ảnh đã đẩy lên thùng (nếu có) xoá riêng theo object_key trước khi lùi —
-- việc ngoài kho, cần lời Mạnh (Hỏi-1).
DELETE FROM ref_field_lookup WHERE table_name = 'media_anh_kiem' AND column_name = 'ket_qua';
DELETE FROM ref_lookup WHERE lookup_name = 'media_check_result';
DROP TABLE IF EXISTS media_anh_kiem;
DROP TABLE IF EXISTS media_public;
