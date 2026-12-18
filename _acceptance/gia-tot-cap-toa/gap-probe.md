---
slug: gia-tot-cap-toa
at: 2026-12-01T10:05:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
claims_input: ok
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Tử số ô 2 (D7, AC-5) không lọc căn hộ và gắn, khác mẫu số ô 1 (AC-9) | Tin shophouse gắn toà có hạng thổi tỉ lệ vượt 50% khi căn hộ thật chưa tới | AC-5 thêm shophouse và xung_dot không đếm; AC-9 cùng tập lọc, in ngoai_o1 = 0; đột biến bỏ lọc căn hộ đỏ | fixed: D7, AC-5, AC-9, E5, E9 |
| P1 | contract | Chưa nói tin toà đủ 10 có vào nhóm phân khu không | Toà B 4 căn cạnh toà A 12 căn ra cap khác nhau tuỳ cách hiểu, test cùng tác giả xanh cả hai | Ô ma trận toà A 12 + toà B 4, n = 16; đột biến lối còn lại đỏ | fixed: D3, AC-2, E2, dòng sổ mot-loi |
| P1 | contract | opportunity.md trống ngưỡng | Phiên nghiệm thu đọc ngưỡng trống, ngưỡng đặt sau khi thấy số | Điền SỐNG/CHẾT/timebox trước Cổng Phạm vi | fixed: opportunity.md điền đề xuất; Cổng Đáng gom về giám sát (đợt) |
| P2 | evals | E10 thiếu màn subzone và bốn trạng thái | Lib đúng mà page dựng sai trạng thái toà chưa đủ căn | Thêm năm bước chụp | fixed: E10 bước 6–10 |
| P2 | design | Dòng sổ tầng trích câu không quyết nguồn tầng và việc ẩn tin | Người duyệt tưởng cách lọc đã chốt theo mục 42 | Dòng chỉ-người hoặc câu trích quyết thật | fixed: dòng Hỏi-3 chỉ-người supersedes d-20261201T074903Z-4 |
