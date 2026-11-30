---
slug: listings-kiem-tham-so-o-bien
at: 2026-11-29T13:45:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng giữ kẹp minBelowMedianPct 0–50 và limit 1–200 ghi một-lối, nhưng lối trả 400 cho giá trị ngoài khoảng chưa chết; chính hàng này đã đổi hành vi PB2 ở các giá trị sai khác | Cổng Phạm vi duyệt việc giữ kẹp như ràng buộc bắt buộc; khách gửi 60 hay limit=500 vẫn nhận tập của 50, 200 mà không ai chọn điều đó | Dòng S1 mới thay dòng cũ, nguồn chỉ-người, kèm khuyến nghị và giá từng lối | human-gate1: Hỏi-2 thay dòng giữ kẹp; design §2 nêu khuyến nghị và lối khác; contract Notes liệt AC đổi theo lối khác |
| P1 | contract | AC-3 và ô bo-trang viết như đã chốt, không nói phụ thuộc Hỏi-1 | Mạnh chọn chỉ hai tham số mà AC-3, E3, ô bo-trang vẫn trong bộ chấm | Notes ghi Hỏi-1 chờ người và bảng lối khác → AC đổi | fixed: contract Notes liệt Hỏi-1, Hỏi-2 và AC đổi theo từng lối khác |
| P1 | evals | Đối chứng dương chỉ có ở một ô dương; các ô 2, 0 giá tốt và tập so của AC-2 xanh khi tập rỗng | Bản sửa làm rơi bộ lọc hay làm đường giá tốt luôn rỗng, E1, E2 vẫn xanh | Ô dương ghim ≥ 1 phần tử; ô đột biến bỏ lọc | fixed: AC-1 ghim ≥ 1 phần tử ở 2 cả hai đường và 0 đường thường; AC-2 ghim ≥ 1 phần tử ở 10 và hai tập so; AC-4 thêm ô bo-loc-bed; đã đo DB thử đủ tin cho mọi ô ấy |
| P1 | contract | AC-2 không ghim tổ hợp tham số, thiếu trục ngữ cảnh | Bản sửa kiểm minBelowMedianPct chỉ khi có bedroomsTotal, nửa không đo vẫn lặng lẽ | AC-2 hai ngữ cảnh có và không bedroomsTotal | fixed: AC-2 thành 9 giá trị × 2 ngữ cảnh = 18 ô; ô min-cu đỏ ở cả hai ngữ cảnh |
| P2 | evals | AC-3 không ghim thân đầy đủ và thiếu limit=0, offset=0 | Bản sửa trả code khác hay đổi limit=0 thành 1 mà không ô nào đỏ | Ghim thân đầy đủ; thêm hai ô 0 | fixed: AC-3 ghim thân đầy đủ {code BAD_REQUEST, message}; thêm limit=0 → 50, offset=0 → 0 (14 ô) |
