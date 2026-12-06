-- 150_danh_ba_moc_dau.sql — DA43 nap-s09-can-cao-tang-vao-danh-ba, S4 round 1 (số 150 Phiên giám sát cấp 01/12).
-- Rào bước đêm của bước căn S09 (144) so theo giờ thu `fetched_at`: bản thu cũ nạp muộn và căn nguồn khác (S16, S08) mới vào toà S09
-- không đẩy mốc lên nên bị bỏ qua lặng. stg_s09_danh_ba không có giờ nạp → rào theo DẤU VÂN TAY NỘI DUNG: số dòng bản thu căn cao tầng,
-- số bí danh toà S09, số bí danh nguồn khác của căn trong các toà S09 (pipeline/lib/s09-can-dung.mjs, SQL_DAU_VAO). Bước đêm bỏ qua chỉ
-- khi `dau` bằng dấu của lượt trước. Cột `moc` giữ để đọc.
-- Bảng nội bộ máy thu, không nằm trong danh sách đẩy của pipeline/sync-cloud.mjs; `dau` là chuỗi số, không chứa tên hay giá trị nguồn.
-- Lùi: ALTER TABLE danh_ba_moc DROP COLUMN IF EXISTS dau;
ALTER TABLE danh_ba_moc ADD COLUMN IF NOT EXISTS dau text;
COMMENT ON COLUMN danh_ba_moc.dau IS 'DA43 S4-r1: dấu vân tay dữ liệu vào đã xử lý (đếm, không theo giờ); bước đêm bỏ qua khi bằng.';
