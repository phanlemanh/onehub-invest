---
slug: data-api-lien-he-nguoi-ban-trong-tin
at: 2026-12-02T04:31:14Z
verdict: findings
p0: 3
p1: 2
p2: 0
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | decisions, design §2.3, AC-3 | Đếm hạn mức liên hệ theo khách trích câu 8 không quyết đơn vị đếm; AGENTS.md luật 6 ghi «theo khoá» [data-api-han-muc-ngay#F1] | Mạnh ký vì tưởng mục 65 đã chốt; đối tác hai khoá nhận nửa số tin, hay xin thêm khoá để nhân trần | Dòng sổ mới supersedes hoặc Hỏi ở thẻ; viết lại ca hai khoá theo lời chốt | human-gate1: thành Hỏi-1 (khuyến nghị theo khách, lối khác theo khoá, kho_dao true); AC-3 đo ca hai khoá theo lời chốt |
| P0 | decisions d-2, design §3, AC-3 | Chiều hạn mức thiếu trần rỗng, 0, hạ giữa ngày [data-api-han-muc-ngay#F3] | Hạ trần 2000 → 500 khi đã dùng 800 cho n âm, trừ ngược bộ đếm; trần NULL trả khối không giới hạn | Thêm chiều trạng thái trần và ca vào AC-3 | fixed: §3 thêm chiều trạng thái trần; AC-3 thêm trần 0 và hạ trần 5 → 2 khi đã dùng 3 (0 khối, contact_listings không đổi, Remaining 0); mã giành kẹp n ≥ 0 (greatest 0), trần rỗng không gắn khối; dòng sổ descope mới supersedes |
| P0 | decisions d-6, AC-6 | Đếm lỗi thì 200 không khối dựa câu trích về vượt hạn mức [data-api-han-muc-ngay#F4] | Cổng duyệt dựa căn cứ sai | Đổi căn cứ một-lối nêu lối chết; ghim header khi lỗi | fixed: dòng sổ mới supersedes với căn cứ một-lối (mở trái rào mục 65, 503 chặn L2 vì lỗi L3); AC-6 thêm «không header X-Contact-Remaining» |
| P1 | contract AC-3, E3 | Đường chi tiết không có ca vượt trần | Quét từng listingKey lấy số vượt 2000 mà mọi ca xanh | Ca chi tiết trần 2 ba tin; ô phá bo-tran-chi-tiet | fixed: AC-3 thêm ca chi tiết trần 2 (lần 3 không khối, contact_listings 2, Remaining 0); AC-9 thêm ô bo-tran-chi-tiet |
| P1 | contract AC-9, E9 | s02-lot là đột biến tương đương; khong-khoa-khach phụ thuộc may rủi lịch chạy | E9 đỏ dù mã đúng, hay ô phá lúc xanh lúc đỏ | Ô phá ở chỗ quan sát được; pg_sleep/rào để giao dịch chồng nhau | fixed: s02-lot đổi thành điều kiện nguồn hiển thị của route và câu liên hệ luôn đúng (tin S02/S08 lộ ra là quan sát được); ca đồng thời có pg_sleep trong vùng giành của bản thử, ô khong-khoa-khach cấy kèm pg_sleep như PB15 |
