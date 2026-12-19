---
slug: dc-ac-1-tach-khoi-bo-chung
at: 2026-12-05T00:00:00Z
verdict: findings
p0: 1
p1: 2
p2: 2
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals | E5 trỏ thẳng executor của ca, mà ca chỉ assert trung vị ≤ 45 s; vế chứng gốc (lần hai ≤ 2× lần một) không quyết exit code | Chạy riêng mà gốc sai ra 24 / 200 / 33: trung vị 33 xanh, thẻ ghi «đã chứng gốc» sai | Probe bóc ba lần đo, exit 1 «gốc sai» khi b > 2a hay b > 45; chiều đỏ với đầu ra giả b=198 | fixed: E5 đổi sang probe chung-goc.sh (executor dc1_chung_goc), thông điệp ghim «gốc sai: lần hai …», chiều đỏ dùng bản ghi 04/12 24,5 / 198,4 / 31,7; AC-4 sửa theo |
| P1 | evals | E2 tự dựng lệnh node thay vì chạy npm test thật | Cờ hỏng ở lệnh thật (env ăn cờ, nháy cắt khoảng trắng) mà E2 vẫn xanh | Chạy npm test nguyên văn, đọc TAP | fixed: E2 chạy cd app && npm test nguyên văn (long_running 25), đếm SKIP bằng runner trên toàn đầu ra; AC-2 sửa theo |
| P1 | contract | Ranh giới scripts/suite-neu-doi.test.mjs chưa có dòng sổ, không lối dự phòng | GS từ chối thì AC-3 kẹt ở S4; PR khác sửa cùng khối thì xung đột | Dòng sổ ghi lời GS; E4 soát diff chỉ trong khối S4V-AC-6 | fixed: dòng sổ d-20261204T181131Z-6 ghi GS duyệt 05/12; E4 thêm probe diff-s4v.mjs |
| P2 | evals | E1 đếm tên test bằng bộ đọc nguồn, không bằng runner | it(), chuỗi template hay tên lồng describe làm node bỏ thêm ca mà E1 vẫn xanh | Đếm bằng runner | fixed: E2 đếm đúng một SKIP trên toàn đầu ra npm test bằng runner; E1 giữ vai soát nhanh không DB với đối chứng 0 và 2 |
| P2 | evals | Không đo suite mới trong lượt ghim thật cùng app_ui | Đỏ giả đổi chỗ sang suite mới khi máy tải | Đọc ba lần đo của suite trong một lượt ghim thật | deferred: Known limit ghi ở Notes; lượt ghim đầu sau gộp in ba lần đo, GS theo dõi |
