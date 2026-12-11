---
slug: dead-man-ngoai-may
at: 2026-12-05T11:50:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | Nhánh dm-s03 chưa thử trên log heartbeat thật; E2 dùng log viết tay, E4 chỉ đo âm tính 0 dm-s03 | Log thật ghi giờ khác khuôn viết tay → downSince luôn null; E2, E4 vẫn xanh; dm-s03 không bao giờ mở ở production | Đếm độc lập chuỗi DOWN ≥ 61′ trên log thật (> 0), phát lại facts ép tươi → số dm-s03 bằng số ấy, downSince lệch ≤ 1′ | fixed: AC-3, AC-7, E2, E4 thêm đối chứng dương trên log thật (đo 05/12: 6 chuỗi, giờ UTC có Z); khuôn dòng viết tay chép từ log thật |
| P1 | contract | Chuỗi ops-flow → ingest → ops_heartbeat → route → script chưa nối thật; AC-2, AC-3 thiếu tag cross-layer | Route đọc nhầm đường khoá; fixture E1 cấy theo đường nhầm, E3 route giả viết tay → mọi eval xanh mà down_since null mãi | Ca chuỗi trọn trong E1 dùng writer thật + ingest thật; thân route giả E3 lấy từ đầu ra ca ấy | fixed: AC-2, AC-3 gắn (cross-layer); E1 thêm ca chuỗi trọn ghi scripts/fixtures/dead-man-than.json; E3 dùng tệp ấy |
| P1 | contract | Chọn 90′ phá vế SỐNG ≤ 90′ của ô cơ hội mà sổ không nói; lời bác 60′ đo trên tuần khác với AC-7 | Mạnh ký 90′ tưởng vế SỐNG giữ nguyên, Cổng Đáng xếp CHẾT; hoặc tuần AC-7 không có khoảng > 60′ mà 60′ bị bác bằng số tuần khác | Số khoảng > 60′, > 90′ trên đúng cửa sổ AC-7; câu Hỏi-1 nói rõ là sửa vế SỐNG | fixed: đo lại theo mốc đẩy thật, tuần AC-7 có 1 khoảng 65′, 0 khoảng > 90′; Hỏi-1 viết lại bằng dòng sổ supersedes; Đường đo nêu sửa ô cơ hội sau ký |
| P2 | evals | Số đo dùng giờ bắt đầu lượt thay giờ đẩy thật | Lượt chậm làm khoảng đẩy thật > 90′ trong khi đo theo mốc bắt đầu thấy 76′ | Mốc đẩy = bắt đầu + tổng giây các bước tới push-ops-facts; bảng so hai cách | fixed: design và E4 dùng mốc đẩy (max tuần gần nhất 78,7′, vẫn < 90′); E4 in bảng so |
| P2 | evals | E5 chỉ dò hai tên secret | Bước gỡ lỗi echo toJSON(secrets) lọt, log kho công khai chở token | Mọi biểu thức secrets chỉ trong env của bước chạy script; hai đột biến toJSON(secrets), secrets.OTHER | fixed: AC-8 và E5 mở rộng |
