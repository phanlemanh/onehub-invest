---
slug: ui-capture-thieu-database-url
at: 2026-12-03T19:28:05Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E5 | «Tệp test không đổi» không có phép đo | Nới ca cũ mà E5 vẫn xanh | diff tệp test, số ca | fixed: bỏ vế khỏi AC-5, E5 ghim 15 ca; diff PR cho thấy tệp không đổi, phép đo diff sẽ đỏ oan về sau |
| P1 | evals E1, E4 | Không đối chứng dương cho bước đọc tên, trình duyệt | Tệp giả không ghi dấu, RD-1 xanh giả | đòi cả ba dấu | fixed: RD-2, RD-5 đòi cả ba dấu |
| P1 | evals E1–E4 | Không có ma trận viết trước | Bỏ một URL mà số ca vẫn đủ | liệt kê trục, số ca | fixed: expected ghi trục, URL và tổng ca |
| P2 | contract, E4 | Không rõ lối nào áp cho ca cấy | Cấy chỉ chạy một lối | 3 kiểu × 2 lối | fixed: E4 ghi 6 ô; câu mở đầu ghi AC-1 đến AC-4 |
| P2 | contract AC-3 | Thiếu ô ngoài /ops khi biến có giá trị | Tạo tài khoản thử khi chụp trang công khai | đếm đủ ô | fixed: AC-3, RD-3 đo 16 ô |
