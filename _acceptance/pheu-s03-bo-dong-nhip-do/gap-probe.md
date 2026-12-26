---
slug: pheu-s03-bo-dong-nhip-do
at: 2026-12-25T13:13:00Z
verdict: findings
p0: 0
p1: 1
p2: 5
---

Một lượt, tác tử context sạch, đọc hồ sơ và mã, chạy hai bộ đọc trong bộ nhớ trên từng loại dòng; không DB, không đọc nhật ký thật. Các sửa sau
lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract AC-3, AC-4, Out of scope | Khai thiếu hai khác biệt có sẵn giữa hai bộ đọc | Tin có từ alert trong tên nhóm thì số theo nhóm lệch, trong khi hợp đồng nói giống nhau | Khai đủ ba khác biệt, thu hẹp AC-3 và AC-4 | fixed: Out of scope và thiết kế nêu đủ ba; AC-3 đòi mốc giờ hợp lệ; AC-4 nêu rõ từ đứng riêng |
| P2 | evals | Không nhắc khai tệp test mới vào danh sách chia nửa | Mọi phép đo xanh mà bộ test pipeline đỏ | Thêm phép đo cho danh sách ấy | fixed: thêm E6 |
| P2 | contract AC-3 | Ghi «đủ các loại dòng» nhưng thiếu ba loại hook còn ghi | Người duyệt tin mọi loại đã đo | Thêm ba loại vào ca | fixed: mười bốn loại |
| P2 | contract Coverage | Trục bộ đọc sót năm nơi cũng đọc nhật ký này | Lần đổi khuôn sau bỏ sót chỗ | Liệt kê kèm kết quả kiểm | fixed: đã liệt kê, không nơi nào đếm nhầm |
| P2 | evals E1, E3 | Hai vế vốn xanh trước khi sửa | Người duyệt hiểu là vòng này sửa cả hai | Ghi rõ là canh không đổi | fixed |
| P2 | evals E1, E3, E4 | Chưa ghim giờ hiện tại; mã thử trùng khít mã đã nêu | Ca đỏ từ hôm sau; bản sửa chỉ khớp bốn mã vẫn xanh | Giờ cố định, thêm mã 503 | fixed |
