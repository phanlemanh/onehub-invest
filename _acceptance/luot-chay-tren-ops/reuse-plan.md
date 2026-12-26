# Kế hoạch dùng lại: luot-chay-tren-ops

## Screen: Lượt chạy 7 ngày
Pattern: @reui/solution-dev-ops-1

| Slot | Rung | Use | Reason |
|---|---|---|---|
| bảng tác vụ có tab | 5 | reui/frame + reui/data-grid + ui/tabs | StatusGrid của trang ghép sẵn ba phần này |
| dải 7 ngày | 5 | ui/button + ui/hover-card | theo dải lịch sử của block, đổi từ 20 lượt sang 7 ngày |
| nhãn kết quả | 4 | reui/badge (variant=success-light) | — |
| sổ cũ | 4 | reui/alert (variant=warning) | — |
| lỗi | 5 | reui/alert + ui/button | — |
| trống | 3 | ui/empty | — |
| đang tải | 3 | ui/skeleton | — |
| nút chạy lại | 1 | skip | vòng này chỉ đọc |

## Screen: Ngăn từng lượt
Pattern: @reui/solution-dev-ops-1

| Slot | Rung | Use | Reason |
|---|---|---|---|
| khung ngăn | 3 | ui/sheet | — |
| lọc theo kết quả | 3 | ui/tabs | — |
| bảng lượt | 5 | reui/frame + reui/data-grid | InsightGrid của app |
| nhật ký thô | 1 | skip | có thể mang tên nguồn thật |
