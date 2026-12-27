-- lui-189.sql — lùi 189_ma_nhom_cung_can.sql: bỏ cột mã nhóm. Màn Căn giá tốt về mỗi tin S03 một dòng ngay, không cần triển khai lại app.
-- Không mất dữ liệu gốc: mã nhóm do bước xếp hạng tính lại từ tin và bài mỗi lượt. Áp lại được. Chạy tay.
-- Chỉ xoá trắng cột thì không đủ: lượt xếp hạng kế sẽ điền lại.

ALTER TABLE offer_price_rank DROP COLUMN IF EXISTS same_home_group;
