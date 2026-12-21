-- lui-180.sql — lùi 180_so_du_an_cong_khai.sql (PB41 data-api-du-an-cho-inventory). Chỉ chạy trên DB máy thu hay DB thử.
-- Sổ giữ giờ đổi và mã của dự án đã hết tin, không dựng lại được từ danh bạ: sao lưu trước (pg_dump -t danh_ba_so_du_an
-- -t danh_ba_so_du_an_phien). Bảng registry_projects trên cloud không bị đụng; sync tự bỏ qua bảng khi view này vắng.
DROP VIEW IF EXISTS registry_projects;
DROP TABLE IF EXISTS danh_ba_so_du_an_phien;
DROP TABLE IF EXISTS danh_ba_so_du_an;
