---
slug: chuoi-ket-noi-gia-khong-bi-git-secrets-bat
at: 2026-12-03T11:27:50Z
verdict: findings
p0: 0
p1: 7
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | E6 chỉ xét 9 tệp, không đối chứng | lượt quét M5 hỏng vẫn xanh | hai lượt, gốc ra 13, nhánh ra 0 | fixed: AC-6 và E6 đòi cả cây và đối chứng |
| P1 | contract | E3 mong lời đỏ không tới được | ca đỏ ở phép kiểm dấu sao trước | lời lỗi đầu tiên | fixed: AC-3, E3 nhận cả hai bước; thêm sync-cloud.mjs vào paths |
| P1 | evals | Hai đột biến E2 không ra đúng một ca đỏ | E2 đỏ oan hoặc không đỏ | tập tên ca đỏ | fixed: so với tập viết sẵn; sửa nhánh lỗi nối |
| P1 | evals | Thiếu pg vẫn xanh | ca xanh mà chưa thử địa chỉ | ECONNREFUSED tới đúng cổng | fixed: E2 nạp pg trước |
| P1 | design | Luật mô tả trái với 13 dòng | luật ra 12 hoặc 15 | đúng 13 cặp | fixed: ghi luật nguyên văn ở Notes, ca biên ở E7 |
| P1 | evals | E4 tự so với chính nó | hai chỗ sai giống nhau | bảng từ git | fixed: probe đọc bản gốc từ git, rào làm tham số |
| P1 | contract | AC-5 nói không chạm DB là sai, kiem-kho chưa được đo | chạy mà không giữ s4 | dòng ghim của hai hồ sơ | fixed: AC-5, E5 sửa |
| P2 | contract | Bốn hồ sơ khai test này trong paths | báo cũ ở lượt ghim cả loạt | pre-merge trên sha cuối | fixed: ghi bốn tên ở Notes |
