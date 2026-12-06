# Kế hoạch dùng lại — ops-khach-api (PB16)

## Screen: Khách API (danh sách)
Pattern: none — khuôn Table-backed management của kho (`/ops/group-cards`), không có block ReUI phủ trọn màn quản khách và khoá

| Slot | Rung | Use | Reason |
|---|---|---|---|
| đầu trang | 3 | PageHeader | — |
| bảng khách | 5 | reui/frame + reui/data-grid | khuôn bảng của /ops/group-cards |
| trạng thái khách | 3 | reui/badge | — |
| rỗng | 5 | ui/empty + ui/button | — |
| đang tải | 5 | reui/frame + ui/skeleton | — |
| lỗi đọc | 3 | RegionError | — |
| kho chưa dựng | 3 | LocalOnlyAlert | — |
| nút thêm khách | 3 | ui/button | — |

## Screen: Chi tiết khách
Pattern: none — Sheet chi tiết của kho (`deal-sheet`, `review-detail-sheet`)

| Slot | Rung | Use | Reason |
|---|---|---|---|
| khung | 3 | ui/sheet | — |
| thoả thuận | 5 | ui/sheet + ui/separator | danh sách định nghĩa ngắn |
| bảng khoá | 3 | ui/table | vài khoá, không cần lọc hay chia trang |
| trạng thái khoá | 3 | reui/badge | — |
| nút xoay, thu hồi | 4 | ui/button (variant=ghost) | hành động trên hàng |

## Screen: Hộp ghi
Pattern: none — hộp form của kho (`group-cards-dialog`)

| Slot | Rung | Use | Reason |
|---|---|---|---|
| thêm khách | 5 | ui/dialog + ui/field + ui/input + ui/select | — |
| sửa thoả thuận | 5 | ui/dialog + ui/field + ui/checkbox + ui/input | — |
| khoá mới | 5 | ui/dialog + reui/alert | khoá hiện một lần trong khung cảnh báo |
| xác nhận việc khó đảo | 3 | ui/alert-dialog | — |
| báo kết quả | 3 | ui/sonner | — |
