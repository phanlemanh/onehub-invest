---
slug: thu-muc-tam-rieng-ca-moc-s06
at: 2026-12-23T22:18:01Z
verdict: findings
p0: 0
p1: 2
p2: 4
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | E1, E2 | Không nói phép đo có thư mục tạm riêng | Hai lượt đo cùng máy đếm thư mục của nhau rồi đỏ oan | Chạy hai E1 và một E2 cùng lúc | fixed: mã đã đặt TMPDIR riêng, nay ghi vào expected và đã chạy thử ba lượt cùng lúc |
| P1 | E3, AC-3 | Quét hơn 300 tệp mà paths chỉ khai hai tệp | Tệp test mới đặt tên theo giờ vào sau, bằng chứng vẫn xanh | Đọc AC-3 | fixed: AC-3 chỉ hứa tại commit được chấm; việc canh về sau ghi ở Out of scope |
| P2 | E3 | Chưa định nghĩa «chỉ theo giờ» | Giờ gán vào biến hay new Date thì sót | E3 | fixed: quét cả hai dạng, thêm hai chiều đỏ và một đối chứng |
| P2 | AC-3 | Không nhắc lệnh mkdirSync bị bỏ | Người duyệt thấy một dòng xoá ngoài lời hứa | E3 | fixed: thêm vào AC-3 |
| P2 | Out of scope | Test collector vẫn có thể trùng mà không nói | Người đọc tưởng hết rủi ro | Đọc hợp đồng | fixed: ghi rủi ro còn lại ở hợp đồng và thiết kế |
| P2 | sổ quyết định dòng 5 | Không nói bộ test đầy đủ chạy ở đâu | Không có đường nền lẫn bộ test | Nhật ký lượt chấm | fixed: nêu feature_loop.suite_keys |
