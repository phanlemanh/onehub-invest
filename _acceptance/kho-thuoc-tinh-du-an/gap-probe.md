---
slug: kho-thuoc-tinh-du-an
at: 2026-12-03T19:22:38Z
verdict: findings
p0: 3
p1: 7
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Trần diện tích 100.000 m² của 113 áp cho mọi đối tượng | dự án trên 10 ha không ghi được | ca 4.200.000 và 100.001 | fixed: §3, §4 sửa hàm 113; AC-1, AC-3 |
| P0 | contract | Chỉ mục duy nhất không có nguồn | nguồn thứ hai cùng giá trị bị mất lặng lẽ | đếm hai dòng sống | fixed: bắt buộc mã nguồn; AC-2, AC-4 |
| P0 | evals | E10 cấm sửa test chép cứng sổ từ vựng | thêm một trường là đỏ | danh sách test được sửa | fixed: Notes, E10 nêu tên; itest S16 dòng 90 cho thêm trường |
| P1 | design | Một nguồn đổi giá trị thành lệch giả | view báo lệch khi chỉ có một nguồn | ca đổi giá trị | fixed: một giá trị sống mỗi nguồn; AC-4, E4 |
| P1 | design | Cách so giá trị chưa rõ | «100» với «100.0» thành lệch | cặp giá trị | fixed: §4 quy tắc từng kiểu; E4 |
| P1 | contract | Thiếu ba ca phải rút dòng kế thừa | toà giữ chủ đầu tư sai | số dòng sống | fixed: §5, AC-6, E6 |
| P1 | design | Cách lùi thiếu bước | lùi xong còn trigger và dòng sổ | băm ref_lookup | fixed: §7, AC-9, E9 |
| P1 | evals | Kiểm đêm không xét miền giá trị | mã ngoài danh sách lọt | dòng fail | fixed: AC-8, E8 |
| P1 | evals | Số trường không khớp bảng | ô kỳ vọng sai | đếm ô | fixed: 27 trường, 70 ô được phép |
| P1 | design | Field ưu tiên 1–2 bị cắt mà không hỏi | cắt phạm vi ngầm | bảng từng field | fixed: §3 bảng cắt; Hỏi-2 ở Cổng Phạm vi |
| P2 | contract | Chạy lại 026 nổ; chỉ thử một bộ đúc nút | lỗi ở dòng Ecopark | lượt chạy lại | fixed: §6, AC-7, E7 |
| P2 | design | Giấy tờ gom hợp trái với người quyết thắng | người không bỏ được giấy tờ sai | ca người quyết | fixed: §4, AC-4, E4 |
