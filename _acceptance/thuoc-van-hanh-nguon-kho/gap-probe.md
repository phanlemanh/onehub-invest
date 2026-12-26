---
slug: thuoc-van-hanh-nguon-kho
at: 2026-12-20T16:20:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals | AC-8 không đo qua đường sync thật; E11 dựng thành phần trực tiếp, paths thiếu collections-content.tsx, collections-view.tsx. | Thay dòng trong ngày để dòng cũ ở lại cloud; khối nằm trong nhánh chỉ-máy-thu mà E11 vẫn xanh. | Eval chạy FILL sang DB đóng vai cloud; E11 dựng qua trang ở chế độ cloud. | Sửa một phần: E11 nay dựng QUA collections-content.tsx ở chế độ cloud, khẳng định khối không nằm trong nhánh chỉ-máy-thu, paths thêm hai tệp. Vế sync: kịch bản «dòng cũ ở lại» không xảy ra — lượt tăng dần so theo khoá chính + băm, gửi cả dòng xoá lẫn dòng sửa (`sync-cloud.mjs` `soSanh`, `bangSo.xoa`, `buildDeltaSwapSql`), lượt trọn thay cả bảng; vòng không sửa sync (E8), nên không thêm eval chạy sync. Ghi ở Notes của hợp đồng. |
| P1 | evals | E13 chạm DB mà không chay_rieng; dev-ops-account không đặt DATABASE_URL; đối chiếu đọc may-thu.md của bản chép khác. | Tài khoản tạo nhầm DB chung, hoặc số lệch vì hai bản chép khác giờ. | chay_rieng, DATABASE_URL, bảng đối chiếu sinh từ chính DB. | Đã sửa: E13 chay_rieng true, DATABASE_URL oneinvest_nk2 cho dev-ops-account, bảng đối chiếu e13-doi-chieu.md sinh bằng câu đếm độc lập trên chính oneinvest_nk2, xoá DB khi xong. |
| P1 | evals | E12 không khẳng định tập cảnh báo trên dữ liệu thật; S07, S10 chỉ được in. | Sổ nguồn thật khác khuôn fixture → tập so rỗng, E12 xanh trống. | Đọc sổ độc lập, tập không rỗng, tập cảnh báo bằng tập tính độc lập, kỳ vọng S07/S10 ghi trước. | Đã sửa: E12 và AC-9 thêm đủ bốn khẳng định ấy. |
| P2 | design | Đơn vị so co-rut do máy chọn; không trần cho đỏ thường trực. | Nguồn thu từng lô đỏ thường trực thành tiếng ồn. | Dòng sổ đơn vị so; E12 in tỉ lệ cặp co và trần. | Đã sửa: dòng sổ approach (căn cứ câu nghiệm thu của hàng: «một lần thu ít dòng hơn lần trước»); E12 in tỉ lệ cặp co, cờ «co-rut thường trực» khi quá nửa số cặp co buộc dòng sổ trước Cổng Bằng chứng. |
| P2 | evals | E1 không kiểm mép ngày VN/UTC. | Lượt 00:00–07:00 VN ghi vào ngày hôm trước. | NK2_NOW + ca mép ngày. | Đã sửa: AC-1 nói rõ ngày giờ VN; E1 thêm ca NK2_NOW=2026-12-20T18:30:00Z; thiết kế khai NK2_NOW. |
