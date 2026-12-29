---
slug: thuoc-tt1-theo-chu-giu-cho
at: 2026-12-23T00:29:49Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

# Phản biện context sạch — HT86 thước TT1 theo kịp chữ giữ chỗ

Một tác tử tươi đọc đúng năm tệp (thiết kế, hợp đồng, evals, sổ, bài học hồ sơ trước), không đọc mã.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, design, evals E7 | Số đích ghi 1.151 trong khi lối khuyến nghị đếm 1.134, không nói 17 tin kia ở đâu | Người duyệt chờ 1.151, thước in 1.134, biên 10% nuốt mất phần chênh | Tổng ba cột bằng tuyệt đối số tin cổng, cùng ảnh chụp DB | fixed: 17 tin là «chờ sync» (dải vừa có), ghi vào thiết kế và đường đo; AC-7, E7 đòi bằng tuyệt đối |
| P1 | contract AC-7, evals E7 | p90 là số Hỏi-1 đổi nhiều nhất mà không được đo trên dữ liệu thật | Mốc của dải đến muộn tính sai, p50 vẫn trong biên, p90 sai nhiều ngày | Thêm p90 và chiều đỏ trả mốc về dữ kiện đầu | fixed: AC-7, E7 thêm p90 và --cay-moc-cu |
| P1 | contract AC-1, AC-2, evals E1, E2 | Thiếu ô tin có m² mà còn dữ kiện dải | Mã lấy mốc muộn cho cả tin có m², độ trễ của tin cũ đổi mà ca vẫn xanh | Thêm một tin có m² còn dữ kiện dải muộn, chiều đỏ riêng | fixed: bảng phủ sáu loại tin, E2 thêm tin và chiều đỏ; view 158 đòi thiếu m² nên tin ấy không có dòng dải |
| P1 | contract AC-4, evals E4 | Hứa về lượt GitHub thật mà chỉ đo bản dựng lại | Postgres của job khác bản dựng, ca DB vẫn không chạy trên GitHub mà phép đo xanh | Đọc nhật ký lượt CI thật; thiếu DB trong job phải đỏ | fixed: thiếu DB trong job là đỏ; đọc nhật ký CI của PR thành điều kiện gộp trong Notes |
| P1 | contract AC-6, evals E6 | Ca canh chỉ thử hai dạng thoát | Tệp mới thoát qua hàm phụ, ca canh vẫn xanh | Ma trận dạng thoát viết trước | fixed: bốn dạng, đọc cây cú pháp; dạng bọc ca trong if khai là giới hạn |
