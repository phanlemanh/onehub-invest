---
slug: test-hop-dong-hai-phia
at: 2026-12-25T03:16:50Z
verdict: findings
p0: 2
p1: 3
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | AC-2, E1, E2, design §2.1 | Lưới chống lộ chữ thật có khe: bỏ qua giá trị ngắn, đường khai tên được miễn không giới hạn, cặp không có bản thật vẫn tính là sạch, không gì giữ thứ tự soát rồi mới đẩy | Tên người ba ký tự hay một số thật năm chữ số lên kho công khai và không rút lại được | E1, E2 | fixed: xét mọi giá trị ở mọi độ dài; đường khai phải kèm tập giá trị đóng; E2 in từng cặp, đòi đúng 19 so được và 2 chưa có bản thật; làn thu nộp commit chưa đẩy, soát xanh mới đẩy; E2 soát lại mọi bản từng lên nhánh công khai |
| P0 | design §2.3, §2.4, AC-6, E8 | Không nói giá trị vàng phía nạp nằm đâu và luật chỉ thêm có so nó không | Một PR đổi bộ nạp từ đồng sang triệu rồi sửa luôn giá trị vàng: mọi test xanh | E8 | fixed: ghi nơi chứa của cả hai phía, luật so cả hai; E8 có ba ca riêng, gồm ca sửa bộ nạp và giá trị vàng trong cùng commit |
| P1 | E9, E10, E15, AC-7 | Phép đo ghim vào mốc sẽ trôi khi main hay kho có thêm bản mới | Thêm một phiên bản hợp lệ, hay một PR khác sửa bộ thu, thì phép đo đỏ dù mã đúng | E9, E10, E15 | fixed: E9 chỉ xét 21 cặp có trước vòng; E10 chốt mốc trên hết 24/12 và cùng phạm vi trọn kho với AC-7; E15 so hai mốc ghi trong tệp; ghi rõ hai bản S02 v1 là BỎ QUA |
| P1 | design §2.4, §2.7, E8, E13 | Chưa định nghĩa nhánh gốc khi gốc chưa có mẫu và khi chạy ngoài PR | Chính PR này tự đỏ, hoặc luật xanh mà chưa so gì | E8, E13 | fixed một phần: bảng chọn gốc cho ba lúc chạy, bốn ca nhánh gốc, 0 cặp hay không đọc được thì thoát 2. Không mở PR nháp chỉ để thử: lượt thử trên ci-probe so với origin/main, còn cách chọn gốc của sự kiện PR do E8 thử |
| P1 | AC-5, E6, E7 | Bản làm hỏng đếm theo bộ nạp, không theo cặp | Bộ nạp thôi đọc giá S10 v8 mà test vẫn xanh | E6, E7 | fixed: E7 đếm 21/21 cặp, thử sai trường và sai đơn vị ở từng nguồn; mỗi cặp phải ghim một ô mang nghĩa; AC-5 nói rõ S02 thử bằng gì |
