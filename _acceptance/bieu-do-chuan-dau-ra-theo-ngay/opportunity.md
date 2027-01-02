---
schema_version: 1
slug: bieu-do-chuan-dau-ra-theo-ngay
feature: Người vận hành mở Ops và thấy mỗi nguồn đang thu một đường số thu theo ngày, kèm mức phải có và ngày nào lệch chuẩn nào, để tự biết số đúng hay sai
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-26T13:29:57Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT34
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT34 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` — chưa có trang: mã BT34
Mốc: Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết; khối thu đứng riêng trong bản chép chỉ có thư mục của nó — chưa có ngày.

Người vận hành mở Ops và thấy mỗi nguồn đang thu một đường số thu theo ngày, kèm mức phải có và ngày nào lệch chuẩn nào, để tự biết số đúng hay sai

Vì sao: Mạnh ở phiên nghiệm thu BT21, 26/12 08:13:14: «Tôi nhìn trên ops và có biểu đồ mới dùng được. Mục đích là tôi phải có cảm nhận số đó đúng hay sai diễn biến theo thời gian, nếu chỉ nhìn vào báo cáo này tôi không thể biết đúng hay sai. Đơn giản Đọc số thì nhìn theo số.» 08:16:14: «BT21 quyết: lặp thêm».

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: đã đạt «Trên Ops máy thu: số nguồn đang thu có đường số theo ngày kèm mức phải có từ 0 lên mọi nguồn đang thu; mỗi điểm trùng dòng C2 lưu của ngày ấy; ngày không có số hiện là trống, không vẽ thành 0; ngày lệch có dấu và tên chuẩn; Mạnh nhìn bản mẫu ở Cổng Phạm vi» chưa?
- Kết quả nào là SỐNG: Trên Ops máy thu: số nguồn đang thu có đường số theo ngày kèm mức phải có từ 0 lên mọi nguồn đang thu; mỗi điểm trùng dòng C2 lưu của ngày ấy; ngày không có số hiện là trống, không vẽ thành 0; ngày lệch có dấu và tên chuẩn; Mạnh nhìn bản mẫu ở Cổng Phạm vi
- Kết quả nào là CHẾT: chưa đạt «Trên Ops máy thu: số nguồn đang thu có đường số theo ngày kèm mức phải có từ 0 lên mọi nguồn đang thu; mỗi điểm trùng dòng C2 lưu của ngày ấy; ngày không có số hiện là trống, không vẽ thành 0; ngày lệch có dấu và tên chuẩn; Mạnh nhìn bản mẫu ở Cổng Phạm vi» khi hết timebox
- Timebox: 10/01/2027
- Kết quả phiên nghiệm thu: `release`, Mạnh, 2027-01-02T02:04:46Z. Ngưỡng SỐNG: 7/7 nguồn đang thu có hình theo ngày kèm mức; 406 điểm trên Ops máy thu và 278 điểm trên Ops máy chủ trùng dòng đã lưu, lệch 0. Mạnh: «tự biết số đúng hay sai», dùng khi «xem số thu mỗi sáng». Chi tiết ở `uat-session.md`.
