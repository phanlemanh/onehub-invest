---
slug: data-api-v1-me
at: 2026-12-12T06:57:29Z
verdict: findings
p0: 2
p1: 2
p2: 1
---

# Phản biện context sạch — data-api-v1-me

Một tác tử đọc tươi chỉ đọc design doc, contract, evals, sổ quyết định và tệp bài học xuyên hồ sơ; không đọc mã.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Căn cứ dòng sổ «mở không ô cơ hội» ghi muc-tieu nhưng câu trích ROADMAP chỉ tả tính năng; việc bỏ ô cơ hội dựa lời Cổng Đáng do GS chuyển — lựa chọn chỉ người có | Cổng Phạm vi duyệt như việc đã chốt sẵn, không ai soát lời Cổng Đáng có phủ PB28 không | Câu trích phải chứa vế quyết; không thì thành câu hỏi | human-gate1: dòng mới thay d-20261212T065344Z-2, thành Hỏi-3 |
| P0 | design | Danh sách «không bao giờ trả» rộng hơn câu trích lộ trình: tiền tố khoá, tên tổ chức của chính khách không do câu trích quyết | Mạnh duyệt vì tin cả danh sách đến từ lộ trình; lập trình viên nhiều khoá không biết đang cầm khoá nào | Tách vế lộ trình và vế chọn sản phẩm | human-gate1: dòng muc-tieu hẹp thay d-20261212T065418Z-4, thêm Hỏi-4; AC-5 ghi vế nào thuộc Hỏi-4 |
| P1 | contract | Danh sách «12 đường» của AC-5, E5, E7 không khớp cách đếm nào | E5 đỏ trên bản cài đúng, sửa eval sau ký cần Mạnh duyệt | Danh sách tường minh + quy tắc đếm + assert số phần tử | fixed: AC-5 liệt đúng 11 đường lá, quy tắc «mảng là một lá»; E5, E7 assert = 11, thêm chiều đỏ thiếu data.key.expiresAt |
| P1 | evals | contactListingsRemaining chưa đo với trần liên hệ khác 0; ca vượt trần (trần bị hạ) chưa định nghĩa | Handler viết cứng 0 hay trả số âm vẫn xanh | Ô L0–L3 trần liên hệ 10 dùng 3 → 7; ô vượt trần → 0 | fixed: AC-2 thêm thoả thuận L3 trần 10 (còn 7, 7); AC-3 thêm ô vượt trần kẹp 0; E2, E3 thêm chiều đỏ; bảng phủ sửa khớp |
| P2 | evals | E4 khẳng định 0 câu đọc qua pool bọc mà thiếu đối chứng dương | Pool bọc không phải pool route dùng thì vế «không chạm câu đọc» xanh rỗng | Ô dương: khoá còn dùng → ≥ 1 câu đọc | fixed: E4 thêm đối chứng dương với thông điệp ghim «PB28 pool bọc không đếm được lời đọc» |
