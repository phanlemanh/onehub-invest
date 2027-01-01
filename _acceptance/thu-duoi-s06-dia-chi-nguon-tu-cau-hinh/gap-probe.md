---
slug: thu-duoi-s06-dia-chi-nguon-tu-cau-hinh
at: 2027-01-01T04:07:01Z
verdict: findings
p0: 1
p1: 3
p2: 5
---

Một lượt, tác tử context sạch, đọc hồ sơ nháp, mã trên `main` và hai nhánh của BT12; không chạy test, không gọi nguồn. Máy soạn đọc lại các điểm nặng trên mã rồi mới sửa.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract Notes, E6 | BT12 thêm ca chạy bộ thu thật mà không khai địa chỉ nguồn | Ca ấy đỏ ngay khi ZC24 đi sau BT12 | Chạy tệp ca của BT12 trên nền gộp | fixed: chốt thứ tự quyền rồi cấu hình rồi DB, còn đúng một ca cần thêm một dòng; đề nghị BT12 thêm trước khi chấm |
| P1 | evals | Phần dựng ca không kể tệp quyền thu của BT12 | Ca lành thoát 1 vì thiếu quyền, không vì địa chỉ | Đối chứng lành của E1, E2 | fixed: khai tệp quyền giả; viết ca trên nền đã có BT12 |
| P1 | design, contract AC-4 | Lời lỗi mạng được chép nguyên vào nhật ký | Địa chỉ https có cổng sai: lời lỗi in cả địa chỉ | Ca tệp sai khuôn và ca lỗi mạng của E4 | fixed: kiểm địa chỉ phân tích được, che tên máy chủ trong lời lỗi, thêm ca |
| P1 | design, bước đưa lên | Thoát 0 không chứng minh đã lấy được tin | Địa chỉ sai máy chủ mà phép kiểm sau vẫn đạt | Dòng «ket thuc» có loi 0 và một nhịp có tin mới | fixed: sửa bước kiểm sau |
| P2 | contract AC-4 | Câu «mọi thứ ghi xuống đĩa» phủ cả nội dung tin gốc | Người ký tưởng bản thu sạch tên miền | Câu chữ | fixed: nói rõ nội dung tin gốc đứng ngoài |
| P2 | E6 | Lệnh không gỡ biến DB, và hứa điều không đo | Biến trỏ DB thường thì tệp ca thoát 2 | Lệnh chạy | fixed: gỡ biến, bỏ lời hứa |
| P2 | contract AC-2 | Luật quyền tệp nói hai kiểu | Quyền 640 lọt | Ca 640 | fixed: đúng 600, thêm ca |
| P2 | E3 | Khai thiếu tệp được quét, chưa định nghĩa tên máy chủ trần | Tên miền thêm vào tệp ca cũ mà bằng chứng không cũ đi | Danh sách tệp của E3 | fixed: khai đủ, ghi luật nhận và đối chứng |
| P2 | contract Notes | «Cảnh báo kêu» thiếu con số | Người gộp chờ cảnh báo mà không đọc nhật ký | Bảng cảnh báo: 6 nhịp | fixed: ghi 6 nhịp, khoảng 30 phút |
