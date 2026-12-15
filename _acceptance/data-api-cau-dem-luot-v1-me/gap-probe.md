---
slug: data-api-cau-dem-luot-v1-me
at: 2026-12-12T23:20:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ d-2 chọn giữ hành vi đếm, căn cứ chỉ là tên test PB15-N3, không phải lời người chọn giữa giữ đếm và thôi đếm; d-3 trích lời khuyên sửa ở PB30 trong khi chọn sửa ở openapi.ts và README | Cổng Phạm vi duyệt như thể chính sách đếm 404, 410 đã chốt, câu công khai khoá chính sách chưa ai chọn | Trích nguyên văn lời người đã ký, hoặc đưa thành câu hỏi | fixed: d-20261212T231522Z-8 thay d-20261212T231146Z-2, trích căn cứ của dòng người ký PB28 d-20261212T225224Z-31 «Hành vi đếm đúng như PB15 đã ký, chỉ chữ mô tả nói thiếu ca 404 và 410»; d-20261212T231522Z-9 thay d-20261212T231146Z-3 bằng căn cứ một-lối (PB30 không chạm hai tệp mang câu sai) |
| P1 | evals | E1, E2 chỉ đo cụm có mặt, không ghim từng vế của câu | Câu đảo nghĩa hay rơi một vế «không đếm» vẫn xanh | So nguyên câu chuẩn, chiều đỏ cho câu đảo và vế rơi | fixed: test so nguyên câu chuẩn CAU_CALLS_OPENAPI, CAU_CALLS_README; chiều đỏ câu cũ, câu rơi vế «this endpoint», câu đảo «except» |
| P1 | evals | Ma trận E3 viết tay, không nối với ROUTE_LAYERS | Đường gỡ mới lớp none không được đo | Assert ma trận bằng tập đường /v1 lớp none trừ /v1/me | fixed: soMaTranVoiBang so với ROUTE_LAYERS, chiều đỏ bảng thêm đường none mới |
| P1 | evals | E6 đếm cứng 1/1 dòng và so với origin/main khi PB28 chưa gộp | Đỏ oan khi xuống dòng hoặc chạy trước khi PB28 gộp | Kiểm dòng đổi nằm trong mô tả calls; điều kiện trước gốc chứa PB28 | fixed: bỏ đếm cứng, mọi dòng đổi phải mang «calls: {» và «Requests counted today»; gốc chưa có data-api/src/routes/me.ts thì dừng mã 2 có thông điệp |
| P2 | evals | Chiều đỏ README chỉ đo tay | Hàm soát README hỏng mà vẫn xanh | Chiều đỏ máy trên bản sao README | fixed: kiemReadmeCalls có hai chiều đỏ máy trong ca AC-7 |
