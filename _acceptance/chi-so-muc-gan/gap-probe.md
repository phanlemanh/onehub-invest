---
slug: chi-so-muc-gan
at: 2026-12-01T08:40:00Z
verdict: findings
p0: 0
p1: 2
p2: 2
---
## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | Thước «cấy một đêm giảm 6 điểm thì có cảnh báo» chỉ đo bằng hàm thuần; đường thật đọc lịch sử D−7…D−1 theo detail.ngay, khớp khoá ô, ngày VN chưa eval nào chạm; mục Đường đo lệch eval | Câu đọc lịch sử sai kiểu hay lấy ngày UTC thì mọi ô mãi chua-du-ngay, cảnh báo không bao giờ bật trên máy thu mà hồ sơ vẫn xanh | ca itest qua do-hang-ngay --write với bảy dòng lịch sử cấy + dòng D−8, đồng hồ 17:30Z | fixed: thêm E13 (AC-2 đường thật, ngày VN, D−8, đột biến đọc theo checked_at), sửa lời AC-2 và mục Đường đo |
| P1 | design | Khẳng định dòng do1-muc-gan lên cloud qua FILL chưa có AC hay eval | FILL lọc hay cắt detail thì /ops/quality trên cloud mãi trống trong khi mọi eval xanh | eval chạy câu đọc thật của sync-cloud trên DB có dòng cấy, băm detail, đối chứng s03-moc-ngay bị loại | fixed: thêm vế vào AC-5 và eval E14 |
| P2 | evals | E10, E11 chỉ so tổng theo nguồn; ô nhỏ nhất và phép quy vùng chưa so trên dữ liệu thật | cha của khu không phải thị trường làm ô vụn, cảnh báo câm mà tổng vẫn khớp | so từng ô nhỏ nhất, assert vùng là market, in số ô từ 30 tin | fixed: AC-8 và E10 so mọi ô nhỏ nhất, assert region_type market, in số ô |
| P2 | evals | E7 dựng khung trên detail viết tay; trạng thái cảnh báo, Badge, Tabs sau tải lại không có bước ui-check | bên ghi đổi khoá thì Alert trên màn thật lệch mà E7, E11 vẫn xanh | fixture E7 sinh từ mucGan thật; thêm bước E11 trên DB có lịch sử cấy | fixed: AC-6, E7 dùng fixture round-trip từ mucGan; E11 thêm bước 5 có cảnh báo và tải lại |
