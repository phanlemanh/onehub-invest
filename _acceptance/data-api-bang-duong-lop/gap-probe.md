---
slug: data-api-bang-duong-lop
at: 2026-11-29T05:40:00Z
verdict: findings
p0: 0
p1: 1
p2: 4
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | AC chỉ đo app mặc định, không đo app mà lối vào server dùng hay taoApp của PB10 | PB10 gộp trước, taoApp quên gắn middleware lớp; test trên app mặc định xanh, bản chạy thật mở đường mới | AC-2 chạy trên app lối vào dùng và taoApp khi có; ô AC-4 bỏ gắn | fixed: AC-2 soát hai lệnh nhập của src/index.ts và api/[...route].ts, chạy thêm trên taoApp(SOURCE_HIDDEN) khi có; AC-4 thêm ô bo-gan |
| P2 | contract | Thứ tự auth → routeLayer không có phép đo | routeLayer gắn trước auth: khoá sai gọi đường chưa khai ra 503 thay vì 401, mọi test xanh | Ca khoá sai trên đường cấy ra 401; ô AC-4 đảo thứ tự | fixed: AC-2 thêm ca 401 UNAUTHORIZED, AC-4 thêm ô dao-thu-tu với thông điệp ghim |
| P2 | evals | Phép so giá trị lớp với bảng Hỏi-1 chưa có ô đột biến | Test bỏ qua so giá trị, listings ghi nhầm L0 vẫn xanh | Ô AC-4 đổi listings sang L0, AC-1 và AC-3 đỏ | fixed: AC-4 thêm ô doi-lop, thông điệp «PB12 lớp sai: GET /v1/listings L0 ≠ L2» và «PB12 openapi lớp sai: /v1/listings» |
| P2 | design | Hỏi-1 thiếu phạm vi lối khác và lối cho đường căn | Mạnh chọn markets L1, không rõ đường con theo lớp nào; danh bạ căn vào L0 được duyệt ngầm | Bảng lối khác nêu đủ đường đổi và số đếm | fixed: design §2 có bảng lối A, B, C kèm đường đổi, số đếm, giá; sổ ghi dòng Hỏi-1 mới thay dòng cũ |
| P2 | contract | Ranh giới AC-6 thiếu docs/ROADMAP.md trong khi AGENTS.md đòi cập nhật | Cập nhật ROADMAP thì E6 đỏ, không cập nhật thì phạm luật | Ghi rõ ai cập nhật | fixed: Out of scope ghi ROADMAP §2, §4 do GS cập nhật ở lượt gộp (luật M5 — tệp ngoài vùng chỉ khi lời giao khai) |
