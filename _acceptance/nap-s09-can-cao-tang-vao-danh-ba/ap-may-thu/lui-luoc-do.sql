-- Lùi lược đồ của DA43, NGƯỢC thứ tự áp: bỏ cột `dau` (migration 150) rồi bảng mốc danh_ba_moc (migration 144). Chạy SAU lui-dung.sh.
-- Bảng chỉ giữ mốc và dấu vân tay của bước đêm, không giữ dữ liệu nguồn; bỏ đi thì bước căn S09 chạy như lệnh tay (không rào mốc) —
-- rào «chưa dựng lần đầu» vẫn chặn khi không còn căn S09.
ALTER TABLE IF EXISTS danh_ba_moc DROP COLUMN IF EXISTS dau;
DROP TABLE IF EXISTS danh_ba_moc;
