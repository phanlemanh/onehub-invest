---
slug: data-api-khoa-thu-du-lieu-mau
at: 2026-12-12T23:29:42Z
verdict: findings
p0: 3
p1: 2
p2: 0
---

# Phản biện context sạch — data-api-khoa-thu-du-lieu-mau

Một tác tử đọc tươi chỉ đọc design doc, contract, evals, sổ quyết định và tệp bài học xuyên hồ sơ; không đọc mã.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ chọn 401 ghi nguồn mục tiêu nhưng câu trích lộ trình để ngỏ «401/403»; mã công bố là cam kết với đối tác | Người duyệt tưởng lộ trình đã chốt 401, sau gộp muốn 403 thì phải đổi phá vỡ | Dòng chỉ-người kho_dao true, Hỏi riêng trên thẻ | Đã sửa: dòng mới Hỏi-3 thay d-…-8 (chi-nguoi, kho_dao true, khuyên 401, lối 403 kèm giá); AC-2, AC-3 ghi «mã HTTP theo Hỏi-3» |
| P0 | contract | Dòng «không ô cơ hội» dựa tiền lệ PB28 mà ở PB28 câu này là Hỏi-3 lên thẻ; lời «build» không quyết việc bỏ ô | Người duyệt tưởng việc bỏ ô cơ hội đã có tiền lệ máy quyết | Dòng chỉ-người hoặc Hỏi trên thẻ | Đã sửa: dòng mới Hỏi-2 thay d-…-2 (chi-nguoi, khuyên theo lời Cổng Đáng như PB28 anh đã duyệt) |
| P0 | design | Biến bắt buộc làm bản thật 503 ở lần triển khai kế; câu «gộp không đổi bản chạy» thiếu căn cứ; không giữ thứ tự đặt biến | Vercel tự triển khai khi main đổi → mọi đường của đối tác 503 | kho_dao true, căn cứ đường triển khai, điều kiện trên thẻ | Đã sửa: căn cứ — mã data-api chỉ tới Vercel qua /sync-public (chỉ anh gọi, CLAUDE.md), gộp main không triển khai; dòng mới Hỏi-4 thay d-…-5 (kho_dao true): đặt DATA_API_ENVIRONMENT=live trên Vercel trước lượt /sync-public kế; Notes hợp đồng ghi lại |
| P1 | evals | Đối chứng dương E2 dùng khoá sinh trên DB mẫu gọi DB lượt (không thể xanh); bộ đếm câu tra khoá không có đối chứng ≥ 1 | E2, E3 xanh dù auth vẫn tra DB trước tiền tố (bộ đếm luôn 0) | Khoá khác tạo trên DB lượt; bộ đếm ≥ 1 ở ca thử × mẫu, thông điệp ghim | Đã sửa: E2 đối chứng là khoá thật khác tạo trên DB lượt → 200, bộ đếm phải ≥ 1 ở ca E1 (ghim «PB31 bộ đếm câu tra khoá không đếm được»); E3 thêm đối chứng khoá thật → 200 |
| P1 | design | Thứ tự biến → bảng dấu → tiền tố làm lời gọi không khoá đọc DB, trái AC-4 khi DB lỗi | Cold start DB chập chờn: không khoá nhận 503 thay 401, E4 vẫn xanh | Ô pool 08006 × {không khoá, chuỗi lạ, sai loại}, mã viết trước, thông điệp ghim | Đã sửa: thứ tự mới biến → tiền tố → bảng dấu → tra khoá (dòng mới thay d-…-7); AC-4 thêm vế DB lỗi; E6(d) ma trận 3 ô × 2 bản với pool hỏng, 0 lần gọi pool, chiều đỏ ghim «PB31 không khoá thành 503 khi DB lỗi» |
