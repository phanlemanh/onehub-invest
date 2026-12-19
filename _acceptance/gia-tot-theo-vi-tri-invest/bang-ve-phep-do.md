# CG14 gia-tot-theo-vi-tri-invest — bảng vế hợp đồng × phép đo

Lập sau lượt tự soát context sạch cuối S3 (05/12). Mỗi dòng là một vế kiểm được của hợp đồng hay của `expected` trong `evals.yaml`.
Ca test trong `app/tests/gia-tot-theo-vi-tri-invest.test.tsx` (lệnh `cg14_app`) mang tiền tố «CG14-AC-<n> »; probe ở `probes/`.
Đột biến đều là bản sao tệp nguồn ghi vào `app/tests/_cg14-mut/`, tự xoá sau ca.

| AC | Vế | Eval | Ca / probe | Đối chứng đỏ |
|---|---|---|---|---|
| AC-1 | đúng nút có tin giá tốt của thị trường × loại tin; sắp theo tên; n trước gom | E1 | danh sách lựa chọn: đúng nút … | — (E9 trên dữ liệu thật) |
| AC-1 | nút không tên không vào danh sách | E1 | nút không tên không vào danh sách | đột biến: bỏ điều kiện tên nút |
| AC-1 | props gửi xuống trình duyệt mang đúng hai lựa chọn; mô tả «{N} căn giá tốt» | E1 | lựa chọn «Dự án» gửi xuống trình duyệt | — |
| AC-1 | tắt công tắc: trường «Dự án» không có (props rỗng, thanh lọc không có trường, không chip) | E1, E4 | lựa chọn «Dự án» gửi xuống…; chế độ giá tốt có chip…; chế độ thường không có chip | — |
| AC-2 | một, nhiều, mã lạ, mã không tin, thị trường khác; công tắc = tổng = số dòng | E2 | chọn một, nhiều, mã lạ… | đột biến: bỏ điều kiện dự án; câu đếm công tắc thiếu điều kiện |
| AC-2 | bảy bộ lọc với dự án; ô giá + diện tích + hai dự án | E2 | bảy bộ lọc kết hợp… | đột biến: lệch chỉ số tham số dự án |
| AC-2 | người bán ở hai dự án; gom trong dự án | E2 | gom: người bán có tin ở hai dự án… | tương đương (khoá gom chứa `h.nut`) — ghi ở ca |
| AC-2 | đổi dự án về trang 1; mã không phải số nguyên dương bỏ qua | E2 | đổi dự án thì về trang 1…; đọc project… | — |
| AC-3 | «Giá tốt nhất» và từng kiểu sắp trong tập đã lọc | E3 | thứ tự trong tập đã lọc… | — |
| AC-3 | cùng mức thì mã tăng dần (mã nhỏ cũ hơn); giá khác giá/m² | E3 | cùng mức thì mã tăng dần… | đột biến: đảo chiều mức |
| AC-4 | chế độ thường có `project` = không có: thứ tự, tổng, công tắc, Badge (danh sách viết tay) | E4 | chế độ thường có project bằng y hệt… | đột biến: áp điều kiện dự án ở chế độ thường |
| AC-4 | bật lại giá tốt thì lọc áp lại | E4 | tắt rồi bật lại…; chế độ thường vẫn đọc project…; đổi chip khác… | — |
| AC-5 | tiêu đề trống theo một, nhiều, mã lạ, nút không tên; tên nút ngoài danh sách | E5 | dự án rỗng sau lọc…; tiêu đề trống…; tên nút cho mã ngoài danh sách | đối chứng: câu dò bắt chuỗi hỏng |
| AC-5 | dự án có tin không có chữ trống; nút «Xem mọi dự án» bỏ `project`, giữ bộ lọc khác | E5 | đối chứng: câu dò bắt chuỗi hỏng; … | — |
| AC-5 | URL `project=<mã toà>` không dò ra tên nút khác loại | E5 | tên nút cho mã ngoài danh sách | — |
| AC-5 | thị trường không có căn giá tốt giữ trống CG7 | E5 | thị trường không có căn giá tốt… | — |
| AC-6 | mức theo n, biên 9/10/19/20/49/50 | E6 | mức độ tin cậy theo n… | đột biến: dời ngưỡng 50 → 51 |
| AC-6 | thẻ (giá tốt, thường) và Trang tin có đúng dòng; tin không giá tốt không có vế; chữ trung tính | E6 | thẻ và Trang tin: dòng lý do… | — |
| AC-6 | lời giải thích «Giá tốt» và Phương pháp `#gia-tot` | E6 | lời giải thích «Giá tốt»… | — |
| AC-7 | Bán, Cho thuê (thường, giá tốt, có dự án), Trang tin, props và dữ liệu: không SĐT, băm, tài khoản, tên nguồn thử, `run_id`, `S0x`, «thước» | E7 | Bán, Cho thuê, Trang tin và dữ liệu gửi xuống… | đối chứng dương: giá trị dò có trong DB lượt |
| AC-8 | 390 px tối, 1280 px sáng | E8 | ui-check lượt chấm | — |
| AC-9 | tập nút hai chiều, n, số dòng sau gom, tổng so CG7 | E9 | `do-may-thu.mts` | xoá tên một nút; nguyên văn bỏ điều kiện tên |
| AC-9 | mức độ tin cậy trên mọi dòng loader khớp n của dòng hạng (đọc độc lập) | E9 | `do-may-thu.mts` (lật hết trang mỗi dự án) | dời mọi ngưỡng +1: lệch = số dòng biên |
| AC-10 | ≥ 200 dự án trên cloud, lệch 0 | E10 | `do-cloud.mjs` (not-run tới khi triển khai) | — |
| AC-11 | typecheck, lint, design gate bốn tệp (gồm tấm lọc di động), sàn thiết kế, từ vựng | E11–E14 | `app`, `cg14_gate`, `floor`, `cg14_tu_vung` | E14: bản CONTEXT.md bỏ nghĩa mới |
