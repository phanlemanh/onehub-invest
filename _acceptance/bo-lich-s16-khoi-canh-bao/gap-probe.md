---
slug: bo-lich-s16-khoi-canh-bao
at: 2026-12-26T11:37:49Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

# Phản biện context sạch: bo-lich-s16-khoi-canh-bao

Một tác tử tươi chỉ đọc thiết kế, hợp đồng, phép đo và sổ quyết định; không đọc mã, không chạy phép đo nào.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | Lệnh lọc theo tên ca xanh cả khi không ca nào chạy | Ca «bật lại» đặt sai tên thì phép đo vẫn thoát 0, tiêu chí được ghi đạt mà chưa đo | Số ca đã chạy theo từng tiền tố | Đã sửa: E1, E3 đi qua lệnh đếm ca, thiếu một tiền tố là đỏ |
| P1 | sổ | Việc đụng chữ hai hồ sơ đã ký chưa thành câu hỏi cho người duyệt | Người duyệt không biết phép đo của hồ sơ kia sẽ đỏ nếu ghim lại | Danh sách điều đã ký bị đụng | Đã sửa: thêm một câu hỏi trong sổ và bảng hai hồ sơ trong thiết kế |
| P1 | evals | Lượt khô trên máy thu đỏ oan khi lịch S16 chạy lại hay một job khác vắng | Ghim lại về sau đỏ dù mã đúng | Ba kết cục: đạt, trượt, không đo được | Đã sửa: E2 đọc danh sách lịch trước, thiếu điều kiện thì nói không đo được |
| P1 | evals | Phép đo phạm vi không thấy tệp sửa sau commit chốt | Sửa thêm ngoài phạm vi sau khi chốt mà vẫn xanh | Tệp ngoài danh sách từ commit gốc tới đầu nhánh | Đã sửa: trước khi gộp xét tới đầu nhánh, sau khi gộp so hai commit cố định |
| P2 | contract | Tiêu chí 4 cấm thêm dòng ở mọi tệp mã trong khi phải thêm ca kiểm | Người chấm đọc đúng chữ thì đánh trượt | Tên tệp và số dòng | Đã sửa: chỉ cấm thêm dòng ở bảng job, nêu đủ bốn tệp |
