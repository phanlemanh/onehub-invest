## Screen: Nguồn dữ liệu
Pattern: none — trang quản trị có sẵn, vòng này chỉ thêm một bảng

| Slot | Rung | Use | Reason |
|---|---|---|---|
| bảng quyền | 5 | reui/frame + reui/data-grid | InsightGrid của app, bảng đang dùng ở mọi trang Ops |
| ô quyền | 4 | reui/badge (variant=success-light) | — |
| ô chưa khai | 4 | reui/badge (variant=warning-light) | — |
| ô dùng nội bộ | 4 | reui/badge (variant=outline) | — |
| lỗi đọc danh mục | 5 | reui/alert + ui/button | — |
| nút sửa quyền | 1 | skip | đổi quyền đi qua PR, không qua màn |

## Screen: Thu thập
Pattern: none — trang có sẵn, vòng này không đổi hình

| Slot | Rung | Use | Reason |
|---|---|---|---|
| ô số và bảng nguồn | 3 | reui/data-grid | giữ nguyên, chỉ đổi nơi đọc quyền |
