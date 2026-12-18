-- 163_media_anh_kiem_bo_khoa_ngoai.sql — AC1 anh-tin-cong-khai, Ngoài-1: bỏ khoá ngoại media_anh_kiem.media_key → media.
-- Vì sao: transform-media.mjs dựng lại bảng `media` mỗi lượt và XOÁ dòng ảnh của tin nghỉ, ảnh bị gỡ, bài gom sang tin khác
-- (DELETE FROM media … NOT EXISTS media_moi). Khoá ngoại của 157 làm câu xoá ấy lỗi ngay khi ảnh đã có dòng kiểm, cả lượt
-- transform-media đổ. media_anh_kiem là sổ kiểm của cổng ảnh (lịch sử kết quả theo khoá ảnh và băm nội dung), không cần dòng
-- `media` còn sống: lệnh dựng (dungAnhCongKhai) đọc sổ qua JOIN media nên dòng kiểm mồ côi không vào lượt nào.
-- Không sửa 157 (đã chấm hai vòng; hook chặn sửa migration đã commit) — GS phán 04/12 20:24Z, cấp số 163.
-- Chỉ máy thu (media_anh_kiem KHÔNG sync cloud). Chạy lại an toàn.
-- Lùi: _acceptance/anh-tin-cong-khai/ap-may-thu/163-lui.sql (thêm lại khoá ngoại; lỗi khi đã có dòng kiểm mồ côi).

ALTER TABLE IF EXISTS media_anh_kiem DROP CONSTRAINT IF EXISTS media_anh_kiem_media_fk;
