-- 163-lui.sql — AC1: lùi migration 163 trên DB máy thu (thêm lại khoá ngoại media_anh_kiem.media_key → media của 157). Chạy trong
-- MỘT giao dịch (psql -1). Khi sổ kiểm đã có dòng mồ côi (ảnh đã rời bảng media sau 163) thì câu thêm khoá lỗi và cả khối không đổi
-- gì: khi ấy lùi trọn AC1 bằng 157-lui.sql (xoá cả bảng sổ kiểm), không xoá tay dòng kiểm cho khớp.
ALTER TABLE media_anh_kiem ADD CONSTRAINT media_anh_kiem_media_fk FOREIGN KEY (media_key) REFERENCES media (media_key);
