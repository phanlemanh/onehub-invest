---
schema_version: 1
slug: hien-toa-phan-khu-nguyen-van
feature: Nhà đầu tư mở một tin căn hộ mà toà hoặc phân khu chưa đối chiếu được với Danh bạ và thấy tên toà, phân khu đúng như bài viết kèm nhãn «theo tin đăng, chưa đối chiếu», thay cho «chưa biết»
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PL37
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PL37 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/phe-duyet-may-2411.md#8e9415ce24a21a0e3cb0af93d718840eae1da278` — chưa có trang: mã PL37
Mốc: Nhà đầu tư mở Invest thấy căn giá tốt cấp dự án của S03 và S06, kèm «so với N căn, thấp hơn trung vị X%» và dấu «chưa xác minh» — 05/12/2026.

Nhà đầu tư mở một tin căn hộ mà toà hoặc phân khu chưa đối chiếu được với Danh bạ và thấy tên toà, phân khu đúng như bài viết kèm nhãn «theo tin đăng, chưa đối chiếu», thay cho «chưa biết»

Vì sao: Mục 63 quyết định 2 (sửa hành vi dưới ngưỡng nhóm A của F3 cho riêng ô toà, phân khu). Đo 24/11: 40% bài nhãn có toà mà tin trống ô toà; Danh bạ mới có danh sách toà ở khoảng 28 dự án, phân khu trên 344 dự án. Đọc gộp so với nhãn: toà đúng 78/95, và model ghi toà ở 27 bài người ghi «không nêu» — vì vậy chỉ hiện khi chữ toà nằm trong câu trích (kiểm trích ở agent/src/enrich/doc-gop-s03/doc.ts).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên dữ liệu máy thu: số tin S03 đang hiển thị có toà hoặc phân khu trên trang tin tăng từ số tin đã gắn được nút lên thêm số tin có chữ toà đọc từ bài, báo số trước và sau; giá trị nguyên văn chỉ lấy từ ô đọc gộp có căn cứ là chữ bài, câu trích có thật trong bài và chữ toà hoặc phân khu nằm ngay trong câu trích; cấy một ô có trích thật mà giá trị khác câu trích thì không hiện; tin mang giá trị nguyên văn không vào nhóm so sánh giá theo toà và không tạo liên kết nút; tin đã gắn nút hiện tên Danh bạ, không hiện nhãn; nhãn mới có trong CONTEXT.md; chữ trên cổng không mang tên nguồn» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên dữ liệu máy thu: số tin S03 đang hiển thị có toà hoặc phân khu trên trang tin tăng từ số tin đã gắn được nút lên thêm số tin có chữ toà đọc từ bài, báo số trước và sau; giá trị nguyên văn chỉ lấy từ ô đọc gộp có căn cứ là chữ bài, câu trích có thật trong bài và chữ toà hoặc phân khu nằm ngay trong câu trích; cấy một ô có trích thật mà giá trị khác câu trích thì không hiện; tin mang giá trị nguyên văn không vào nhóm so sánh giá theo toà và không tạo liên kết nút; tin đã gắn nút hiện tên Danh bạ, không hiện nhãn; nhãn mới có trong CONTEXT.md; chữ trên cổng không mang tên nguồn
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên dữ liệu máy thu: số tin S03 đang hiển thị có toà hoặc phân khu trên trang tin tăng từ số tin đã gắn được nút lên thêm số tin có chữ toà đọc từ bài, báo số trước và sau; giá trị nguyên văn chỉ lấy từ ô đọc gộp có căn cứ là chữ bài, câu trích có thật trong bài và chữ toà hoặc phân khu nằm ngay trong câu trích; cấy một ô có trích thật mà giá trị khác câu trích thì không hiện; tin mang giá trị nguyên văn không vào nhóm so sánh giá theo toà và không tạo liên kết nút; tin đã gắn nút hiện tên Danh bạ, không hiện nhãn; nhãn mới có trong CONTEXT.md; chữ trên cổng không mang tên nguồn» khi hết timebox
- Timebox: [đề xuất] 2026-12-05 (mốc Nhà đầu tư mở Invest thấy căn giá tốt cấp dự án của S03 và S06, kèm «so với N căn, thấp hơn trung vị X%» và dấu «chưa xác minh»)
