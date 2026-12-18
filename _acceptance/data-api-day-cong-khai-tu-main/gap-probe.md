---
slug: data-api-day-cong-khai-tu-main
at: 2026-12-14T09:20:00Z
verdict: findings
p0: 1
p1: 4
p2: 0
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Hai dòng sổ S1 căn cứ sai: dòng một-sha trích dòng mã lỗi (chỉ tả lỗi, không quyết «dừng khi fetch lỗi»); dòng git archive ghi một-lối trong khi tự nhận worktree tạm cũng được | Người duyệt tưởng hành vi dừng-khi-fetch-lỗi đã chốt sẵn; lựa chọn git archive che khác biệt export-ignore có thể đổi tập tệp lên kho app | Dòng mới supersedes với căn cứ hợp lệ | fixed: hai dòng sổ mới supersedes d-…-9 và d-…-5 — một-lối nêu lối chết (rơi về HEAD mở lại đường lọt, origin/main cục bộ có thể cũ; worktree tạm ghi sổ worktree của kho thật), đếm 0 luật export-ignore, test so với git ls-tree |
| P1 | evals | Overlay không có fixture bẩn và đột biến riêng | Bản sửa dở: app từ archive nhưng overlay vẫn rsync cây làm việc; E2 vẫn xanh | Fixture overlay mang CHUA_GOP + đột biến overlay | fixed: AC-2 fixture overlay trên nhánh và cây làm việc; AC-3 thêm đột biến «overlay từ cây làm việc» |
| P1 | evals | Đột biến không phủ «fetch lỗi rơi về HEAD» và «MAIN từ origin/main cục bộ»; ca origin không tới được không ghim thông điệp; E4 nhận bất kỳ dòng PB39 | Bản sửa nuốt lỗi fetch hay dùng origin/main cũ mà không ca nào đỏ; E4 xanh vì bản cũ chết do môi trường | Hai đột biến mới, ghim stderr fetch, E4 đòi thông điệp cây | fixed: AC-3 bảy đột biến, AC-1 ghim stderr fetch, E4 đòi «PB39 cây data-api khác main» |
| P1 | evals | Phép kiểm «không tệp *.env*» thiếu đối chứng dương | Bản sửa quên find -delete mà test vẫn xanh vì không có tệp .env | Fixture main có app/.env.example và tệp .env trong overlay + đột biến bỏ lọc | fixed: AC-2 đối chứng dương, AC-3 đột biến «bỏ lọc *.env*» |
| P1 | evals | «Không ra mạng» đo bằng sự có mặt cấu hình; GIT_* thừa kế; không chứng kho thật không bị ghi | Script gọi gh/curl ra mạng mà test xanh; chạy trong hook git ghi refs vào kho thật | Shim gh/curl/ssh có nhật ký, xoá GIT_*, so refs và config local trước/sau | fixed: AC-2 và E2 thêm ba rào, áp cả lượt PB36 của E4 |
