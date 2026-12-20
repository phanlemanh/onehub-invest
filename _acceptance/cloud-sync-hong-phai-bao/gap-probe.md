---
slug: cloud-sync-hong-phai-bao
at: 2026-12-20T15:31:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Không nói có job nào chạy check-freshness/audit-all kèm WEBHOOK_URL; bỏ lịch tự động không có dòng sổ | Sau gộp sync hỏng 2 lượt mỗi giờ, không job nào gọi lệnh, VH1 tắt gửi — chủ kho không nhận tin mà AC-6 vẫn xanh; người ký tưởng có báo đẩy | Design §1 liệt nơi gọi kèm bằng chứng grep; dòng sổ cho lựa chọn bỏ lịch; Context nói rõ hệ quả | fixed: design §1 ghi soát grep (không plist, không cron) và đường báo đẩy là hàng VH18 (Mạnh «Đưa nó vào vòng»); Context của contract nói rõ «được báo» trong hàng này là khi lệnh chạy; dòng sổ d-20261220T153219Z-9 thay dòng d-20261220T152727Z-5 |
| P0 | design | Dòng sổ d-4 trích quy ước nhịp sống S03 làm căn cứ cho ca job chết; «job canh khác lo» không nêu tên | Launchd bỏ nạp job cloud-sync, thước trả khong-do-duoc, thoát 0, không ai được báo | Dòng sổ thay d-4 với căn cứ thật hoặc thành câu hỏi | fixed: dòng sổ d-20261220T153219Z-8 (thay d-20261220T152727Z-4) căn cứ một-lối — đỏ khi vắng lượt sẽ đỏ giả; job chết có điều kiện facts-cu trong scripts/lib/canh-bao/dieu-kien.mjs; design §2 và Out of scope nêu tên điều kiện |
| P1 | evals | Không eval nào đo webhook ở chế độ đầy đủ | Thân tin webhook dựng chỉ từ hàng nguồn quá hạn — nguồn tươi + cloud hỏng thì thoát 1 mà không POST | Ma trận nguồn tươi/quá hạn × cloud hỏng/ổn, assert thân tin | fixed: AC-5/E5 thêm trục nguồn tươi/quá hạn (12 ô) và assert thân tin webhook; AC-7/E7 assert đúng 1 POST ở ca hỏng, 0 POST ở ổn/vắng |
| P1 | evals | E7 không ghim lượt ổn thoát 0 — DB lượt có thể có nguồn quá hạn | Lượt ổn thoát 1 vì nguồn cũ; E7 xanh dù thước không quyết mã thoát | Lượt ổn phải thoát 0, hoặc làm nguồn không đỏ | fixed: E7 chạy với --schema ht27_trong có sổ nguồn rỗng → ổn/vắng thoát 0, hỏng thoát 1, chiều đỏ N=3 thoát 0 và 0 POST |
| P1 | evals | Không eval đo đường nhật ký mặc định; E9 viết cứng đường, M5 thoát 2 | Lệnh chạy tay không CLOUD_SYNC_LOG suy sai đường, mãi «tệp vắng» thoát 0 | Ca thuần kho git tạm + worktree; E9 chạy không CLOUD_SYNC_LOG, đường lấy qua git | fixed: AC-9/E9 thêm phần (a) thuần với git worktree (duongLogMacDinh) và phần (b) chạy không CLOUD_SYNC_LOG từ worktree, đường mong đợi lấy qua git-common-dir; E9 chạy trên Mac mini (không chay_rieng), thoát 2 ở máy không có nhật ký không tính đạt |
