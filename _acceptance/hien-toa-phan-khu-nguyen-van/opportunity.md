---
schema_version: 1
slug: hien-toa-phan-khu-nguyen-van
feature: Nhà đầu tư mở một tin căn hộ mà toà hoặc phân khu chưa đối chiếu được với Danh bạ và thấy tên toà, phân khu đúng như bài viết kèm nhãn «theo tin đăng, chưa đối chiếu», thay cho «chưa biết»
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-02T08:31:39Z     # ISO UTC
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

Số nền đo 02/12 trên bản chép DB máy thu ở M5 (dữ liệu tới 28/11, giao dịch chỉ đọc; `discovery/do-nen-m5.json`): 9.006 tin căn
hộ S03; 4.906 tin đã gắn nút Danh bạ (54,5%: toà 3.337, phân khu hoặc cụm 1.569). Trong 4.100 tin chưa gắn nút, 1.508 tin có
toà do đọc gộp ghi; 1.567 tin có toà hoặc phân khu đạt đủ ba điều kiện hiện nguyên văn (căn cứ là chữ bài, câu trích có thật
trong bài, chữ toà hoặc phân khu nằm trong câu trích). Trần lý thuyết sau hàng: 6.473 / 9.006 = 71,9%.

- Câu hỏi phép đo trả lời: trên dữ liệu máy thu, trang tin hiện toà hoặc phân khu cho thêm bao nhiêu tin S03 căn hộ, và có tin
  nào hiện giá trị không nằm trong câu trích hay lọt vào so sánh giá theo toà không?
- Kết quả nào là SỐNG: ngày 05/12, số tin S03 căn hộ hiện toà hoặc phân khu tăng thêm ≥ 1.000 tin (từ 54,5% lên
  ≥ 65,6% trên mẫu 28/11; đo lại trên dữ liệu ngày đo, báo số trước và sau), VÀ 0 tin hiện giá trị ngoài câu trích (ô cấy thử
  bị chặn), 0 tin nguyên văn vào nhóm so giá theo toà hay tạo liên kết nút, 0 tin đã gắn nút mang nhãn «theo tin đăng».
- Kết quả nào là CHẾT: tăng dưới 500 tin, HOẶC có dù một tin vi phạm một trong ba điều «0 tin» ở trên.
  Giữa hai ngưỡng thì iterate (soi vì sao ô đọc gộp không đạt điều kiện).
- Timebox: 2026-12-05 (mốc MS5a).

## Quyết định Cổng Đáng

Mạnh gõ nguyên văn «PL37: build» trong phiên P3 lúc 2026-12-02T08:31:39Z. Ngưỡng đề xuất ở mục trên thành ngưỡng chốt.
