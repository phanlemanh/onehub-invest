---
slug: tai-lieu-data-api-bon-trang-vao-viec
at: 2026-12-12T01:10:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Không AC nào hứa trang Tra cứu tắt nút thử gọi (PB34 ngoài phạm vi) | Scalar mặc định có nút gửi yêu cầu; quên tắt thì E3, E4, E12 vẫn xanh và khách gửi khoá thật từ trình duyệt | Cờ tắt thử gọi trong khối cấu hình (test, có chiều đỏ) + bước nhìn trên màn | fixed: AC-3 thêm vế tắt thử gọi; E3 đo cờ với chiều đỏ; E4 thêm bước xác nhận 0 nút |
| P1 | contract | Bắt đầu nhanh không có thước soát câu hứa; E12 thiếu API_VERSION và vế ngôn ngữ | Trang hứa sandbox chưa có hay in khoá mẫu không có trong thân thật mà E7, E12 vẫn xanh | Nới AC-10 phủ Bắt đầu nhanh; E7 so tập khoá kết quả mẫu với thân thật; E12 thêm app.ts và vế ngôn ngữ | fixed: AC-10, AC-6, E7, E12 sửa; nội dung ghim ở pages.ts (ba trang) và khung.ts (khung, Tra cứu) |
| P1 | evals | E9 neo ^ nên khoá giữa trang không trúng; thiếu chiều đỏ khuôn khoá; cấm «zalo» trơn đụng mô tả L3 | Khoá thật dán giữa lệnh curl lọt qua; hoặc Tổng quan đúng mà E9 đỏ vì mô tả L3 | Quét toàn văn cờ g, chiều đỏ khuôn khoá, danh sách theo đúng AC-8 với đối chứng mô tả L3 | fixed: E9 và AC-8 sửa đúng như thước đề xuất |
| P2 | evals | Không ghim lệnh nào là «bước gọi đầu tiên» | E6 đỏ trên trang đúng vì curl đầu là /health; E7 rút nhầm /health | Mốc data-step="first-call" trên lệnh GET /v1/markets | fixed: AC-5, AC-6, E6, E7 ghim mốc; E7 in đường đã rút |
| P2 | evals | E4 đếm mục thanh bên so với số khoá paths — khác đơn vị | Path nhiều method hay nhóm thu gọn làm M lệch N trên trang đúng | Đếm path khác nhau sau khi mở hết nhóm, ghi cả hai số | fixed: E4 ghim đơn vị đếm |
