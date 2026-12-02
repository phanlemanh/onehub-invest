---
slug: cg7-dot-bien-ngoai-src
at: 2026-12-01T12:30:00Z
verdict: findings
p0: 0
p1: 2
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | E1 chỉ bắt tệp tên cg7-mut-* thay vì đo cây app/src có đổi không | Sửa sau ghi bản sao dưới tên khác, E1 vẫn xanh mà compare-saved vẫn ENOENT | Ảnh chụp trước lượt, gom mọi đường lạ | fixed: probe so cả app/src và app/tests với ảnh chụp trước lượt, mọi đường lạ bất kể tên; đối chứng đòi đường lạ tên cg7-mut-* |
| P1 | contract | Chưa chứng thư mục mới nằm ngoài vùng test khác quét | Test khác quét app/tests, chập chờn dời chỗ | Mở rộng quét, ghi căn cứ | fixed: soát mọi test của app — không test nào quét đệ quy app/tests; E1 quét thêm app/tests; dòng sổ mới ghi căn cứ |
| P2 | evals | AC-3 không có chiều đỏ | E3 xanh cả trước sửa | Ghim số lượt, hoặc ghi rõ là hồi quy | fixed: AC-3 và E3 ghi rõ là hồi quy, chiều đỏ ở E1 |
| P2 | evals | Tệp đối chứng nằm ở app/tests không gitignore, chỉ xoá ở finally; git show cần lịch sử | Lượt bị giết để lại test cũ, npm test sau gom vào | Đặt đối chứng trong thư mục gitignore, dọn đầu lượt, kiểm commit | fixed: đối chứng ở app/tests/_cg7-mut/ (gitignore, ngoài glob test), dọn đầu lượt, git cat-file -e trước git show |
