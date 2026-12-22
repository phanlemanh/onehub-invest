---
slug: s05-tam-dung-cong-tac
at: 2026-12-22T01:31:21Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions, contract AC-1 | Câu trích của dòng sổ thứ ba không quyết được việc bỏ nạp hộ S03; lối «thử khoá, trống thì nạp hộ» không được nêu [cloud-sync-hong-phai-bao#F2] | Người duyệt tưởng việc bỏ nạp hộ là điều đã chốt, trong khi máy tự chọn một đánh đổi | Dòng sổ mới nêu lối ấy và lý do bỏ bằng căn cứ thật | fixed: dòng sổ mới thay dòng cũ; đo trên bản cũ ở E1 rằng nạp hộ không làm tin S03 lên sớm hơn |
| P1 | contract Context, Coverage | 228 và 85 lượt không khớp lịch Thứ Ba, Thứ Sáu đã khai | Người duyệt ký trên con số không đúng nghĩa và một câu sai về lịch | Tách lượt theo ngày, đối chiếu lịch | fixed: lịch đang cài trên máy thu là bốn lượt mỗi ngày, khác tệp lịch trong kho; 228 lượt khớp 25/10–22/12; sửa Context, Out of scope, Notes |
| P1 | evals E5, E7 | «0 lời gọi» không có đối chứng dương | Nhà cung cấp giả nối sai thì bộ đếm luôn bằng 0, AC-4 xanh giả | Ca nguồn mở trên cùng nhà cung cấp giả phải đếm từ 1 | fixed: E11 ca hai (đối chứng dương) và ca ba (bản phá bỏ bước xét tạm dừng) |
| P1 | contract Coverage, Notes | Việc lượt nạp S03 lấy bản chờ chỉ là lời khẳng định | Bản S03 nằm chờ mà mọi phép đo vẫn xanh | Chạy script nạp S03 thật trên cùng cây giả | fixed: E1 thêm bước ấy; Notes thêm dòng kiểm sau khi gộp; bỏ câu «muộn một giờ» vì sai |
| P2 | evals E1, E5 | Không phép đo nào chạy script lịch thật với bộ thu thật | Hai tệp lệch tên biến mà phép đo vẫn xanh | Một lượt nối hai tệp thật | fixed: E11 |
