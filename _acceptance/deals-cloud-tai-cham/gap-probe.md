---
slug: deals-cloud-tai-cham
at: 2026-12-01T13:30:00Z
verdict: findings
p0: 1
p1: 2
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | evals | E5 gửi một lệnh CREATE TABLE lên cloud thật để chứng chặn ghi — việc chỉ người cho được, sổ không ghi | Hàm bọc sai (READ ONLY không cùng lời gọi) thì chính ca thử tạo bảng trên cloud, không ai ký, không bước dọn | Không gửi lệnh ghi lên cloud: đọc SHOW transaction_read_only = on trong cùng lời gọi; thử chặn ghi trên DB máy thu bằng cùng hàm bọc kèm đối chứng dương | fixed: E5 và AC-5 đổi sang đọc transaction_read_only trên cloud, thử chặn ghi chỉ trên DB máy thu (ROLLBACK); không lệnh ghi nào tới cloud |
| P1 | evals | E1, E2 chạy --chay (bản chép DB máy thu có tin thật, không bảng 121) mà assert mảng viết trước từ fixture [d-20261130T141526Z-13] | Danh sách lẫn tin thật nên mảng không khớp, E2 đỏ dù code đúng; tự CREATE bảng 121 trong test là fixture tự dựng khuôn bên đọc | Cụm dùng một lần dựng từ migration (--chay-trong), assert to_regclass thấy bảng 121 và chỉ mục 027 trước khi cấy | fixed: E1, E2 đổi sang --chay-trong, expected ghi fixture là toàn bộ dữ liệu bảng hạng và assert to_regclass |
| P1 | contract | Ngưỡng «thời gian mở trang» không có đường đo đầu–cuối; AC-4 đo từng câu riêng, không tính hai câu song song; đếm căn cũ/mới ở hai snapshot | Hàng gộp với E4 xanh mà trang cloud vẫn 6–8 s; đếm căn lệch khi sync xen giữa | Đo cặp câu song song như trang; đếm căn cũ và mới trong một snapshot; đường đo đầu–cuối sau triển khai có lệnh, người đo, ngưỡng | fixed: AC-4/E4 đo cặp song song và đếm một snapshot; Đường đo ghi đo trang sau triển khai (ba lần mỗi tab, dưới 10 s, người đo, tệp số); ngưỡng trang là human-gate1 qua Hỏi-1 |
| P2 | evals | E3 dựng câu cũ từ câu mới bằng phép thay ngược — thước tự tham chiếu | Sửa thêm WHERE/ORDER BY thì câu «cũ» mang theo, băm vẫn khớp | Lấy câu cũ từ git show merge-base; thêm ca đỏ đổi ORDER BY | fixed: E3 và AC-3 lấy câu cũ từ deals.ts ở điểm cắt nhánh, thêm chiều đỏ --pha-thu thu-tu |
| P2 | contract | dealsSql coBang và hai câu tra một tin của trangCuaCan không có AC thời gian | Planner không đẩy offer_id vào lượt gom, crumb quét trọn property_offers, chậm vài giây trên cloud | EXPLAIN ANALYZE các câu này ở máy thu và cloud; assert nút property_offers của câu tra một tin có điều kiện offer_id | fixed: AC-3/E3 thêm thời gian ≤ 1,5 lần câu cũ và assert điều kiện offer_id; AC-4/E4 thêm dưới 1 giây trên cloud |
