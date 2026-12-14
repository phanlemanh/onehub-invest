---
slug: s06-duoi-test-chap-chon
at: 2026-12-04T14:40:00Z
verdict: findings
p0: 0
p1: 1
p2: 3
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | AC-2 cũ ép Math.random từ ngoài, nhưng tệp mới tiêm số cố định nên phép ép không chạm nó; E2 trùng AC-1 | Lượt sửa sau làm hỏng nhận diện theo vị trí hay xoá ca tái tạo mà giữ tổng 56 — E2 vẫn xanh | Ghim ✔ theo tên ba ca; cấy hàm lọc theo giá trị vào bản chép thì ca tái tạo phải đỏ | fixed: AC-2 viết lại; probes/do.mjs --ca ghim ba ca và cấy hàm theo giá trị (đúng một ca ✖, thông điệp ghim) |
| P2 | evals | E3 cũ dùng includes tên ca và thông điệp, không ghim ca nào ✖ và bao nhiêu | Bản cũ đỏ vì lý do khác mà tên ca vẫn in ở dòng ✔ — E3 xanh sai | Khớp dòng ✖, kiểm tập ca đỏ | fixed: --ep-cu đòi tập ✖ đúng bằng {lỗi mạng, 429/403} |
| P2 | contract | AC-3 cũ nói tái tạo dãy CI [1500,3000,3000] mà không eval nào ghim dãy | Dưới ép 0,5 dãy khác dãy CI, câu «tái tạo» trên thẻ chưa chứng | Trích actual của assert, so dãy | fixed: dãy thực đo là [3000,1500,3000,3000,3000] và [3000]; AC-3 đổi thành «cùng cơ chế», --ep-cu ghim hai dãy |
| P2 | contract | Coverage gán Mới × thật cho AC-1 như phép đo chập chờn | Người ký hiểu 30/30 là bằng chứng hết chập chờn, trong khi bản cũ cũng xanh ~95% lượt | Ghi rõ AC-1 là hồi quy tổng ca | fixed: AC-1 và Coverage ghi rõ hồi quy tổng ca; phần chập chờn mang ở AC-2, AC-3 |
