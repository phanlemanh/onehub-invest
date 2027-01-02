---
schema_version: 1
slug: ops-cloud-nhan-nguon-bang-ma
feature: Người vận hành mở ba trang Nguồn, Thu thập, Chất lượng của Ops trên cloud và chỉ thấy mã nguồn kèm vai trò, không còn tên nguồn thật ở chữ hay trong DOM
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2027-01-02T12:32:37Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: TV19
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng TV19 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/sau-soat-nguon-2011.md#8f38e6ef2f8b8dd1fe5d65c45b7661b03d08fd9a` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Quyền dùng của nguồn một chỗ: đổi quyền một nguồn ở sổ nguồn thì cổng, API và đường cloud theo, không sửa mã — 14/01/2027.

Người vận hành mở ba trang Nguồn, Thu thập, Chất lượng của Ops trên cloud và chỉ thấy mã nguồn kèm vai trò, không còn tên nguồn thật ở chữ hay trong DOM

Vì sao: Soát 20/11, phát hiện L10: trang Nguồn trên cloud còn chữ tên thật ở mô tả và tiêu đề khung; trang Thu thập và Chất lượng còn id cột mang tên nguồn lọt ra DOM.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Test quét HTML của ba trang ở chế độ cloud bằng danh sách che của sổ nguồn: 0 chỗ có tên nguồn thật, kể cả id cột và khoá chuỗi biểu đồ; cấy lại một nhãn cũ thì test đỏ; trang Nguồn của máy thu vẫn hiện tên thật theo luật 6» chưa?
- Kết quả nào là SỐNG: [đề xuất] Test quét HTML của ba trang ở chế độ cloud bằng danh sách che của sổ nguồn: 0 chỗ có tên nguồn thật, kể cả id cột và khoá chuỗi biểu đồ; cấy lại một nhãn cũ thì test đỏ; trang Nguồn của máy thu vẫn hiện tên thật theo luật 6
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Test quét HTML của ba trang ở chế độ cloud bằng danh sách che của sổ nguồn: 0 chỗ có tên nguồn thật, kể cả id cột và khoá chuỗi biểu đồ; cấy lại một nhãn cũ thì test đỏ; trang Nguồn của máy thu vẫn hiện tên thật theo luật 6» khi hết timebox
- Timebox: [đề xuất] 2027-01-14 (mốc Quyền dùng của nguồn một chỗ: đổi quyền một nguồn ở sổ nguồn thì cổng, API và đường cloud theo, không sửa mã)
