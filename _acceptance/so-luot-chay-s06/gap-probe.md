---
slug: so-luot-chay-s06
at: 2026-12-21T10:13:16Z
verdict: findings
p0: 1
p1: 3
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | ledger, design, evals | Căn cứ «bộ cảnh báo có sẵn thấy lượt nạp hỏng» trích câu không nói nơi quét lịch; E7 đưa thẳng tệp log cho hàm đọc | Lịch nằm ngoài nơi quét thì bộ nạp hỏng mà không ai được báo | E7 để bộ cảnh báo tự liệt kê log từ lịch đã cài | fixed: đã đọc mã, bộ đẩy quét cả LaunchAgents lẫn pipeline/cron; dòng sổ mới trích đúng câu ấy thay dòng cũ; design §3.6, AC-6, E7 đi trọn từ lịch tới dòng báo, có chiều đỏ |
| P1 | evals, contract | E8 đo «job không đổi» bằng diff của nhánh đang đứng | PR sau sửa scripts/ rồi ghim lại hồ sơ này thì đỏ oan; trên main thì diff rỗng mà vẫn xanh | Ghim hai sha của vòng | fixed: AC-7 tách hai vế; E11 mới chạy trên hai sha ghi trong hồ sơ; E8 không đọc git |
| P1 | design, evals | Khoá dòng và khoá lượt chỉ mịn tới giây | Dòng hỏng cùng giây với dòng xanh bị bỏ; hai lượt cùng giây nhập làm một; cắt log giữa lượt tách lượt làm đôi | Ô cùng giây khác mã, ma trận không sleep, ô cắt giữa lượt | fixed: khoá theo băm dòng và lần xuất hiện, hậu tố khoá lượt, lượt đang mở đọc từ sổ; E5, E6, E9 thêm ô |
| P1 | design, contract | Mã thoát 3 không có đường về 0; --kiem không thể đạt 100% | Một dòng hỏng thành 96 cảnh báo mỗi ngày, lỗi thật chìm | Ô chạy lại lần hai, --kiem trên log có dòng lệch và log đã cắt | fixed: bảng job_step_rejects, chỉ thoát 3 với dòng lỗi mới; --kiem đếm riêng; E4, E7 thêm ô. Không điền lại step_no cho bước khai muộn: E8 đỏ ngay khi tệp bọc thêm bước mà chưa khai |
| P2 | contract | Câu đo chỉ lọc failed nên bỏ sót lượt bị giết | Máy khởi động lại giữa lượt đêm, truy vấn trả 0 dòng | Câu đo trả cả lượt bị cắt | fixed: trạng thái interrupted và open; E6 chạy nguyên văn câu trong Đường đo |
