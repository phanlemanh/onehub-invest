# Kế hoạch dùng lại — nap-s09-can-cao-tang-vao-danh-ba (DA43)

Thêm sau S4 vòng 2 (GS phán 03/12, lối B): một loại thẻ ở `/ops/review`, theo khuôn thẻ Người đã có.

## Screen: Hàng duyệt — thẻ Căn lệch
Pattern: none — thẻ nằm trong sheet chi tiết đã dựng (OD2), không đổi bố cục trang

| Slot | Rung | Use | Reason |
|---|---|---|---|
| tên toà, mã nguồn | 4 | reui/badge (variant=outline) | — |
| bảng số lệch theo loại | 3 | ui/table | cùng kiểu bảng của thẻ Người |
| ghi chú không đổi dữ liệu | 4 | reui/alert (variant=info) | — |
| ô lý do, ba nút | 5 | ui/button + ui/kbd | dùng lại `PendingActions`, `NutDapAn` của hàng duyệt |
| nhãn loại thẻ | 4 | reui/badge (variant=warning-light) | — |
