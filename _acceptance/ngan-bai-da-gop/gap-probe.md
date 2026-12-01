---
slug: ngan-bai-da-gop
at: 2026-12-01T13:30:00Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | Bản chữ chuẩn hoá trong SQL không được so với normText thật của bộ đọc; đếm độc lập có thể chép cùng phép sai | Chữ NFC/NFD hay lower() khác JS tách một bài đăng lại thành vài bản chữ giả; E1, E2, E6 vẫn xanh | Nhóm 1.000 bài thật bằng normText và bằng SQL, so số nhóm và cách chia; thêm ô NFC/NFD | fixed: AC-1 thêm ô NFC/NFD; AC-2 và E2 thêm phép so normText ↔ SQL trên 1.000 bài thật |
| P1 | contract | Hỏi-1 chưa có mục Câu hỏi trong contract; contract lặng lẽ bỏ hai nhãn của ô cơ hội, lối khác không có AC | Mạnh chọn lối khác mà contract không có AC nhãn, ngưỡng nghi khác căn không có đường đo, hàng vẫn xanh [thuoc-dang-den-invest-theo-nguon#F1] | Mục Câu hỏi + AC cho lối khác, Out of scope ghi tuỳ Hỏi-1 | fixed: thêm mục «Câu hỏi» với Hỏi-1, lối khác kèm AC-9, AC-10 phải thêm trước S2; Out of scope ghi «tuỳ Hỏi-1» |
| P1 | evals | E4 chỉ khẳng định âm, không đối chứng dương, không ghim hai câu trên màn | Kiểm vai hỏng làm mọi vai nhận chữ rỗng hay bộ bắt câu không gắn đường cloud: E4 xanh tầm thường | Cùng ca: ops nhận bản chữ khác rỗng, bộ bắt câu ghi ≥1 câu ở máy thu, 0 ở cloud; hai câu nguyên văn | fixed: AC-4 và E4 viết lại theo ba lần đọc với đối chứng dương và hai câu nguyên văn |
| P1 | design | Thiết kế và d-2 ghi khối cloud chỉ số đếm, thực tế mang tên nhóm và tên người; không soát tên nguồn thật, không ghim khoá người | Bảng xếp hạng người đăng lên cloud mang mã tài khoản Zalo hay tên có tên nguồn thật (tầng A), AC-6 vẫn xanh | Liệt đúng cột lên cloud, khoá người là sender_name, tên mang tên nguồn thật về NULL, chiều đỏ cấy | fixed: thiết kế, dòng sổ mới d-20261201T130634Z-8 (supersedes d-2), AC-6 và E6 thêm khoá sender_name, che tên nguồn, chiều đỏ «tên nguồn» |
| P2 | contract | Ô «84 912 345 678» lệch định nghĩa SĐT của thiết kế; ca 50 tin dùng chính regex của cheSdt | Ô đỏ khi chấm, hoặc regex thoáng nuốt giá viết nguyên dãy; SĐT viết kiểu lạ lọt mà vẫn xanh | Thống nhất định nghĩa; bộ dò độc lập; thêm ô âm giá nguyên dãy, mã toà | fixed: thiết kế nhận cả «84…»; AC-3 thêm «0912 34 56 78», giá «2.700.000.000», mã toà «CT2»; ca 50 tin dùng bộ dò độc lập |
