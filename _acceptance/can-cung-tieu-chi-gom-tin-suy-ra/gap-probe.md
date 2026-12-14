---
slug: can-cung-tieu-chi-gom-tin-suy-ra
at: 2026-12-01T07:41:32Z
verdict: findings
p0: 0
p1: 3
p2: 2
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | AC-6 và ngưỡng so «số tab = số dòng» không tính trần 20 dòng của CG17, trong khi AC-1 so min(tong, 20) | Trên bản chép máy thu, căn có hơn 20 căn cùng phường luôn tab > số dòng kể cả sau sửa: E6 đỏ oan hay probe tự nới định nghĩa | AC-6, E6, Đường đo theo min(tong, 20); in số căn tab > 20; AC-1 phủ căn tong > 20 | fixed: AC-1, AC-6, E6, Đường đo, design doc ghi trần 20 (CG17 Hỏi-1 đã ký) |
| P1 | evals | E4 không đòi ≥ 1 dòng suy ra, không ghim căn và chế độ; AC-4 thiếu cross-layer | Căn có m² ở chế độ cùng tiêu chí không có dòng suy ra: E4 xanh trên tập rỗng, đột biến bỏ ganKhoangSuyRa không đỏ | Ghim s-a-0 và h-that ở chế độ chỉ phường, assert ≥ 1 dòng suy ra, cross-layer | fixed: AC-4 cross-layer, E4 ghim hai tab + assert ≥ 1 + layer backend-effect |
| P1 | design | Đặc tả UX hứa badge và mức giảm trong tab nhưng không eval nào đo DOM của tab; lý do bỏ ui-observed chỉ nêu chi phí | Hàng trong tab đọc pricePerm2 nên dòng suy ra in «—»; E4 xanh mà màn sai | Eval vẽ tab với dòng có khoangSuyRa, hoặc bỏ lời hứa | fixed: soát code thấy đúng lỗi này; thêm ô khoảng trong Hang (deal-similar.tsx), E7 vẽ thật jsdom + E8 cổng thiết kế; bỏ lời hứa badge; d-4, d-5 thay bằng dòng mới |
| P2 | evals | Ca bảng vắng của E5 đổi tên bảng trong giao dịch mà app đọc qua pool khác | App không thấy thay đổi chưa commit hoặc chờ khoá | Ghi rõ client chung giao dịch, assert coBangSuyRa false | fixed: E5 ghi pool.query trỏ vào client giao dịch (như CG16-AC-7) và assert coBangSuyRa() === false |
| P2 | contract | Lựa chọn chỉ-người d-6 (đếm ở S4 hay chờ áp CG16) không thành câu Hỏi; số trên màn phụ thuộc lịch áp CG16 không khai | Ký phạm vi không thấy lựa chọn; hàng coi là xong khi màn chưa đổi | Mục Hỏi trích d-6, ghi phụ thuộc lịch áp CG16 | fixed: Đường đo ghi phụ thuộc lịch áp CG16 và số hôm nay 0; d-6 đã gửi giám sát (yêu cầu can-nguoi qua tin) và lên thẻ thành Hỏi |
