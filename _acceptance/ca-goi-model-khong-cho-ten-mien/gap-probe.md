---
slug: ca-goi-model-khong-cho-ten-mien
at: 2026-12-29T18:41:42Z
verdict: findings
p0: 0
p1: 4
p2: 3
---

# Phản biện context sạch: ca-goi-model-khong-cho-ten-mien

Một tác tử tươi chỉ đọc thiết kế, hợp đồng, phép đo, sổ quyết định, tệp ca và hàm nó canh; không chạy phép đo nào.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design | Nguyên nhân mới dựng lại được triệu chứng, chưa có số đo của chính lần đỏ trên M5 | Dịch vụ tra tên của máy mới là chỗ nghẽn thì tên mới vẫn đỏ | Nhật ký của đúng lượt đỏ | Đã sửa: nhật ký M5 lúc 00:36:47 cho thấy hai máy chủ IPv6 không trả lời, tổng 6,2 giây |
| P1 | evals | Vế không hỏi máy chủ được chứng minh bằng chính bản giả | macOS vẫn gửi tên đi hỏi mà phép đo xanh | Đếm câu hỏi trong nhật ký hệ thống, có đối chứng | Đã sửa: E1 đếm trên macOS, tên thường phải thấy câu hỏi, tên mới phải ra 0 |
| P1 | evals | Sửa mã chạy thật sau commit chốt thì E3 không thấy | Một commit thêm sau chốt lọt qua | Một commit thử trên kho tạm | Đã sửa: xét commit riêng của nhánh từ chốt tới đầu nhánh, có chiều đỏ |
| P1 | evals | E3 đếm câu hỏi ở cây đang đứng | Hàng sau thêm câu hỏi hợp lệ thì E3 đỏ oan | Đọc tệp ca ở commit chốt | Đã sửa |
| P2 | evals | Số 9 ca viết cứng | Main thêm ca vào tệp thì đỏ oan | Ít nhất 9 ca, 0 đỏ, 0 bỏ qua | Đã sửa |
| P2 | evals | Trần 1 giây quá sát cho lần tra đầu | Máy tải nặng thì đỏ oan | Trần 3 giây, thấp hơn hạn của ca | Đã sửa |
| P2 | design | Bảng số đo không nói máy nào | Người duyệt tưởng M5 đã được đo | Mỗi dòng có tên máy | Đã sửa |
