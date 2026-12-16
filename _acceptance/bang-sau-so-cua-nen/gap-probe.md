---
slug: bang-sau-so-cua-nen
at: 2026-12-16T00:57:40Z
verdict: findings
p0: 1
p1: 4
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals | Mốc nền chỉ so với chính nó; fixture lịch chạy viết tay theo khuôn bộ đọc | Bộ đọc không hiểu dạng đường tuyệt đối của lịch thật, số 6 trên cây thật ra 0, mốc ghi 0 mà E2 vẫn đạt | Đối chiếu mốc với danh sách đo trước; fixture lịch chép từ tệp thật | fixed: AC-2 thêm vế đối chiếu với probes/moc-du-kien.json (viết ở S1, đo bằng bản nháp độc lập), mục lệch phải có dòng sổ moc-lech; E2 thêm moc-doi-chieu.mjs có đối chứng đỏ; AC-6 và E7 chép khuôn từ hai tệp lịch thật (dạng __ROOT__ và dạng đường tuyệt đối) |
| P1 | design | Chưa định nghĩa tệp test | Mẫu hẹp thì helper test bị tính chạy thật, mẫu rộng nuốt vi phạm thật | Khai mẫu trong luat.json, ca kiểm từng mẫu | fixed: mẫu khai ở design và AC-3 (thư mục test, tests, __tests__, __mocks__, fixtures, e2e; đuôi .test., .spec., .itest.); E3 mỗi mẫu một ca, thêm ca tên chứa «test» mà không khớp mẫu; --chi-tiet test in tệp xếp vào test nhờ mẫu thư mục |
| P1 | contract | AC-4 nói bốn dòng cấm mà chỉ kể ba cạnh | Dòng cấm còn lại lọt vào bảng cho phép mà ca vẫn xanh | Ghim đủ cặp khối, cấy từng cặp thì đỏ | fixed: AC-4 chép ba dòng ADR có nói tới nhập mã ra đúng năm cặp, ghi rõ dòng Agent không nói tới nhập mã và được đo ở số 2; E5 ghim năm cặp viết trong test, mỗi cặp cấy thì đỏ gọi tên cặp |
| P1 | design | ts.preProcessFile không tách được nhập chỉ kiểu; require qua createRequire không nhất quán | import type bị đếm vào số 4, ca chỉ kiểu đỏ, phải vá bằng regex | Dùng cây cú pháp đầy đủ; thêm ca export type và require do createRequire tạo | fixed: design đổi sang ts.createSourceFile; dòng sổ mới thay d-20261216T005352Z-4; AC-3 và E3 thêm ca export type … from và biến require do createRequire tạo |
| P1 | evals | E9 chỉ giả lập CI trên máy có app/node_modules | Máy CI không có app/node_modules, thước không nạp TypeScript, mọi PR đỏ | Kiểm job scripts có bước cài app trước bước sáu số; mã lượt CI thật | fixed: AC-8 và E9 đòi bước cài phụ thuộc có «cd app && npm ci» đứng trước bước sáu số (job scripts trên main đã có bước ấy); deferred: mã lượt CI thật của PR ghi ở gói Cổng Bằng chứng (Notes của hợp đồng) |
