---
slug: bam-tung-dong-bang-lon
at: 2026-12-22T14:02:12Z
verdict: findings
p0: 0
p1: 3
p2: 4
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | bảng cỡ | Sót bốn script dấu vân tay băm trọn field_assertions, nuốt lỗi truy vấn | Đường lùi hỏng mà vẫn báo trùng | đọc hồ sơ | accepted: ngoài phạm vi vì nằm trong hồ sơ đã ký; ghi ở Out of scope, báo GS mở hàng riêng |
| P1 | evals | E4 dựa vào danh sách tự khai | Test mới băm trọn bảng lớn mà E4 vẫn xanh | E4 | fixed: E4 tự quét mã, tệp chưa xét thì đỏ; đo cả dạng to_jsonb |
| P1 | evals | E3 không xét tệp cấu hình và tệp chưa theo dõi | Đổi ngưỡng trong cấu hình mà E3 vẫn xanh | E3 | fixed: E3 xét cả kho, kể cả tệp chưa theo dõi |
| P2 | evals | E1 xanh trên bản chép cũ còn dưới trần | Không chứng minh gì | E1 | fixed: dưới trần thì đỏ |
| P2 | bảng cỡ | Sai nơi chạy của nhan-bac-s03-db | Người đọc tưởng chạy trên bản chép | đọc hồ sơ | fixed |
| P2 | bảng cỡ | Xếp nhầm ba tệp có lược đồ riêng vào nhóm phải đo | Dòng ok không nói gì về test | E4 | fixed: chuyển sang nhóm không đo kèm lý do |
| P2 | contract | Coverage nói phủ mọi câu nhưng còn thiếu | Người ký tin nhầm độ phủ | E4 | fixed: câu Coverage theo đúng phép quét |
