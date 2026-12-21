---
slug: cloud-sync-hong-phai-bao
at: 2026-12-21T02:01:02Z
verdict: findings
p0: 2
p1: 6
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design | Không nói có job nào chạy check-freshness/audit-all kèm WEBHOOK_URL; bỏ lịch tự động không có dòng sổ | Sau gộp sync hỏng 2 lượt mỗi giờ, không job nào gọi lệnh, VH1 tắt gửi — chủ kho không nhận tin mà AC-6 vẫn xanh; người ký tưởng có báo đẩy | Design §1 liệt nơi gọi kèm bằng chứng grep; dòng sổ cho lựa chọn bỏ lịch; Context nói rõ hệ quả | fixed: design §1 ghi soát grep (không plist, không cron) và đường báo đẩy là hàng VH18 (Mạnh «Đưa nó vào vòng»); Context của contract nói rõ «được báo» trong hàng này là khi lệnh chạy; dòng sổ d-20261220T153219Z-9 thay dòng d-20261220T152727Z-5 |
| P0 | design | Dòng sổ d-4 trích quy ước nhịp sống S03 làm căn cứ cho ca job chết; «job canh khác lo» không nêu tên | Launchd bỏ nạp job cloud-sync, thước trả khong-do-duoc, thoát 0, không ai được báo | Dòng sổ thay d-4 với căn cứ thật hoặc thành câu hỏi | fixed: dòng sổ d-20261220T153219Z-8 (thay d-20261220T152727Z-4) căn cứ một-lối — đỏ khi vắng lượt sẽ đỏ giả; job chết có điều kiện facts-cu trong scripts/lib/canh-bao/dieu-kien.mjs; design §2 và Out of scope nêu tên điều kiện |
| P1 | evals | Không eval nào đo webhook ở chế độ đầy đủ | Thân tin webhook dựng chỉ từ hàng nguồn quá hạn — nguồn tươi + cloud hỏng thì thoát 1 mà không POST | Ma trận nguồn tươi/quá hạn × cloud hỏng/ổn, assert thân tin | fixed: AC-5/E5 thêm trục nguồn tươi/quá hạn (12 ô) và assert thân tin webhook; AC-7/E7 assert đúng 1 POST ở ca hỏng, 0 POST ở ổn/vắng |
| P1 | evals | E7 không ghim lượt ổn thoát 0 — DB lượt có thể có nguồn quá hạn | Lượt ổn thoát 1 vì nguồn cũ; E7 xanh dù thước không quyết mã thoát | Lượt ổn phải thoát 0, hoặc làm nguồn không đỏ | fixed: E7 chạy với --schema ht27_trong có sổ nguồn rỗng → ổn/vắng thoát 0, hỏng thoát 1, chiều đỏ N=3 thoát 0 và 0 POST |
| P1 | evals | Không eval đo đường nhật ký mặc định; E9 viết cứng đường, M5 thoát 2 | Lệnh chạy tay không CLOUD_SYNC_LOG suy sai đường, mãi «tệp vắng» thoát 0 | Ca thuần kho git tạm + worktree; E9 chạy không CLOUD_SYNC_LOG, đường lấy qua git | fixed: AC-9/E9 thêm phần (a) thuần với git worktree (duongLogMacDinh) và phần (b) chạy không CLOUD_SYNC_LOG từ worktree, đường mong đợi lấy qua git-common-dir; E9 chạy trên Mac mini (không chay_rieng), thoát 2 ở máy không có nhật ký không tính đạt |
| P1 | contract | Phản biện lần 2 (21/12, phần đổi sang giờ kết thúc): hai lượt hỏng liền nhau có giờ kết cách nhau từ 60 phút vẫn không đỏ, không chỗ nào khai | Lượt A kết 10:25, lượt B kết 11:26 đều hỏng, thước nói ổn 1/1 ở mọi mốc | Đo khoảng cách lớn nhất trên nhật ký thật, ghim một ô vào E1 | fixed: đo thật lớn nhất 50,8 phút, từ khi có trần 1500 giây thường không quá 46 phút (design §2); khai ở Out of scope; E1 thêm ô 61 phút là ổn, 59 phút là hỏng |
| P1 | evals | Phản biện lần 2: nhánh mất dòng kết không được đo trên nhật ký thật; dấu mở job chỉ thử bằng fixture | Dấu nằm giữa một lượt lành thì lượt ấy tách thành một lượt bị giết giả, số JOB FAIL vẫn khớp nên E9 vẫn xanh | Đếm độc lập ba số trên cùng đuôi và một chiều đỏ | fixed: rang/log-that.mjs đếm riêng lượt có giờ, có dòng kết, mất dòng kết (362, 364, 0 khớp cả ba) và chèn dấu vào một lượt thật; trên trọn nhật ký dấu chỉ chen một lần, đúng ca 23/11 |
| P1 | contract | Phản biện lần 2: Context ghi 164 lượt hỏng, bản đo ghi 199 | Người duyệt đọc sự cố nhẹ hơn thật, hoặc 199 đếm trùng | Đếm độc lập dòng JOB STEP mã khác 0 trên trọn nhật ký | fixed: đếm riêng ra 198 dòng kết mã khác 0 cộng 1 lượt bị giết là 199; số 164 bỏ sót lượt chết trước dòng giờ, đã đính chính ở Context và design §1 |
| P2 | contract | Phản biện lần 2: mức coi lượt là treo nói hai kiểu, theo cửa sổ và cố định 60 phút | Đặt CLOUD_SYNC_HONG_PHUT=30 thì lượt lành 31 phút đỏ mà hợp đồng không nói | Chốt một lời, thêm ô cửa sổ 30 và 120 | fixed: AC-2 nói mức đi theo CLOUD_SYNC_HONG_PHUT; E2 thêm hai ô; design ghi hệ quả khi đặt dưới 30 |
| P2 | contract | Phản biện lần 2: lượt đã chết mà job kế chưa bắt đầu bị gọi là đang chạy | Mất điện giữa lượt, máy lên lại sau 10 giờ, dòng nói lượt chạy 605 phút | Đổi lời dòng in, thêm cặp ô trước và sau khi có dấu job kế | fixed: dòng in là «1 lượt bắt đầu <n> phút trước chưa có dòng kết»; AC-2 và Out of scope phân biệt chết giữa lượt và chết giữa hai lượt; E2 thêm cặp ô 605 phút |
