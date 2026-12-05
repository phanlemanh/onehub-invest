# Kế hoạch dùng lại — danh-ba-nguoi-len-cloud

Vòng không thêm ô giao diện nào. Nó chỉ bỏ vế `VERCEL === "1"` ở bên chọn chế độ của hai trang và đổi tên bảng trong câu đọc. Mọi ô
dưới đây giữ nguyên thành phần đã có (NG2, NG3 dựng); bảng ghi để người duyệt thấy vòng không dựng gì mới.

## Screen: Danh bạ người
Pattern: none — vòng không dựng màn; giữ nguyên màn của NG3

| Slot | Rung | Use | Reason |
|---|---|---|---|
| danh sách người | 1 | skip | không đổi; thành phần của NG3 |
| thông báo «Chỉ ở máy thu» | 1 | skip | không đổi; vẫn hiện khi DB không có bảng parties |

## Screen: Hồ sơ một người
Pattern: none — vòng không dựng màn; giữ nguyên màn của NG2

| Slot | Rung | Use | Reason |
|---|---|---|---|
| hồ sơ 360 | 1 | skip | không đổi; thành phần của NG2 |
| thông báo «Chỉ ở máy thu» | 1 | skip | không đổi; vẫn hiện khi DB không có bảng parties |
