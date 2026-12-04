---
slug: danh-ba-len-cloud
at: 2026-12-04T21:15:06Z
verdict: findings
p0: 2
p1: 3
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Định nghĩa L4 (dòng d-…-4) ghi máy quyết dù câu trích không chọn giữa rộng và hẹp | Toà hỗn hợp trái chữ L4 lên cloud mà E1, E10 vẫn xanh | Hỏi-n kèm số toà hỗn hợp; ô hỗn hợp trong AC-1 | human-gate1: thành Hỏi-6 (rộng/hẹp, đếm 04/12: 0 toà hỗn hợp), dòng sổ mới supersedes d-20261204T211218Z-4; AC-1, E1 có ô toà hỗn hợp theo lối rộng khuyến nghị |
| P0 | design | Dòng d-…-2 trích mục 38 nhưng phần tin rao S03/S06 và tên người duyệt nằm ngoài mục 38 | Nội dung ngoài mục 38 lên cloud không có lời quyết | Tách số theo nhóm nguồn; đưa vào Hỏi-n khó đảo | human-gate1: Hỏi-5 (chi tiết của Hỏi-1) nêu rõ nhóm nội dung (29 tên toà S03, 341 mã dự án S06, 349 nối S06, decided_by 1 người); design §5 và Coverage có số theo nhóm; dòng sổ mới supersedes d-20261204T211218Z-2 |
| P1 | contract | Không đo việc gỡ 25 toà L4 đã có trên cloud và toà thành L4 giữa hai lượt tăng dần | Upsert không xoá, cloud giữ 25 toà L4 | Ô cloud giả có sẵn L4 → sau lượt 0; ô thành L4 giữa hai lượt | fixed: AC-1 và E1 thêm hai ô; design §4 khai câu xoá theo khoá v_toa_l4 trong cùng lượt |
| P1 | evals | E7 không nói dữ liệu phía cloud lấy từ đâu — có thể viết tay | Số «có tin» khớp theo định nghĩa trên fixture, lệch trên dữ liệu thật | Nạp đúng payload của syncOnce; ô tin chưa có trong offer_registry_link | fixed: E7 nạp payload syncOnce (kể cả đường VT1), ô hiệu khai rõ, chiều đỏ chèn tay một dòng nối |
| P1 | contract | Thước 660 dự án, 82 phân khu không có đường đo; mã eval lệch giữa design, contract và evals | Trang cloud vẽ thiếu dự án mà E11 vẫn xanh | Sửa mã eval; đếm nút trên cây = asset_nodes trừ nút nghỉ | fixed: design §1 và Đường đo khớp evals.yaml; AC-6, AC-10, E7, E11 đếm nút dự án và phân khu |
