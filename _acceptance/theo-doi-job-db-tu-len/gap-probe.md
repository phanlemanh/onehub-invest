---
slug: theo-doi-job-db-tu-len
at: 2026-12-22T14:43:25Z
verdict: findings
p0: 0
p1: 5
p2: 0
---

Một lượt, tác tử context sạch, chỉ đọc hồ sơ và bài học từ hồ sơ trước. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, contract AC-2 | Chỉ nhận ra lần khởi động máy, không nhận ra lần đăng nhập lại | Đăng xuất rồi đăng nhập, job hỏng, số lượt 1 trùng 1, không ai được báo | Thêm ca phiên mới mà máy không khởi động lại | fixed: đổi sang so số lượt của chính bộ đẩy, phủ cả hai ca; AC-2, E2 |
| P1 | design, contract AC-3, evals E3 | Đồng hồ chỉnh lúc máy mới lên thì giờ khởi động vượt lần đọc trước | Một lượt đỏ bị đếm hai lần, job ngưỡng 2 mở issue nhầm | Ca chỉnh tới 10 phút khi máy mới chạy 5 phút | fixed: bỏ hẳn đồng hồ khỏi cách nhận biết; AC-3, E3 viết lại |
| P1 | evals E5, contract AC-5 | Phép đo chưa chứng từng ca bị sửa còn giữ ý kiểm [d-20261222T085256Z-34] | Một ca thành luôn đúng mà E5 vẫn xanh, người ký tưởng đã chứng | Mỗi ca một lỗi cấy riêng, chạy trọn tệp test khi thêm job thử | fixed: E5 có ma trận sáu ô và chạy trọn; sửa chữ bảy ca thành sáu ca đổi số cộng một ca runbook |
| P1 | contract AC-2, evals E2 | Không đo việc đóng issue khi sang phiên mới | Issue mở, máy khởi động lại, job chạy tốt, issue vẫn treo và nhắc mỗi 6 giờ | Hai ô: đang mở rồi mã 0, đang mở rồi mã 1 | fixed: AC-2, E2 thêm hai ô |
| P1 | evals E3, E5 | Test chạy ở CI phụ thuộc một commit ghi cứng | Lần sau đổi hành vi hợp lệ thì test vẫn đỏ | Dời phép so mã cũ sang script của hồ sơ, thiếu commit thì thoát khác 0 | fixed: dời sang E5 phần 5; contract ghi rõ a4635e5ae là gì; đã chạy git diff thư mục VH5, rỗng |
