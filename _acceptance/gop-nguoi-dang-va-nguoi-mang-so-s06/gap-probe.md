---
slug: gop-nguoi-dang-va-nguoi-mang-so-s06
at: 2026-12-01T07:58:08Z
verdict: findings
p0: 0
p1: 3
p2: 2
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | decisions | d-2, d-3 ghi kho_dao false dù lượt áp gộp khoảng 13.697 người và lùi chỉ về split | Ký phạm vi tin là đảo được, áp xong mới thấy lùi không về nguyên trạng | Dòng chỉ-người kho_dao true, AC lùi hàng loạt đo băm | fixed: dòng mới thay d-2 thành câu hỏi khó-đảo (Hỏi-1), thêm AC-9 + E9 lùi hàng loạt đo băm |
| P1 | evals | E8 chỉ so sau > trước và khớp đếm sau, không so với số cặp đủ điều kiện trước gộp | Lỗi chỉ gộp 300/13.697 vẫn xanh | Đếm độc lập trước giao dịch, assert số gộp = số cặp | fixed: AC-8, E8 so số gộp và số môi giới sau với đếm độc lập trước giao dịch |
| P1 | design | Thẻ nhiều–nhiều S06 có thể sinh khi công tắc tắt, ghi DB máy thu trước lượt áp | Lượt đêm ghi thẻ S06 sau khi gộp PR, ngoài hồ sơ áp | Ô thẻ theo công tắc trong AC-2/E2 | fixed: design bước 3 chặn thẻ S06 theo công tắc; AC-2 + E2 ca (d) có đột biến |
| P2 | contract/evals | AC-8 năm thứ không ai đo; AC-4/6/7 thiếu cross-layer; E4–E6 thiếu thông điệp ghim, E5 thiếu đối chứng dương | Hồ sơ áp thiếu mục mà AC-8 xanh | Soát năm mục, sửa tag, ghim thông điệp | fixed: E8 soát năm mục ap-may-thu.md; tag và layer; thông điệp ghim + đột biến E4–E6; đối chứng dương E5 |
| P2 | decisions/contract | Căn cứ bỏ coverage-scan không quyết việc bỏ; thiếu chiều theo thời gian | Số gộp rồi thành dùng chung không ai đo | Dòng sổ một-lối; thêm chiều vào bảng và E3 | fixed: dòng mới thay d-7; bảng phủ ca thêm chiều theo thời gian và thẻ theo công tắc; E3 thêm ca lượt hai |
