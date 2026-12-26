---
schema_version: 1
slug: chuan-dau-ra-cua-nguon
feature: "Lệnh kiểm chuẩn đầu ra in cho từng nguồn đang thu bốn ô đạt hay không: đúng khuôn theo hợp đồng thu, tươi trong hạn, đủ so với vũ trụ đã khai, trong nhịp và trần đã duyệt; ngưỡng đọc từ sổ nguồn"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-24T02:19:50Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT21
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT21 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết; khối thu đứng riêng trong bản chép chỉ có thư mục của nó — chưa có ngày.

Lệnh kiểm chuẩn đầu ra in cho từng nguồn đang thu bốn ô đạt hay không: đúng khuôn theo hợp đồng thu, tươi trong hạn, đủ so với vũ trụ đã khai, trong nhịp và trần đã duyệt; ngưỡng đọc từ sổ nguồn

Vì sao: Mạnh nêu 15/12: tự lập lịch thu «với tiêu chuẩn đầu ra đã xác định». Hôm nay chỉ có chuẩn «tươi» là có lệnh kiểm; «đúng khuôn» và «đủ» chưa có.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: đã đạt «Trên máy thu: mỗi nguồn đang thu có đủ bốn ô; cấy một nguồn lệch từng chuẩn thì lệnh đỏ kèm tên chuẩn; đầu ra chỉ mang mã S0x; số nguồn có đủ bốn ô từ 0 lên mọi nguồn đang thu» chưa?
- Kết quả nào là SỐNG: Trên máy thu: mỗi nguồn đang thu có đủ bốn ô; cấy một nguồn lệch từng chuẩn thì lệnh đỏ kèm tên chuẩn; đầu ra chỉ mang mã S0x; số nguồn có đủ bốn ô từ 0 lên mọi nguồn đang thu
- Kết quả nào là CHẾT: chưa đạt «Trên máy thu: mỗi nguồn đang thu có đủ bốn ô; cấy một nguồn lệch từng chuẩn thì lệnh đỏ kèm tên chuẩn; đầu ra chỉ mang mã S0x; số nguồn có đủ bốn ô từ 0 lên mọi nguồn đang thu» khi hết timebox
- Timebox: hết ngày 27/12/2026 (giờ VN)
- Chốt: Mạnh, 2026-12-26T00:02:00Z, nguyên văn «BT21 ngưỡng: giữ nguyên văn; thời hạn: 27/12/2026; chốt hay sửa: chốt». Chữ ngưỡng viết khi mở ô, trước khi có mã, và không đổi chữ nào. Số đo thật trên máy thu (2026-12-25T21:13:10Z) có TRƯỚC lời chốt này; số tổng đã trình Mạnh trong tin mời chốt.
- Kết quả phiên nghiệm thu: `iterate`, Mạnh, 2026-12-26T01:16:14Z. Ngưỡng SỐNG (7/7 nguồn đủ bốn ô), nhưng bảng chữ chưa dùng được: Mạnh cần biểu đồ theo thời gian trên Ops để biết số đúng hay sai. Chi tiết ở `uat-session.md`.
