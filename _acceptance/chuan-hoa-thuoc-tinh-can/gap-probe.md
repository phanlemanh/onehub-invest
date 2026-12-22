---
slug: chuan-hoa-thuoc-tinh-can
at: 2026-12-22T08:33:57Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions | Luật cho S10 với S08 làm chứng cho nhau khi S16 thiếu mẫu không có dòng sổ, Hỏi-1 không nói ra | Nhóm 29 căn so S16 lệch gần hết nhưng S10 trùng S08 thì vẫn thành đạt, số lệch S16 vào danh bạ | Số ô tách theo căn cứ; E4 có ca 29 căn S16 lệch | fixed: bỏ luật đó. Đạt chỉ theo so với S16. Đo thêm: khi hai nguồn trùng nhau, sàn đúng theo S16 ở 420/489 căn. Số ô chờ nối giảm từ 10.849 còn 2.453, hôm nay còn 1.200. Có dòng descope, E4 có ca này |
| P0 | decisions, contract, evals | Dung sai diện tích 0,5 m² quyết nhóm nào đạt mà chỉ nằm ở bảng phủ ca; chữ khác giá trị chưa định nghĩa | Đổi sang 1 m² mà mọi eval vẫn xanh; hai nguồn lệch 0,2 m² ghi hai số khác nhau | Ca 0,5 và 0,51; ca lệch 0,2 | fixed: dung sai vào câu hỏi 1 kèm số ô ở 0,1 và 1 m²; AC-3, AC-4, AC-5 định nghĩa; mỗi ô một phát biểu; E4, E5 có ca biên |
| P1 | contract, evals | Phép băm theo căn sẽ đỏ dù mã đúng vì bù làm theo ô | Căn có sàn S16 được bù hướng thì dòng view đổi | Băm theo ô | fixed: AC-8 và E9 băm tập căn, trường, giá trị của ô S16 có số; chiều đỏ ở căn có một phần số |
| P1 | contract, evals, design | Tim tường không có trong bảng số ô và trần; lệch 728 ô không giải thích | Ghi thêm ô tim tường mà không có trần để so | Trần đủ bảy trường | fixed: 728 chính là tim tường ở nhóm thiếu mẫu; bảng phủ ca §2 đủ bảy trường, trần tim tường và WC là 0 |
| P1 | contract, evals | Chỉ có trần, không có sàn cho số ô đổi trên màn | Ghi 40 ô mà mọi eval vẫn xanh | Đếm trên DB máy thu; sàn | fixed: sàn 900 ô ở AC-8, E9. Chưa đếm được trên DB máy thu vì khoá s4 đang có phiên khác giữ; đếm chỉ đọc là việc đầu tiên sau khi duyệt, dưới 900 thì dừng và báo |
