---
slug: bi-danh-toa-con-thieu
at: 2026-11-30T10:40:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | AC-5 chỉ đòi rời vùng = 0 ở GP; bảng phủ ca thiếu ô gắn vùng OP1 và Smart City ở r6 | Hệ OP1 dùng đúng cơ chế đã làm 283 tin GP rơi khỏi phân khu ở r3, mà không ô nào đỏ | AC-5, E5 đòi rời vùng = 0 cho cả ba dự án; chiều đỏ cấy một tin OP1 rời vùng | fixed: AC-5 phủ cả ba dự án, E5 thêm cờ --roi-vung; bảng §2 thêm dòng rời vùng (r6: 0·0·0) |
| P1 | contract | Không có thước độ đúng cho tin mới gắn; PL35 không phủ Smart City; ngưỡng «gắn nhầm không tăng» không có đường đo cho tin mới | 41 tin A1–A3 gắn nhầm nếu Hỏi-1 sai mà E6 vẫn xanh | Mẫu 30 tin mới gắn có hạt giống, chấm tay ≥ 90% | fixed: AC-4 (judgment) mẫu 30 tin, ≥ 27/30, eval E4; dòng sổ d-…-14 |
| P1 | design | Luật §3.4 (Hỏi-2) chưa chạy khô; ngưỡng ≥ 40 chỉ là ước | Duyệt theo lợi ích chưa đo; số thật dưới 40 thì AC-6 đỏ | Chạy khô luật trên DB máy thu trước Cổng Phạm vi | fixed: đã chạy khô r8 (chữ bài + model): 0/127. Bỏ luật khỏi thiết kế, Hỏi-2 đổi thành đưa E1/E2 ra ngoài phạm vi (dòng d-…-13 supersedes d-…-8) |
| P2 | contract | Ngưỡng ở opportunity.md (H2 79, E1 52, E2 51) lệch số đo và AC-6 | Nghiệm thu chấm theo opportunity thì E1/E2 «chết» dù eval xanh | Ngưỡng một nguồn; thẻ Hỏi-2 nói rõ E1/E2 đạt bao nhiêu | fixed: Hỏi-2 ghi «chấp nhận thì E1/E2 đạt 0/127»; số chốt chốt ở Cổng Phạm vi (bat_khi đã để «số chốt ở Cổng Phạm vi») |
| P2 | contract | AC-8 không nêu tên bốn rule_id; diễn tập lùi so tổng số, không so tập dòng | Sao lưu sót một rule_id hay lùi rút sai dòng mà tổng bằng nhau | Liệt bốn rule_id; so tập (bài, đích, rule_id) với sao lưu | fixed: AC-8, E8 liệt bốn rule_id, so tập chênh 0 dòng, chiều đỏ cấy dòng lạ |
