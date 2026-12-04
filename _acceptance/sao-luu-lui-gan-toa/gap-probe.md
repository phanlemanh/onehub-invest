---
slug: sao-luu-lui-gan-toa
at: 2026-12-03T19:36:26Z
verdict: findings
p0: 0
p1: 4
p2: 1
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract, evals | Không định nghĩa tập gắn toà; không eval nào buộc lùi để yên dòng ngoài tập | Bộ lọc rộng thì lùi rút cả dòng người gắn hay luật khác; E3 vẫn xanh | Cấy dòng ngoài tập, sau lùi còn nguyên; dòng lạ trong tập bị rút | fixed: contract định nghĩa tập; E3 cấy hai dòng ngoài tập |
| P1 | evals E3 | Thước yếu hơn lời hứa: chỉ đếm số dòng; lệch 0 do chính công cụ báo [data-api-truong-vi-tri#F1] | Chèn 2 rút 2 rồi thoát 3 vẫn xanh; chèn sai cột ngoài khoá dòng vẫn báo 0 | Băm SQL độc lập mọi cột nghiệp vụ, đối chứng sửa một cột | fixed: E3 so băm SQL, nêu cột được phép khác, có ca đối chứng |
| P1 | evals E2, E3 | Vế phiên chỉ đọc không có chỗ đo | Công cụ bỏ lệnh đặt chỉ đọc, mọi eval vẫn xanh | Đọc transaction_read_only trong chính phiên, ghi bị từ chối 25006, đối chứng --lui | fixed: thêm ca SLL-DB phiên chỉ đọc |
| P1 | contract, evals | Lý do tồn tại (chạy được khi không có DA75) không có AC | Tới lúc áp gặp «Cannot find module» hoặc rule_id lạ | Chạy đúng dòng lệnh hồ sơ áp trên cây của nhánh này; kiểm mô-đun nhập | fixed: thêm AC-4, E4, E5; diễn tập ba cây ở E8 của DA75 |
| P2 | contract, evals | Không có vế nguyên tử khi chèn vỡ giữa chừng | Rút xong, chèn vỡ, tập dở dang | Tệp có một dòng UPI không tồn tại: thoát 5, băm không đổi | fixed: thêm ca SLL-DB chèn vỡ |
