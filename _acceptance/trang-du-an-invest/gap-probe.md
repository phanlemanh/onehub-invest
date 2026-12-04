---
slug: trang-du-an-invest
at: 2026-12-05T00:00:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
claims_input: ok
---
## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Câu đếm đối chiếu (E6, E17) có thể đọc lại chính view của hàng, view 148 hay bộ lọc của app nên tự quy chiếu (cùng lớp data-api-truong-vi-tri#F1) | Loader bỏ sót tin gắn mức toà, câu đếm dùng cùng đường nên lệch 0 mà trang thiếu tin | Câu đếm tự viết từ đặc tả, fixture đi qua bảng gắn gốc, có đối chứng đột biến | fixed: AC-12 ghi câu đếm tự viết bộ lọc công khai và đường gắn từ bảng gốc offer_project, offer_building, offer_unit; E6 cấy fixture vào bảng gốc; E17 thêm đột biến «loader bỏ tin gắn mức toà thì đỏ» |
| P1 | evals | Chữ tiến độ S08 thật và trạng thái bán S09 thật chưa đối chiếu với bảng ánh xạ; ma trận E3 thiếu S09 | Một chữ tiến độ mới hay trạng thái S09 khác AVAILABLE rơi về NULL im lặng, huy hiệu sai mà evals xanh | DISTINCT trên DB máy thu, chữ lạ = 0; ma trận có ô S09 | fixed: AC-3 phủ cả trạng thái bán S09; E17 đếm DISTINCT tiến độ S08 và trạng thái S09 (chữ lạ = 0); E3 ma trận {S08 notSold, S09 AVAILABLE, hết căn, không quỹ} |
| P1 | design | Dự án có quỹ cả S08 lẫn S09 chưa có luật gộp | Hai dòng một dự án, hoặc quỹ bị cộng gấp đôi | Luật chọn một nguồn, đột biến cộng hai nguồn đỏ | fixed: thiết kế §3 chốt lấy nguồn bản chụp mới hơn (cùng ngày thì S08), không cộng; AC-2, E2 có ca hai nguồn và đột biến «cộng hai nguồn quỹ»; Coverage thêm ô «quỹ cả S08 lẫn S09 (2 dự án)» |
| P2 | evals | E1 và AC-1 thiếu ô nối S09 qua thẻ luật; không có đột biến «chỉ nhận S08» | View chỉ đọc nhánh S08, dự án S09 rơi khỏi trang mà E1 xanh | Ô S09 trong E1 + đột biến | fixed: AC-1 thêm «nối S09 qua thẻ luật»; E1 mười một dự án kèm đột biến «chỉ nhận nguồn S08» |
| P2 | evals | E15 không kiểm role đọc của app và RLS trên bảng cloud | Bảng có trên cloud mà app đọc rỗng vì thiếu grant hay policy | SET ROLE sang role đọc của app đọc được dòng cấy | fixed: E15 áp DDL rồi SET ROLE anon/authenticated đọc dòng cấy, RLS bật thì có policy; ap.md thêm lệnh kiểm đọc bằng role của app |
