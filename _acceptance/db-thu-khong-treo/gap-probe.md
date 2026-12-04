---
slug: db-thu-khong-treo
at: 2026-12-04T01:58:58Z
verdict: findings
p0: 0
p1: 4
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | Mẫu tên ca khớp 0 ca vẫn xanh; expected chung một câu | Đổi tên ca, lệnh vẫn thoát 0 | Khai số ca từng eval | fixed: dtt.sh đòi đúng số ca, expected riêng |
| P1 | evals | «đủ ca như trước» không được đo | 19 trong 20 ca bị bỏ qua vẫn đạt | So số ca với main | fixed: tam-tep.sh so moc-main.txt; mốc đã có số M5 |
| P1 | evals | Kiểm DB sót có thể xanh oan | Lệnh liệt kê lỗi cuối lượt, hoặc DB tạo ở cụm khác | Đối chứng thấy DB vừa tạo | fixed: đối chứng đầu lượt, soi DB trong lượt, kiểm mã thoát |
| P1 | evals | AC-2 không có đối chứng | Bộ đếm không thấy gì vẫn xanh | Ba bản phá | fixed: thêm ba bản phá |
| P2 | evals | Trần giờ và paths chưa khớp | Lượt thật vượt 60 phút bị cắt | Đặt theo số đo M5 | fixed: paths đã thêm; trần 5 phút, mỗi tệp 115 giây, theo số đo M5 ở 5cad4d72c + 25% |
