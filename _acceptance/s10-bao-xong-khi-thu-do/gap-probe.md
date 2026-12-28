---
slug: s10-bao-xong-khi-thu-do
at: 2026-12-26T22:46:22Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals E2 | Chiều đỏ đòi cả ba ca dở đều được nạp ở bản cũ, nhưng ca không có tệp kết quả thì bản cũ đã không nạp | Phép đo đỏ dù mã đúng, hoặc người viết lặng lẽ bỏ ca | Chỉ áp chiều đỏ cho ca có phần đã thu | fixed: ca không có tệp chuyển sang AC-2 (đã báo hỏng từ trước vòng, đối chiếu mã 27/12); chiều đỏ còn ba ca có số bảng lớn hơn 0 |
| P1 | evals E1, E2 | Không có ca sát ngưỡng thiếu một dự án | Mã cho lệch vài dự án thì lượt 119 trên 120 vẫn được nạp | Ca 119, 120, và 120 có dự án hỏng | fixed: E1 thêm ba ca và bản phá lệch một |
| P1 | contract AC-1, decisions | Chưa định nghĩa số đã duyệt; căn cứ nói hai số chốt cùng lúc thì phép so vô nghĩa; thiếu ô lượt có trần [sua-thuoc-gt5-gom-tin#F1] | Lượt chạy đúng trần bị báo hỏng oan | Định nghĩa hai số, thêm ca có trần | fixed: AC-1 định nghĩa, Coverage thêm ô trần, dòng sổ mới thay dòng cũ và nói rõ đây là rào cho lần sửa sau |
| P1 | evals E2, E3, contract Notes | Không chứng được bản dựng nào đang chạy | Hai bản so nhau thật ra là một; sau khi gộp quên dựng lại mà vẫn tưởng xong | Dựng riêng hai thư mục, so mã băm | fixed: E2, E3 in và so mã băm; Notes thêm bước so băm bản dựng |
| P1 | evals E2 | Chỉ xét dòng bước mang mã khác 0, không xét chữ hỏng trong sổ | Bên đọc sổ xếp sai mà phép đo vẫn xanh | Cho log vừa in đi qua bộ nạp sổ thật | fixed: E2 đọc view lượt chạy trên cụm dùng một lần |
