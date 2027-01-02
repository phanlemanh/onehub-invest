---
slug: va-goc-bo-hen-khoi-dong-lai
at: 2026-12-28T23:45:51Z
verdict: findings
p0: 1
p1: 4
p2: 4
---

Một lượt, tác tử context sạch, đọc hồ sơ, mã gateway, mã plugin, thư viện kênh, bộ canh và nhật ký; không chạy gì. Máy soạn kiểm lại từng điểm trên mã, đo lại
trên bản giả rồi mới sửa. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract AC-2, AC-3, evals E1 tới E3 | Gateway tự hỏi phiên mỗi phút, hồ sơ không tính; lượt hỏi hỏng còn tắt kết nối đang sống | Câu «không tự đăng nhập lại lần nào» sai trên máy thật mà phép đo vẫn xanh | Chạy vòng mỗi phút trong khung đo, đếm đăng nhập và dòng nhật ký | fixed: đo lại, viết lại AC-1 tới AC-3, thêm ca kết nối đang sống |
| P1 | design, evals E3 | Mã lỗi của máy chủ có thể nằm trong lớp mã hoá; đọc nó phải chạm đường gửi | Phép đo xanh với mã đặt giả ở lớp ngoài, máy thật vẫn không có mã | Bỏ lời hứa đọc mã | fixed: bỏ khỏi AC-3 |
| P1 | contract AC-2, evals E2 | Kho phiên bận bị gọi là không có phiên | Kho bận một nhịp là kênh nằm chết | Tách đọc lỗi khỏi không có phiên | fixed: thêm dạng lỗi thứ bảy và bản phá riêng |
| P1 | evals E5 | Bộ canh thật có lệnh tắt gateway; chỉ dựa vào lệnh giả | Đường lệnh giả hỏng một lần là tắt gateway thật | Rào chặn chạy lệnh thật, kiểm lệnh giả trước mỗi lượt | fixed: thêm rào, bảng lớp nào bộ đọc nào |
| P1 | contract AC-4, evals E4 | Thiếu ca phiên trong bộ nhớ hỏng mà phiên lưu còn | Hàm cũ gọi hàm mới thì đường gửi mở thêm mà 15 ca vẫn xanh | Trạng thái thứ tư | fixed: 20 ca, thêm bản phá |
| P2 | contract AC-2 | Bước hai của đăng nhập hỏng xếp vào hai chỗ trái nhau | Người viết chọn đại một bên | Một ca cho mỗi tổ hợp | fixed: Coverage và E2 ca (7) |
| P2 | contract Context | Đếm 12 lần đóng từ 24/11 là sai, phải từ 25/11 | Người duyệt đọc nhầm mức đứt | Đếm lại từ nhật ký | fixed: đổi mốc, nêu đợt 23 và 24/11 |
| P2 | contract Notes | Nói ba đường cảnh báo luôn báo là quá | Khởi động ban đêm lúc mất mạng chỉ còn một đường | Bảng theo ca | fixed |
| P2 | evals E3 | Chỉ cấm một chữ bộ canh dò | Dòng mới làm bộ canh báo nhầm | Rút danh sách chữ từ chính script | fixed |
