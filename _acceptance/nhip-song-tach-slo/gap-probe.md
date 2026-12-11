---
slug: nhip-song-tach-slo
at: 2026-12-03T19:29:29Z
verdict: findings
p0: 0
p1: 3
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Trạng thái song ở chế độ --json tự mâu thuẫn | Không lối nào vừa một dòng ở stdout vừa JSON.parse được | Bảng sáu ô luồng ra | fixed: AC-4 ghi luồng từng ô, E4 in 6/6 |
| P1 | evals | Biên 22:00 chỉ so trạng thái nên không bắt được biên sai; thiếu ô 1.800 giây của luật giữ đỏ | Biên viết <= hoặc luật giữ đỏ viết > vẫn xanh | So cả khung và ngưỡng, thêm ô 21:30:00 | fixed: E1, E2 thêm ô, đột biến và số assert |
| P1 | contract | Hai lựa chọn ngoài câu giao ghi như máy quyết; ngưỡng lúc giữ đỏ chưa định nghĩa | Người ký không biết lệnh sẽ thoát 1; bên đọc so tuổi với 10.800 ra kết luận trái | Hỏi ở Cổng Phạm vi, trường held | human-gate1: Hỏi-1, Hỏi-2; ngưỡng lúc giữ đỏ là 1.800, E6 thêm ô |
| P2 | contract | «Một định nghĩa» đổi thành hai bản so với nhau mà không có dòng sổ; lưới thiếu biên và tuổi âm | Cổng sau cãi câu chữ; mtime tương lai che kênh đứt | Dòng sổ, lưới 153 ô | fixed: sổ và Notes; E3 lưới 153 ô; mtime tương lai ghi là giới hạn |
| P2 | evals | Số 41.003 và 29.138 không khép; vế không ghi gì đo không được | Fixture lọc hụt vẫn xanh | Khoá số mốc; băm cây fixture | fixed: design ghi luật đếm, E8 khoá số, E9 băm trước sau có đối chứng |
