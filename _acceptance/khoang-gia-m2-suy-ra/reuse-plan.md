# Kế hoạch dùng lại — khoang-gia-m2-suy-ra (CG16)

Màn `/ops/deals` (CG3, CG17) và trang một căn giữ nguyên khuôn; vòng này thêm một loại dòng, một nhãn và chữ trong ô có sẵn.
Không component mới.

## Screen: Căn giá tốt
Pattern: @reui/data-grid-advanced-7

| Slot | Rung | Use | Reason |
|---|---|---|---|
| bảng căn | 3 | reui/data-grid | — |
| tab trạng thái (Còn thiếu nhận tin suy ra) | 3 | ui/tabs | — |
| nhãn «Giá tốt · suy ra» | 4 | reui/badge (variant=success-outline) | cùng họ «Giá tốt», nhìn khác |
| ô giá/m² dạng khoảng | 6 | color.muted-foreground | chữ phụ «· suy ra» trong ô có sẵn |
| tải | 3 | ui/skeleton | — |

## Screen: Một căn
Pattern: none — trang chi tiết có sẵn của CG8–CG10, chỉ thêm dòng trong khối «Vì sao giá tốt»

| Slot | Rung | Use | Reason |
|---|---|---|---|
| dòng «Khoảng giá/m²», dải có số mẫu | 6 | color.foreground, color.muted-foreground | chữ trong khung có sẵn |
| nhãn «Giá tốt · suy ra» | 4 | reui/badge (variant=success-outline) | — |
| câu «Nhãn suy ra đang tắt» | 3 | reui/alert | trạng thái, không tự vẽ |
