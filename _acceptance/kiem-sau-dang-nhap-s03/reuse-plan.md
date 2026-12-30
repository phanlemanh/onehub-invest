# Kế hoạch dùng lại — VH6 báo có bài sau khi quét QR

Kế hoạch màn: bề mặt vận hành · trang cài đặt kết nối đang có · họ khung Frame · mật độ thường · vùng mới: nhãn ở hàng tài khoản và thân hộp QR · chín trạng thái ở thiết kế · không thêm chuyển động.

## Screen: Nguồn dữ liệu
Pattern: none — trang đang có (chuyển thể từ @reui/solution-ai-ops-2), chỉ thêm nhãn và lời trong hai chỗ sẵn có

| Slot | Rung | Use | Reason |
|---|---|---|---|
| nhãn trạng thái | 4 | reui/badge (variant=success-light) | — |
| lời nhắc trong hộp | 3 | reui/alert | — |
| hộp QR | 3 | ui/dialog | — |
| chờ sinh mã | 3 | ui/skeleton | — |
| nút Mã QR mới, Xem nhóm | 4 | ui/button (variant=outline) | — |
| lịch sử các lần quét | 1 | skip | ngoài phạm vi |
