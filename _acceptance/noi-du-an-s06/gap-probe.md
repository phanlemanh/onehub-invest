---
slug: noi-du-an-s06
at: 2026-12-17T22:35:43Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Phạm vi đổi từ 282 mã (ô cơ hội 08/11) sang 501 mã hôm nay mà máy tự quyết, câu trích căn cứ bị cắt cụt; việc áp đúc 136 nút mới lên cloud và cổng Invest là khó đảo | Người ký Cổng Phạm vi tưởng ngưỡng 282/282 còn nguyên; nút mới ra cổng mà không ai hỏi | Câu hỏi chỉ-người với kho_dao; ngưỡng đọc N/N | fixed: dòng sổ Hỏi-3 (chi-nguoi, kho_dao true, thay dòng phạm vi cũ); dòng thẻ luật lượt hai trích nguyên văn kế hoạch danh bạ 08/11 thay dòng trích cụt |
| P0 | contract | Hai mã (527 tin) đang nối vào nút xác minh mà xã đầu là cấp tỉnh — trái ngưỡng «mỗi dự án nối vào một nút có xã/phường» nhưng không có dòng sổ | Lệnh soát xanh trong khi ngưỡng ô cơ hội không đạt cho 2 mã | Ghi giới hạn có tên hoặc câu hỏi | fixed: dòng sổ Hỏi-4 (giữ ngoại lệ, chỉ cảnh báo kèm số mã); AC-6 in cảnh báo; Notes khai Known limits dự kiến |
| P1 | contract | Rào lệch tỉnh trống với mã không biết tỉnh (không có xã) — `noi:<id>` nối bất kỳ tỉnh nào | Người điền nhầm nút tỉnh khác cho mã không xã, rào không bắt | Bắt buộc ghi xã cho mã không tỉnh; ca cấy | fixed: dòng sổ «mã không biết tỉnh chỉ nối khi ghi xã»; AC-4 thêm ca ma-khong-tinh và đối chứng `noi:<id>@<id xã>`; E4 cập nhật |
| P1 | contract | Nghĩa băm lẫn giữa tờ trống và tờ đã điền; tờ cũ áp sau khi DB đổi không bị chặn; áp lại không nói kết cục | Áp tờ dựng hôm trước làm đè mã thẻ luật vừa nối | Hai băm có tên, lệnh kiểm không ghi, rào tờ cũ, áp lại idempotent | fixed: AC-2 «băm tờ trống» và `--kiem-quyet` in «băm tờ đã điền»; AC-3 `--bam <băm tờ đã điền>`, áp lại thoát 0 «đã áp, không đổi»; AC-4 ca to-cu; E2–E4 cập nhật |
| P1 | evals | AC-7 không đo tờ quyết (tập mã, mã chưa người quyết); fixture viết tay INSERT vào project_links thay vì đi lệnh thật | Tờ thiếu mã mà E7 vẫn xanh; fixture lệch khuôn dòng lệnh thật ghi | Assert tập mã tờ = probe, 0 chưa người quyết, 0 không kiểm được tỉnh, 341 mã giữ nút; fixture sinh bằng --the/--ap/--ap-quyet | fixed: AC-7 và E7 thêm các assert đó; AC-2/E2 fixture bằng lệnh ghi thật; AC-6/E6 thêm ca (d) và cờ `--doi-nguoi-quyet` |

Lỗ nhỏ đã vá cùng lượt: AC-1/E1 thêm ca bí danh đúng 8 ký tự (giữ) và năm nút → đúng ba; E1 đếm đúng tám ca.
