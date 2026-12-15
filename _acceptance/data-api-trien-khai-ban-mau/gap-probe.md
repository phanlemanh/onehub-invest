---
slug: data-api-trien-khai-ban-mau
at: 2026-12-14T04:05:00Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | E6 chạy bản Node ở chế độ test trên DB lượt rồi chờ 503, nhưng bản Node từ chối khởi động khi DB không mang dấu; lối trả 503 từng lời gọi chỉ có ở lối vào api/ của Vercel | Tiến trình con thoát ngay nên E6 đỏ hay treo dù mã đúng; lách bằng app.fetch thì lối Vercel không được đo | E6 gọi app mà api/ bọc và ghim 503; thêm ca bản Node thoát khác 0 | fixed: E6 đo qua app.fetch của src/app.ts (thứ api/index.ts bọc) và thêm ca bản Node thoát khác 0 trong 10 s; AC-6 và thiết kế sửa theo |
| P1 | contract | AC-8 khai không chạy và không gì giữ hàng mở sau chữ ký; lệnh pb38_that không nói lấy địa chỉ, DB, khoá từ đâu | Ký Cổng Bằng chứng trên phần kho, lộ trình hiện PB38 xong khi chưa có địa chỉ nào xanh | Ghi rõ chữ ký chỉ phủ phần kho; dòng sổ khó đảo cho cách đóng hàng; E9 đọc biến có tên, thiếu thì thoát khác 0 | fixed: Notes, AC-8, E9 và thiết kế ghi chữ ký Cổng 2 không phủ AC-8; pb38_that đòi VNRE_TEST_KEY, DATABASE_URL, VNRE_SANDBOX_URL, thiếu thì thoát khác 0; Hỏi-5 viết lại (dòng sổ thay thế, kho_dao true) |
| P1 | contract/evals | Coverage thiếu ca mối nguy chính: bản test trỏ DB thật; E5 chỉ có chiều đỏ bản live và bản mở | Ô /v1/markets viết lỏng vẫn xanh; trên cloud trỏ nhầm DB thật mà lệnh kiểm vẫn xanh | Thêm chiều đỏ bản test trỏ DB lượt, gọi tên ô /v1/markets kèm 503 | fixed: E5 thêm chiều đỏ đó, ô /v1/markets soát mã HTTP và mã mẫu; Coverage và AC-5 thêm ca |
| P1 | evals | Vế lúc chạy của E6 là phép âm trên pg_stat_user_tables, không đối chứng dương, số đếm đẩy trễ | Đọc ngay sau lời gọi thì số chưa kịp đẩy, phép đo luôn xanh | Đối chứng dương trên cùng cách đo, ghim thông điệp | fixed: đổi sang bộ đếm câu bọc pool (khuôn PB31), đối chứng dương ở bản live ≥ 1, thông điệp ghim |
| P2 | design/contract/evals | Ba bộ đếm lệch: số ô khi thiếu khoá, số tệp dưới scripts, E1 soát tên biến hay giá trị DATABASE_URL | Làm đúng thiết kế thì E5 hay E10 đỏ giả; giá trị URL có mật khẩu lộ log mà E1 xanh | Chốt một con số ở cả ba tệp; E1 soát giá trị, mật khẩu, máy chủ | fixed: 4 dòng ĐẠT + gọi tên 2 ô bỏ; liệt đích danh bốn tệp; E1 soát giá trị, mật khẩu, máy chủ; E7 thêm soát tên máy chủ DB; AC-5 đo với DATA_API_AUTH vắng, NODE_ENV=production như cloud |
