## Screen: Dòng chảy dữ liệu
Pattern: none — trang giữ khuôn riêng, chỉ thêm một khối ngay trên «Số mốc S03 theo ngày»

| Slot | Rung | Use | Reason |
|---|---|---|---|
| khung khối | 3 | reui/frame | — |
| chọn 14, 30, 60 ngày | 3 | ui/toggle-group | — |
| hai ô đường theo ngày | 3 | ui/chart | — |
| màu đường | 6 | color.chart-1, color.chart-2 | hai đường là hai loại số, không phải trạng thái; chọn khoá palette ở bước mã |
| bốn số dưới hình | 3 | reui/frame | StatTiles tự mang khung riêng, đặt vào đây là khung lồng khung |
| trống | 3 | ui/empty | — |
| lỗi, thử lại | 3 | reui/alert | — |
| đang tải | 3 | ui/skeleton | — |
