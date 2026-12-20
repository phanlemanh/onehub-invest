---
slug: nang-kit-delivery-loop-3-9-0
at: 2026-12-20T01:20:00Z
verdict: findings
p0: 0
p1: 4
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | E9 tự so với chính nó: lệnh đo và bảng cùng do người làm viết | Lệnh bỏ sót hồ sơ dùng khoá lệnh đổi đường, E9 vẫn xanh, bước 6 sót hồ sơ | Probe tự tính tập độc lập (khoá lệnh đổi + evals.yaml có đường kit cũ + chạy script đổi đường), assert ⊆ bảng; chiều đỏ bỏ vế khoá lệnh | fixed: E9 thêm tập độc lập và bản phá thieu-khoa-lenh; AC-9 ghi rõ hai vế của lệnh đo |
| P1 | contract | Sửa đường trong evals.yaml của hồ sơ đã ký (can-cung-tieu-chi-gom-tin-suy-ra) không AC nào phủ | Sửa lệch nghĩa hay quên sửa mà không eval nào đỏ | Phép thay chuỗi trên mọi evals.yaml hồ sơ khác mà diff chạm, kèm dòng sổ revisit | fixed: AC-3 và E3 phủ mọi evals.yaml bị chạm, đòi dòng sổ revisit |
| P1 | evals | Danh sách lịch sử của E6 do người làm soạn, không bị chặn trong tập lịch sử đã khai | Tài liệu sống còn tên cũ được thêm vào danh sách, AC-6 vẫn xanh | Mỗi dòng danh sách phải khớp tập lịch sử đã khai, ROADMAP chỉ trong §3; chiều đỏ chèn AGENTS.md | fixed: AC-6 và E6 chặn danh sách trong tập docs/research, kế hoạch 2.34.0, gói đợt dot0-cam-mau, ROADMAP §3 |
| P1 | evals | E8 đòi lưới clean trong khi chính hồ sơ chưa ký lúc chấm | AC-8 đỏ mỗi round vì tự tham chiếu | Loại dòng của chính vòng chỉ khi là lỗi chữ ký/verdict; đối chứng dương hồ sơ khác | fixed: E8 lọc dòng của chính vòng, chiều đỏ vi-pham-khac và chinh-vong-khac trên chuỗi mẫu; deferred: đối chứng dương bằng hồ sơ T3 giả là thước của kit, đã có ca trong kit |
| P2 | contract | K3 là giả định, không eval in dòng K3 | CI đổi thành kéo kit mà mọi eval vẫn xanh | Thêm dòng K3 vào E1 | fixed: E1 đòi dòng K1, K2, K3 từ chuyen-kho.mjs |
