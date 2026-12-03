---
slug: canh-bao-day-toi-nguoi
at: 2026-11-30T10:12:42Z
verdict: findings
p0: 1
p1: 4
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ hoãn workflow ở kho riêng tư bằng câu trích chỉ nói về plist; các AC viết theo «lời gọi mở issue» bằng gh thẳng trong khi Hỏi-1 khuyên dispatch | Mạnh chọn dispatch, mười eval vẫn đo gh thẳng, xanh, ký; workflow không hàng không AC → không ai được báo | Tách dòng sổ; Notes bảng Hỏi-1 → AC đổi; khuôn gói tin dispatch có round-trip | fixed: dòng sổ mới supersedes dòng hoãn cũ (workflow theo Hỏi-1, hàng VH1b); Notes thêm bảng ba lối; mọi AC đo sổ việc của bộ gửi giả; AC-9 + E9 thêm khuôn gói tin dispatch và bộ đọc mẫu round-trip trên gói tin thật |
| P1 | evals | E4 âm tính «chuỗi con ≥ 8 ký tự» va giờ UTC hợp lệ | E4 đỏ trên code đúng, người viết test cắt giờ khỏi fixture | regex khuôn đóng neo ^…$; âm tính chỉ token nhạy; đối chứng dương giờ trùng | fixed: E4 viết lại theo đề xuất |
| P1 | contract | AC-7 «đóng ở lượt đầu sau dòng up đầu» lệch luật hồi; không luật trễ cho up lẻ | E7 đỏ oan, hoặc up lẻ đóng rồi mở issue thứ hai | giờ đóng = lượt đầu luật hồi thoả; in danh sách dòng up; luật trễ + ô biên | fixed: AC-1 thêm luật hồi hai lượt liền (10′) + ô biên ở E1; AC-7 đổi giờ đóng chờ đợi, harness in dòng log khiến luật thoả và mọi dòng up |
| P1 | evals | E10 không thử ca ai_calls không đọc được (DB chết) | lỗi truy vấn nuốt cả lượt, l5b-db không mở | ca DATABASE_URL trỏ cổng chết + dòng L5b | fixed: AC-10 + E10 thêm ca DB chết, chiều đỏ bỏ try/catch |
| P1 | design | Không ghi tệp log nào được quét cho AUTH FAIL; E6 dòng viết tay | S02 hỏng thật mà không issue | ghi đường tệp; ca từ dòng thật; AC-8 đòi auth-fail-S02 | fixed: design ghi danh sách tệp quét ở một chỗ (đọc từ plist); E6 dùng hình dạng dòng S02 thật; AC-8 + E8 đòi issue auth-fail-S02 trong 10′ sau dòng đầu của khoảng |
