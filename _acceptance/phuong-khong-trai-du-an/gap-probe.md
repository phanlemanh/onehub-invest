---
slug: phuong-khong-trai-du-an
at: 2026-11-29T23:15:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ d-20261129T222223Z-4 (20 tin trái tỉnh lấy phường kế thừa) ghi nguồn muc-tieu; câu Q9 không quyết việc phường kế thừa đè phường chữ bài mâu thuẫn — cùng câu «ghi gì thay» như Hỏi-1 cũ mà máy tự quyết | Mạnh ký Cổng Phạm vi tưởng Q9 đã quyết 20 tin; 20 tin đổi phường theo danh bạ mà người có quyền không chọn | Dòng sổ mới supersedes d-4 với nguon chi-nguoi; thẻ có câu hỏi riêng | fixed: dòng d-20261129T222503Z-10 (Hỏi-1, chi-nguoi, supersedes d-4); Hỏi đánh số lại 1–3 ở design, contract, bảng phủ ca, sổ (d-11, d-12 supersedes d-5, d-6) |
| P1 | contract | Contract không có mục Câu hỏi và không nói lối khác đổi AC nào | Ký contract là ký luôn lời khuyên; chọn lối khác thì AC-2, E2, da_xu, AC-8 sai mà không có đường sửa | Mục Câu hỏi liệt Hỏi-1…3 kèm AC, eval đổi theo | fixed: thêm mục «Câu hỏi (chỉ người có — Cổng Phạm vi)» trong contract |
| P1 | evals | E2, E3 thiếu ô G trống và ô trái tỉnh có hai phường kế thừa | Hàm coi G NULL là trái tỉnh → 3 tin G trống bị gán tỉnh, mọi eval vẫn xanh | Thêm ba ca G trống vào E3 với ghim riêng; ca trái tỉnh + hai kế thừa vào E2 | fixed: E3 thêm G trống × {0, 1, 2 kế thừa} (11 tin) ghim «PKT-AC-3 tin G trống bị coi là trái tỉnh»; E2 thêm ca hai kế thừa ghim «PKT-AC-2 trái tỉnh hai kế thừa không về tỉnh»; AC-2, AC-3 nêu rõ; design ghi «G trống không bao giờ là trái tỉnh» |
| P1 | evals | E4 không có ca nhãn v rỗng (tin để trống) qua lượt hai và gỡ dự án | So NULL = NULL làm mất G; gỡ dự án không trả cột về G; da_xu.de_trong tụt về 0 | E4 thêm tin C dự án hai tỉnh để trống; đột biến «=» thay IS NOT DISTINCT FROM đỏ | fixed: E4 thêm tin C và chiều đỏ ghim «PKT-AC-4 tin để trống mất giá trị gốc»; AC-4 nêu tin đã để trống |
| P2 | contract | AC-8 đòi có số thời gian phân xử nhưng không ngưỡng | Hàm chậm gấp nhiều lần mà hồ sơ vẫn đạt | Ngưỡng sau ≤ trước + 25% | fixed: AC-8 và câu hỏi E8 thêm ngưỡng 25% |
