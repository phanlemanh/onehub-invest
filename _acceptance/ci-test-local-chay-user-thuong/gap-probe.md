---
slug: ci-test-local-chay-user-thuong
at: 2026-11-30T02:50:00Z
verdict: findings
p0: 0
p1: 2
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | E4 chỉ kiểm phía âm (không có ✖ QV-AC-5) và fail 0, không đòi ca QV-AC-5 chạy và đạt | Ca QV-AC-5 bị lọc hay không nạp thì E4 vẫn xanh, không phân biệt hết đỏ giả với ca biến mất | Ghim dòng dương ✔ QV-AC-5 zalo: việc xong, giữ dòng âm làm cặp, tên ca không trong tập bỏ qua | fixed: expected E4 thêm dòng dương và điều kiện không bỏ qua |
| P1 | contract | Mục tiêu là hết đỏ giả trên soát M5 nhưng E4 chỉ chạy ở máy chấm; số M5 không gắn chữ ký | Trên M5 mount /repo khác (từng EACCES), chạy bằng 501 thì npm ci có thể EACCES: E4 xanh, ký, soát M5 đỏ ở bước cài | Điều kiện ký: soat-m5 ket-qua của sha40 job_app.xanh, ca_do không QV-AC-5, không EACCES | fixed: Notes ghi chữ ký không phủ M5 tới khi có số soát M5 của đúng sha40; GS đọc trước khi gộp (máy soát ngoài kho, không thành eval) |
| P2 | evals | E3 không ghim chuỗi phân biệt đạt với bỏ qua | CI=true sẵn trong môi trường thì CTU-AC-3 SKIP, lệnh thoát 0, E3 xanh dù chưa chạy container | Output E3 không có # SKIP ở CTU-AC-3; ghim id -u, BI_CHAN, 0, GHI_DUOC | fixed: expected E3 đòi dòng ✔ CTU-AC-3 không mang # SKIP |
