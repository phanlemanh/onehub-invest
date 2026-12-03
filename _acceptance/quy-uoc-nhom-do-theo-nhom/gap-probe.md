---
slug: quy-uoc-nhom-do-theo-nhom
at: 2026-12-01T11:40:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Dòng sổ «chữ bài thắng quy ước» ghi căn cứ mục tiêu, trích ROADMAP §3 mục 51 — câu đó chỉ quyết cho dự án, không quyết cho toà, giá, tầng; lối «quy ước thắng khi bộ đọc đọc sai» vẫn sống | Người ký tưởng ROADMAP đã quyết; AC-3 khoá cứng giữ chữ bài, bài bộ đọc đọc nhầm toà không bao giờ được sửa, GCQ2 thừa hưởng lựa chọn không ai ký | Dòng sổ thay thế căn cứ chỉ-người, thành Hỏi trên thẻ, nêu AC đổi theo lối khác | human-gate1: thành Hỏi-3 (dòng sổ thay d-…-6), design D10, AC-3 ô 2 theo lối chốt ở cổng |
| P0 | design | Định nghĩa chữ nêu / chữ im ghi «một lối» nhưng còn lối sống: chữ nêu khi giá trị nhãn có trong chữ bài | Bài viết bí danh mà bộ đọc không hiểu bị tính chữ im; số báo một lớp khác điều người hỏi; ranh dịch khi PL18 đổi bộ đọc | Thay dòng sổ; đếm số bài mỗi lớp theo cả hai định nghĩa | fixed: báo ba lớp (chữ nêu · chữ viết riêng · chữ im) chứa cả hai cách hiểu; đếm trên 402 nhãn toà ở design §2 (76 bài chữ viết riêng); dòng sổ thay d-…-5 trích điều kiện xong |
| P1 | contract | AC-7 cho lát mẫu ghi eval_label_items trong khi AC-8 đỏ khi mã của vòng ghi eval_label_items | Thêm câu ghi lát thì E8 đỏ, hoặc thợ nới rào ranh giới mà không ai ký | Khai lát đi đường ghi sẵn có, hoặc danh sách cho phép đích danh có bản phá | fixed: design D12, AC-7 và AC-8 — lát đi qua câu chèn sẵn có trên origin/main, diff không thêm câu ghi nào, không ngoại lệ |
| P1 | design | Bảng §2 lấy số nhãn làm cỡ mẫu trong khi ngưỡng tính trên bài quy ước đổi; AC-5 chỉ có lối 0,80, thiếu ô biên cỡ mẫu | Người chọn 0,80 vì tưởng 4 nhóm bật được; dữ liệu thật ra 0 ô đạt, GCQ2 không có đầu vào; chọn 0,95 thì AC-5 sai ngay ô một | Đếm cận trên bài quy ước đổi trước cổng; thêm ô biên; ghi ma trận lối 0,95 | fixed: design §2 thêm bảng lớp bài theo bộ đọc trên nhãn thật (cận trên toà TN-012 39, giá TN-007 19); Hỏi-2 đổi khuyến nghị bỏ cỡ mẫu riêng; AC-5 thêm ô 16/16, 15/15 và ma trận lối 0,95; đột biến cỡ mẫu 30 làm ô 16/16 đỏ |
| P1 | contract | Thẻ đa dự án hay 0 dự án làm luật «toà đích thuộc dự án của thẻ» không xác định | AC-9 nạp thất bại trên dữ liệu thật hoặc toà dự án khác lọt vào quy ước | Đếm thẻ dự án trống; thêm ô AC-1; AC-7, AC-9 khẳng định số | fixed: đếm 5/32/4/2 thẻ 0/1/2/3 dự án; design D11; AC-1 thêm ba ô, AC-7 và AC-9 khẳng định số thẻ bị bỏ bí danh toà |
