## Screen: /ops/quality — khung «Mức gắn»
Pattern: none — bảng lát của khối DO1 (`do-hang-ngay-bang.tsx`) là khuôn của kho, chưa có block ReUI phủ bảng phân bố nhiều cột phần trăm

| Slot | Rung | Use | Reason |
|---|---|---|---|
| khung | 3 | reui/frame | — |
| chọn nguồn | 4 | ui/tabs (variant=line) | — |
| chọn loại nhà | 3 | ui/tabs | — |
| cảnh báo ô tụt | 4 | reui/alert (variant=warning) | — |
| chưa đủ ngày | 4 | reui/alert (variant=info) | — |
| bảng vùng × mức | 5 | reui/frame + ui/table | chỉ đọc, vài chục dòng, không lọc hay sắp — data-grid là thừa, cùng cách bảng lát DO1 |
| huy hiệu dòng có cảnh báo | 4 | reui/badge (variant=warning-light) | — |
| trống | 5 | ui/empty + ui/button (variant=outline) | — |
| đang tải | 3 | ui/skeleton | — |
| lỗi | 3 | RegionError | — |
