---
slug: do-xa-cu-nhanh
at: 2026-12-24T22:27:39Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, AC-3, E3 | Bài gọi từ hai tên trở lên không được tả rõ, không có ca đo | Người viết mã để chỗ đầu tiên thắng, bài gắn sai khu vực mà mọi ca xanh | Khuôn ghép hai tên, thêm bản hỏng dừng ở chỗ đầu tiên | fixed: design §2 viết lại; năm khuôn mới, đã chạy, 0 lệch; bản hỏng ấy bị bắt |
| P1 | AC-7, E8 | Mức dừng sau gộp không có cách đo, không tách được tin đổi do việc khác | Lùi oan, hoặc lỗi thật bị cho qua | Chụp trước khi kéo main, tin đổi thì chạy cả hai hàm | fixed: AC-7 có lệnh kiểm sau, E11 chạy lệnh ấy ba ca |
| P1 | AC-6, E6, E7 | Tám phép PX1 mà chỉ hai lệnh chạy lại | Phép còn lại chưa chạy trên mã mới | Bảng tám phép và lệnh | fixed: thêm E9 và E10, bảng ở bảng phủ ca §3 |
| P2 | AC-3, E3 | Không có ca chữ kiểu 𝗔 đứng sát tên | Xét nửa ký tự thì nhận nhầm tên | Hai khuôn chữ kiểu, một bản hỏng | fixed: đã thêm và chạy, 0 lệch |
| P2 | contract, design | «Phần lớn» và 130 giây nói mạnh hơn số đo; mốc trước lẫn GT17 | Người ký chờ mức giảm quá nửa | Mốc lấy sau GT17, trước khi gộp | fixed: ghi 36%, khoảng 80 tới 130 giây, mốc sau GT17, mức chờ 60 giây |
