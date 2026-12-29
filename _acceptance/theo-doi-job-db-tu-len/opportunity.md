---
schema_version: 1
slug: theo-doi-job-db-tu-len
feature: Job tự bật lại DB sau khi máy thu khởi động mà hỏng thì kho cảnh báo riêng tư có đúng một issue; job nền mới có dấu vết trong kho mà chưa xếp vào bảng theo dõi thì test đỏ
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT82
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT82 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` — chưa có trang: mã HT82
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Job tự bật lại DB sau khi máy thu khởi động mà hỏng thì kho cảnh báo riêng tư có đúng một issue; job nền mới có dấu vết trong kho mà chưa xếp vào bảng theo dõi thì test đỏ

Vì sao: Kiểm sau khi áp VH5 22/12: tác vụ của HT73 cài sau bản chụp nhãn 21/12 nên không ai theo dõi nó. Đo thêm: job chỉ chạy một lượt mỗi lần khởi động thì trước và sau khởi động lại số lượt đều là 1, bộ đẩy có thể không thấy lượt hỏng.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trạng thái cũ ghi job đã chạy 1 lượt mã 0, máy khởi động lại, job chạy 1 lượt mã 1: mở đúng một issue, kể cả khi bộ đẩy không thấy lúc job đang chạy; bỏ một nhãn có trong plist hay bộ cài khỏi bảng thì test đỏ và nêu tệp; lượt khô trên máy thu đọc đủ mọi job của bảng, 0 nhãn lạ, 0 issue gửi» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trạng thái cũ ghi job đã chạy 1 lượt mã 0, máy khởi động lại, job chạy 1 lượt mã 1: mở đúng một issue, kể cả khi bộ đẩy không thấy lúc job đang chạy; bỏ một nhãn có trong plist hay bộ cài khỏi bảng thì test đỏ và nêu tệp; lượt khô trên máy thu đọc đủ mọi job của bảng, 0 nhãn lạ, 0 issue gửi
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trạng thái cũ ghi job đã chạy 1 lượt mã 0, máy khởi động lại, job chạy 1 lượt mã 1: mở đúng một issue, kể cả khi bộ đẩy không thấy lúc job đang chạy; bỏ một nhãn có trong plist hay bộ cài khỏi bảng thì test đỏ và nêu tệp; lượt khô trên máy thu đọc đủ mọi job của bảng, 0 nhãn lạ, 0 issue gửi» khi hết timebox
- Timebox: …
