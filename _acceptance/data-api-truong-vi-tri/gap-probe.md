---
slug: data-api-truong-vi-tri
at: 2026-12-01T13:28:53Z
verdict: findings
p0: 1
p1: 2
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals | AC-6 so API với SQL dùng lại điều kiện lọc của route; dòng sổ một-lối lý do chưa đủ | Route làm rơi tin có street_raw mà API vẫn bằng SQL, E6 xanh | Đo theo câu P0/P2 của audit, độc lập route; in hiệu số so cloud | fixed: AC-6, E6, probe so-that viết lại theo câu P0 + P2-kiểu của audit, thêm kiểm tin VISIBLE rơi; dòng sổ mới supersedes dòng cũ với lý do lối khác chết |
| P1 | contract | AC-4 không gọi chế độ căn giá tốt và theo dự án trên lược đồ vai cloud | Câu căn giá tốt còn đọc o.latitude, 500 trên cloud mà E4 xanh | Bốn đường × 8 khoá trên lược đồ vai cloud | fixed: AC-4, E4 bốn đường, 32 ô assert |
| P1 | evals | Ma trận ddField viết tay, không đọc mappings.yaml | Design ghi sai tên DD, code chép theo, E1 xanh | Kỳ vọng đọc từ mappings.yaml | fixed: AC-1, E1 đọc mappings lúc chạy; dòng sổ fix |
| P2 | contract | Ba nhánh của design không đo: cột tuỳ chọn vắng, bảng hạng vắng, bộ đệm tập cột | Bộ đệm giữ tập cột cũ khi đổi lược đồ, 500 | Ba ô lược đồ có đối chứng | fixed: design bỏ bộ đệm (đọc mỗi lượt); AC-4 thêm ô thiếu offer_price_rank, bỏ block_raw, đổi lược đồ trong một tiến trình |
| P2 | contract | Vùng AC-8 thiếu app.ts, src/lib, src/db | Sửa app.ts cho openapi làm E8 đỏ giả | Vùng khớp paths của evals | fixed: AC-8, probe pham-vi thêm vùng và soát chéo paths của evals.yaml với danh sách chỉ-đọc |
