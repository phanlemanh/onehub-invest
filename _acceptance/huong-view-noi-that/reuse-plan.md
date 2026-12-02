# Kế hoạch dùng lại — huong-view-noi-that (CG12)

Viết bổ sung ở S3 (thiếu ở S1): một màn, chỉ thêm ô vào thanh lọc có sẵn của `/ops/deals`.

## Screen: Căn giá tốt (/ops/deals, chế độ theo trang)
Pattern: none — màn có sẵn (bảng `data-grid` + sheet), vòng này chỉ thêm bốn ô lọc vào thanh lọc đang có

| Slot | Rung | Use | Reason |
|---|---|---|---|
| bốn ô lọc Hướng, View, Nội thất, Pháp lý | 4 | ui/select (size=sm) | cùng khuôn ô «Loại hình» đang có cạnh đó |
| «Có giá trị x / y tin» trong mỗi ô | 5 | ui/field + ui/select | số phủ nằm trong từng ô theo design §7 (ST-deals-loc-phu) |
| dòng «Đang ẩn N tin chưa có …» | 6 | color.muted-foreground | như trên |
| báo «chỉ có ở máy thu» khi cloud thiếu cột | 4 | reui/alert (variant=info) | trạng thái thông tin, không phải lỗi |
| nút «Xoá bộ lọc» | 4 | ui/button (variant=ghost) | nút có sẵn, chỉ xoá thêm bốn tham số |
| trạng thái rỗng khi lọc | 5 | reui/data-grid + ui/button | khung rỗng có sẵn của lưới, đổi câu |
