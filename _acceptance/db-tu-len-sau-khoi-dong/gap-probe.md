---
slug: db-tu-len-sau-khoi-dong
at: 2026-12-21T13:08:21Z
verdict: findings
p0: 3
p1: 7
p2: 3
---

Hai lượt phản biện cùng một tác tử context sạch: lượt một trên bản nâng Lima, lượt hai trên bản tác vụ gỡ. Các sửa sau lượt hai chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, ap-may-thu | Bước áp tạo dấu vết thiếu ha.sock | Dừng êm xoá ha.sock, diễn tập đi nhánh khác 17/12 và DB không lên | Đòi thấy «connection refused» trước khi nạp | fixed: định nghĩa dấu vết, E1, phần B |
| P0 | design, research | Nâng Lima chỉ vá hai trên ba tệp số | Tệp số của phần mạng trỏ chương trình lạ thì máy ảo vẫn không lên | Phủ cả ba tệp | fixed: đổi hướng sang tác vụ gỡ, E1 có ca riêng |
| P0 | ap-may-thu, contract | Bước lùi dời tệp số cả khi máy ảo còn sống | Hai máy ảo cùng ghi một đĩa DB | Không bao giờ dời khi còn tiến trình của máy ảo | fixed: AC-2, AC-5, E2, E3, E4, E8 |
| P1 | contract AC-2, AC-4 | Chưa tính trạng thái hôm nay: máy ảo chạy mà launchd không giữ | Cài xong sinh vòng lặp gọi colima 10 giây một lần | Thêm ca, đo số lần chạy sau 40 giây | fixed: AC-2, AC-4, E2, E5 |
| P1 | contract AC-3 | Báo xong khi máy ảo chạy, chưa phải khi DB lên | Docker lỗi ngay sau đó, không ai gọi lại | Xong nghĩa là DB lên | fixed: định nghĩa «DB lên», AC-3, E3 |
| P1 | contract AC-3 | Năm lần gọi có thể dồn trong vài giây | Hết lượt trước khi colima kịp chạy | Cách nhau 30 giây, đếm lượt chạy thật | fixed: AC-3, E3 |
| P1 | ap-may-thu | Lùi giả định tác vụ colima còn nạp | Lỗi giữa chừng thì DB nằm chết cả đêm | Chưa nạp thì nạp lại | fixed: mục Lùi, E4 |
| P1 | evals | Đường lùi không được thử trước chữ ký | Lỗi ở bước lùi chỉ lộ khi áp thật | Chạy chính lệnh diễn tập trên máy ảo thử | fixed: thêm E8, mở rộng E4 |
| P1 | design | Khe đua lúc đăng nhập và khi đồng hồ chỉnh giờ | Dời nhầm tệp colima vừa ghi | Đang có tiến trình thì chỉ chờ; số thuộc limactl thì không dời | fixed: thiết kế mục 2, AC-2, E3 |
| P1 | evals đầu tệp | Máy ảo thử có thể đụng cấu hình của M5 | Mất context Docker thật của M5 | Tên riêng, thư mục riêng, so trước và sau | fixed: đầu tệp evals |
| P2 | research, ledger | Mở khoá từ xa chưa chắc đủ để tác vụ chạy | Tin là mở được từ xa rồi DB vẫn không lên | Nói rõ chưa thử | fixed: dòng sổ mới, research |
| P2 | contract | Đăng xuất rồi đăng nhập lại không được phủ | Tệp số không cũ hơn giờ khởi động máy | Khai ngoài phạm vi | wontfix: ghi vào ngoài phạm vi |
| P2 | ap-may-thu | «Khoảng 2 phút» chưa có trần | Dừng êm có thể kéo tới 6 phút | Nêu số ước và khả năng xấu | fixed: mục 3 của hồ sơ áp |
