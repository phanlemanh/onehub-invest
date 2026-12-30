---
slug: quyen-dung-cua-nguon-mot-cho
at: 2026-12-25T03:10:23Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

Một lượt, tác tử context sạch, chỉ đọc thiết kế, hợp đồng, phép đo và sổ quyết định bản nháp đầu; không đọc mã nguồn. Máy soạn kiểm lại từng điểm
trên mã rồi mới sửa. Các sửa sau lượt này chưa được soát lại.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design §2; contract AC-1; evals E1 | Ba ô mở công khai mà căn cứ trong bảng không nói tới điều đó: thông tin dự án S03, S06 và tin S01 ở API | Người duyệt tưởng mọi ô không có lời đều đã được hỏi; quyền máy tự suy thành lời của Mạnh | Mỗi ô công khai có lời đúng nguồn, đúng loại, đúng mặt | fixed: thêm bảng căn cứ từng ô, dẫn hồ sơ đã ký; tách giá chủ đầu tư thành loại thứ năm; E1 kiểm căn cứ có thật |
| P0 | contract AC-9; design §5; evals E10 | Danh sách ô chưa lọc chỉ có sáu, thiếu S04, S07, S11 | Tắt S04 trong sổ, bộ kiểm xanh, Ops ghi chỉ nội bộ, cổng vẫn trả dữ liệu | Suy danh sách từ sổ; mỗi ô công khai thuộc đúng một nhóm | fixed: 33 cặp chia ba nhóm 9, 20 và 4; E10 tắt lần lượt cả 33; thiếu nhóm thì đỏ |
| P1 | contract AC-9; design §4; evals E10 | View hồ sơ dự án là danh sách cấm nên không có tập để so; chưa nói so theo mặt nào | Phép đo đỏ sai hoặc xanh rỗng; tên toà S16 ra cổng mà Hỏi-1 không nói | Tách theo view và theo mặt, đếm nguồn thật | fixed: Q9 tách ba dòng; E6 đếm nguồn thật trên bản chép; Hỏi-1 nói rõ tên toà S16 đang ở cổng |
| P1 | contract AC-3, AC-9; evals E3, E10 | Tắt tin S01 vừa phải chạy được vừa phải đỏ | Bộ sinh từ chối thì ca S01 của AC-3 không chạy được | Nói rõ đỏ ở bộ sinh hay ở bộ kiểm | fixed: sổ sai khuôn thì bộ sinh từ chối; tắt ô chưa lọc thì chỉ bộ kiểm ở CI đỏ; ca S01 chỉ bỏ API |
| P1 | contract Coverage; evals | Trang Thu thập và lệnh đếm dải diện tích đổi mã mà không ai đo hành vi | Đảo nhầm điều kiện thì số S02 hiện ra, mọi phép đo vẫn xanh | So trước và sau, S02 không có số | fixed: AC-6 phủ hai chỗ ấy; thêm E13, thêm một ảnh chụp ở E8 và hai số ở E6 |
