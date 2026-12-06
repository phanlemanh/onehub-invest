---
slug: gia-tot-theo-vi-tri-invest
at: 2026-12-02T04:30:00Z
verdict: findings
p0: 1
p1: 3
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ bỏ coverage-scan ghi nguồn «muc-tieu» nhưng câu trích AGENTS.md (lập bảng phủ ca ở S1) không quyết việc bỏ quét; lối chạy quét vẫn sống, cost_if_wrong tự nhận có thể sót tổ hợp bộ lọc. Cùng mẫu [data-api-test-khong-troi-theo-gio#F1] [data-api-test-khong-troi-theo-gio#F2]. | Người duyệt tưởng việc bỏ quét có căn cứ luật kho; tổ hợp bộ lọc sót lọt tới người dùng thật vì ship không rào. | Dòng sổ mới supersedes, nguồn chi-nguoi trình ở Cổng Phạm vi, hoặc chạy coverage-scan. | human-gate1: dòng sổ mới supersedes d-7, nguồn chi-nguoi, thành Hỏi-5 trên thẻ; ma trận E2 mở rộng đủ bảy bộ lọc |
| P1 | design | Số nền lệch: design 1.960 tin · 242 dự án · 795 tin n 10–19; ô cơ hội 2.866 · 246 · 833; không định nghĩa «tin giá tốt hiện được». | E9 so loader với câu đếm cùng người viết nên xanh; nếu định nghĩa đúng cho 2.866 thì loader giấu khoảng 900 tin mà không eval nào bắt. | Một định nghĩa duy nhất, giải thích lệch; E9 đối chiếu câu đếm CG7 gốc. | fixed: design §1 khai định nghĩa duy nhất là dem-gia-tot.sql của CG7 và giải thích 2.866 là câu đếm thô lúc mở ô (không lọc loại hình, giá, diện tích, trần 50%); E9 thêm tổng bằng cột tin_gia_tot của câu đếm CG7. Ô cơ hội đã ký không sửa. |
| P1 | evals | Ma trận E2 thiếu loại hình, giá, diện tích, có số kết hợp với dự án. | Chỉ số tham số dự án lệch khi có tham số giá, diện tích: lọc dự án kèm giá trả sai tập hoặc lỗi SQL; E2 vẫn xanh. | Ma trận đủ bảy bộ lọc, ô giá + diện tích + hai dự án, đối chứng lệch chỉ số tham số. | fixed: E2 viết lại ma trận đủ bảy bộ lọc, thêm ô giá + diện tích + hai dự án và đối chứng đỏ (b) đánh lệch chỉ số tham số |
| P1 | contract | Mã dự án trên URL không có trong danh sách lựa chọn (hết tin, thị trường khác) thì không có tên cho chip và chữ trống. | Link lưu cũ hiện «Chưa có căn giá tốt ở » hoặc «undefined»; E5 xanh vì fixture luôn có tên. | Ô mã có thật không có tin, mã thị trường khác; tên từ asset_nodes hoặc «dự án đã chọn»; assert âm có đối chứng dương. | fixed: AC-5 và design §2.1 khai tên lấy từ nút hoặc «ở dự án đã chọn»; E2, E5 thêm hai ô và phép quét «undefined», tên rỗng có đối chứng dương |
| P2 | contract | Không ghi thứ tự lọc dự án với gom; E7 không quét chữ «thước». | Người bán có tin ở hai dự án: gom trước lọc làm mất tin ở dự án B; câu mới dùng «thước» mà E7 xanh. | Ghi thứ tự, fixture người bán hai dự án, E7 quét «thước» kèm đối chứng dương. | fixed: AC-2 và design ghi lọc dự án chạy trước gom; E2 thêm ô người bán hai dự án; E7 quét «thước» trên danh sách, Trang tin, popover, Phương pháp có đối chứng dương |
