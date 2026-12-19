-- lui-158.sql — GC3: bỏ view offer_area_band trên máy thu. sync-cloud thấy thiếu nguồn thì dừng ở pha đọc — lùi cùng PR bỏ tên
-- khỏi FILL, hay lùi cloud trước (DROP TABLE trên cloud: bảng vắng thì sync bỏ qua nhờ BANG_TUY_CHON).
DROP VIEW IF EXISTS offer_area_band;
