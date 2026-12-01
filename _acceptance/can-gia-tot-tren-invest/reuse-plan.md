# Kế hoạch dùng lại — can-gia-tot-tren-invest

Kế hoạch 7 dòng (skill `reui`):

1. Bề mặt: marketing/công khai (Invest), trang danh sách đang có của TR1.
2. Archetype: danh sách lưới thẻ → chi tiết (không đổi archetype của trang).
3. Họ khung: giữ khung thẻ `ListingCardFrame` đang có; không thêm Card hay Frame.
4. Mật độ: mặc định, như trang đang có.
5. Vùng: thanh lọc (thêm hai công tắc) → lưới thẻ (thêm hàng nhãn + dòng lý do + «+N») → phân trang; Trang tin thêm một khối nhãn.
6. Trạng thái: tải = Skeleton đang có; trống = `ui/empty` có nút; lỗi = `RegionError` có «Thử lại».
7. Chuyển động: không.

## Screen: Bán / Cho thuê
Pattern: none — trang đã có từ TR1, hàng chỉ thêm ô vào lưới thẻ và thanh lọc

| Slot | Rung | Use | Reason |
|---|---|---|---|
| công tắc Chỉ căn giá tốt | 3 | ui/switch | cùng kiểu công tắc «Có SĐT» |
| nhãn công tắc | 3 | ui/label | — |
| công tắc Ẩn tin cần xác minh | 3 | ui/switch | — |
| Badge Giá tốt | 4 | reui/badge (variant=success-light) | trạng thái bằng Badge -light |
| Badge Chưa xác minh | 4 | reui/badge (variant=warning-light) | đang dùng trên thẻ S03 |
| Badge Cần xác minh | 4 | reui/badge (variant=destructive-light) | — |
| lời giải thích nhãn | 5 | ui/popover + ui/button | mở rộng OfferLabelHelp đang có |
| dòng lý do | 6 | color.muted-foreground | chữ text-sm trên khung có sẵn |
| +N tin tương tự | 5 | ui/popover + ui/button (variant=link) | danh sách ngắn trong thẻ |
| trống chế độ giá tốt | 5 | ui/empty + ui/button | trống có hành động |

## Screen: Trang tin
Pattern: none — khối nhỏ trong OfferBody đang có

| Slot | Rung | Use | Reason |
|---|---|---|---|
| khối Giá tốt | 5 | reui/badge + ui/popover | cùng thành phần với thẻ |
