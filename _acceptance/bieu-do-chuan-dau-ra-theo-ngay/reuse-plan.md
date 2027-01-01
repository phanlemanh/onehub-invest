## Screen: Thu thập
Pattern: @reui/solution-dev-ops-6

| Slot | Rung | Use | Reason |
|---|---|---|---|
| khung khối | 3 | reui/frame | — |
| nhãn đạt, lệch | 3 | reui/badge | — |
| chọn 14, 30, 60 ngày | 3 | ui/toggle-group | — |
| cột và đường | 3 | ui/chart | — |
| màu cột | 6 | color.chart-1 | khoá `opsVolume` sẵn có của palette, cùng nghĩa khối lượng thu |
| trống | 3 | ui/empty | — |
| lỗi, thử lại | 3 | reui/alert | — |
| đang tải | 3 | ui/skeleton | — |
| bốn hàng dấu theo ngày | 7 | ds-new: Dải trạng thái theo ngày | danh mục chưa có dải trạng thái theo thời gian |

## Screen: Chất lượng
Pattern: none — trang giữ khuôn riêng, chỉ thêm cùng khối với một nguồn

| Slot | Rung | Use | Reason |
|---|---|---|---|
| khối S02 | 5 | reui/frame + ui/chart | cùng thành phần của trang Thu thập |
