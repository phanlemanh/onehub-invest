---
slug: ca-thu-chia-tran-khong-giet-phien-khac
at: 2026-12-25T04:17:30Z
verdict: findings
p0: 0
p1: 2
p2: 6
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | E3, AC-3 | Bộ lọc dòng bỏ sót mẫu lỗi mong đợi, một số đột biến và trần thời gian | Nới một mẫu lỗi thành nhận mọi lỗi mà E3 vẫn xanh | E3 | fixed: so trọn tệp sau mười chỗ đổi đã khai, thêm ba chiều đỏ |
| P1 | E3 | Phép dò theo tên không thấy lời gọi qua hằng TEN_PHOT | Lỗi cũ quay lại mà E3 báo 0 chỗ | E3 | fixed: dò theo danh sách cho phép, thêm chiều đỏ; E2 chạy thêm ca (5) |
| P2 | E2 | Tên tiến trình mồi viết cứng | Đổi TEN_PHOT thì E2 xanh giả | E2 | fixed: đọc tên từ tệp đang chấm, không đọc được thì thoát 2 |
| P2 | tệp test | Lượt bị ngắt giữa ca để sót tiến trình giả sống mãi | Mỗi lần ngắt sót thêm một tiến trình | Đọc tệp giả | fixed: tiến trình giả tự thoát sau 5 phút |
| P2 | do.mjs | Bị SIGTERM thì không dọn mồi | Lượt chấm hết giờ để sót hai tiến trình | Gửi TERM giữa E2 | fixed: bắt tín hiệu rồi thoát qua đường dọn |
| P2 | evals.yaml | Câu «chạy lại sau khi gộp vẫn đúng» nói quá | Hàng khác sửa tệp test thì E3 đỏ | Đọc evals.yaml | fixed: sửa câu; bản cũ chạy với script ở commit gốc |
| P2 | AC-1 | Không nói bản cũ chỉ chạy hai ca | Người đọc hiểu nhầm phạm vi chiều đỏ | Đọc AC-1 | fixed: AC-1 ghi rõ; đối chứng một mình chạy đủ năm ca |
| P2 | Out of scope | Không nêu hồ sơ đã ký đọc tệp test này | Bằng chứng cũ âm thầm | pre-merge-check --base origin/main | fixed: ghi vào Out of scope |
