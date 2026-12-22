-- HT76: đặt lại MỘT LẦN giá các đêm của căn S01 theo price_listed vừa sửa. ap-mot-giao-dich.mjs chạy tệp này ngay sau bước giá căn, trước
-- 300/400/410, trong cùng giao dịch. Không chạy tay, không chạy ba transform thay bước giá căn (ap.md mục 1).
-- Trước lượt này mọi đêm của căn S01 mang đúng price_listed cũ (0 ngoại lệ trên 419.020 đêm, đo 21/12), tức mang tổng cả kỳ.
UPDATE nights n SET price = l.price_listed
FROM listing_records l
WHERE l.id = n.listing_id AND l.id LIKE 'abnb\_%' AND n.price IS DISTINCT FROM l.price_listed;
