---
slug: phan-khu-thay-cum
at: 2026-12-23T09:42:21Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

# Phản biện ngữ cảnh sạch — phan-khu-thay-cum

Một tác tử tươi chỉ đọc design doc, contract, evals, sổ quyết định và tệp bài học (claim-scan, 12 dòng).

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Máy tự quyết giữ cả hai tên gần giống trong khi không chung toà chưa chứng minh là hai phân khu; cặp Ktown và The K-town không được hỏi | Người duyệt ký Ocean Park 2 còn 12 tên mà không biết 12 gồm cả hai tên ấy; trang in hai tên cho một nơi | Dòng sổ chỉ-người, hai lối kèm số | human-gate1: thành Hỏi-4 cho cả hai cặp, thay dòng máy quyết; Hỏi-3 chỉ còn 7 LO CN |
| P1 | evals | E5 đo cột của sổ, không gọi đường API; câu cột cũ không ai đọc chưa có phép đo | Đường API đọc nhầm cột hồ sơ, sổ đã 13 mà Inventory vẫn nhận 25 | Gọi đường thật với sổ 13, hồ sơ 25; soát mọi chỗ đọc cột cũ | fixed: E5 thêm hai vế ấy kèm chiều đỏ; đọc mã 23/12: đường API đọc số từ sổ, chỉ bước làm tươi sổ đọc cột cũ, Hỏi-1 ghi lại cho đúng |
| P1 | evals | E7 chỉ quét tin gắn mức phân khu; AC-6 không nói dòng Phân khu của tin gắn toà | Tin gắn toà dưới cụm in tên cụm mà phép đo không quét tới | Quét mọi mức gắn, đòi số tin gắn cụm và gắn toà dưới cụm lớn hơn 0 | fixed: AC-6 ghi rõ 629 tin gắn toà giữ chữ theo tin đăng (view 148 chỉ cấp phân khu cho tin gắn mức vùng); E7 quét mọi mức |
| P1 | contract | Danh sách kỳ vọng lấy từ đầu ra của chính luật; hợp đồng chỉ in số đếm | Luật bỏ nhầm một tên thì kỳ vọng sai theo, phép đo vẫn xanh | In đủ tên vào hợp đồng, ghim tệp riêng | fixed: bảng «Tên trả ra» trong hợp đồng, ghim ở rang/ten-da-duyet.json; E2, E4 so với tệp ấy |
| P2 | evals | 82 nút ở E2, 85 nút ở design và Coverage | Hai bên xử nút building khác nhau mà phép so báo khớp | Thống nhất 82 cộng 3; E2 chạy đủ 85 | fixed: E2 chạy 85 nút, kỳ vọng ba nút building viết trước cho từng bên |
