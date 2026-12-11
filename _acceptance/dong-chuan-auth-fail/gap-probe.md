---
slug: dong-chuan-auth-fail
at: 2026-12-05T13:05:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | E2 chỉ thử envelope lỗi đầu lượt với code=401 trong khi luật là code ≠ 1 | ZK chỉ bắt code===401, E2 vẫn xanh; nguồn thật trả code=-1 thì S08 im như S02 | Thêm ô code=0, code=-1 ở lời gọi đầu, mỗi ô đúng 1 dòng; chiều đỏ bản chỉ bắt code===401 | fixed: E2 lên 13 ô, có code=401, 0, -1 và đột biến «chỉ bắt code===401» |
| P1 | contract | Không nêu đường cắm thử bắt buộc mà E4, E5 dựa vào | ZK bỏ hay viết cứng gốc nguồn, P3 không trỏ CLI thật sang máy chủ giả, mất tính xuyên lớp | Liệt biến env bắt buộc; kiểm trước E4 rằng CLI chỉ gọi máy chủ giả | fixed: design §4 và Notes hợp đồng liệt 12 biến đã có trong mã; E4 đếm lời gọi tới máy chủ giả 127.0.0.1 trước lượt |
| P1 | design | Dòng sổ d-5 trích chú thích mã không quyết ranh «chỉ lời gọi đầu»; đây là đánh đổi báo nhầm với im | Mạnh ký vì tưởng mã đã quyết; báo nhầm hay im một tuần mà không ai chọn | Chuyển thành câu hỏi ở Cổng Phạm vi, hai lối kèm giá | fixed: dòng sổ mới thay d-5 thành câu chỉ-người (Hỏi-1), khuyến nghị A báo mọi envelope lỗi; bản nháp theo A, ô E2 ghi kỳ vọng đổi nếu chọn B |
| P2 | evals | Ca 401 quỹ căn và chi tiết không ghim nhiều phần tử, không phân biệt gọi một lần với gọi trong vòng lặp | 5 dự án cùng 401 cho 5 dòng, E2 vẫn xanh | Ô hai dự án cùng 401 ở quỹ căn và ở chi tiết, assert đúng 1 dòng | fixed: hai ô hai dự án; design ghi cờ một-dòng-mỗi-lượt vì lỗi chi tiết hôm nay bị nuốt để thu tiếp; đột biến «gọi trong vòng lặp» |
| P2 | contract | AC-5 buộc S10, S16 không chuyển tiếp đầu ra bộ chạy trong mà design không nói | Bộ thu đang chuyển tiếp thì E5 đỏ vì hành vi có sẵn, hoặc P3 nới E5 | Design ghi rõ chuyển tiếp hay không; E5 tách hai nhóm assert | fixed: soát mã — spawnSync bắt đầu ra, collector không in; design §4 ghi giữ nguyên; E5 tách nhóm (a) dòng AUTH FAIL, (b) đầu ra CLI |
