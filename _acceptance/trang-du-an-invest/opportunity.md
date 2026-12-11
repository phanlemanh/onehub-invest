---
schema_version: 1
slug: trang-du-an-invest
feature: Người xem mở trang một dự án trên Invest và thấy tên, quy mô, chủ đầu tư, pháp lý, huy hiệu trạng thái, toà, giá chủ đầu tư, quỹ căn và tin đang rao
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-05T00:43:57Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: DA13
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng DA13 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/danh-ba-du-an.md#cc5a831db25ee1071ba8fee913a250b558c97b07` — chưa có trang: trang đợt danh-ba-du-an-0811
Mốc: Trang dự án trên Invest có thông tin nguồn — 14/12/2026.

Người xem mở trang một dự án trên Invest và thấy tên, quy mô, chủ đầu tư, pháp lý, huy hiệu trạng thái, toà, giá chủ đầu tư, quỹ căn và tin đang rao

Vì sao: Mạnh 08/11: thông tin dự án công khai; dự án hiện trên Invest khi có nguồn danh mục hoặc người duyệt, có xã/phường, có tin hoặc quỹ căn.

## Ngưỡng chết / ngưỡng UAT

Mọi dòng `[đề xuất]` dưới đây là đề xuất của máy (P1, 05/12); Mạnh gõ «DA13: build» ở Cổng Đáng 05/12, nhận ngưỡng và timebox như ghi.

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Chỉ dự án đạt tiêu chí mục 39 mở được trang, dự án không đạt trả 404; số tin đang rao khớp đếm SQL; không có tên nguồn trong HTML; slug mới có trong CONTEXT; tiêu chí hiển thị tính ngay trong hồ sơ dự án công khai của DA13 (Hỏi-3; DA20 về sau thay phần tiêu chí)» chưa?
- Kết quả nào là SỐNG: [đề xuất] Chỉ dự án đạt tiêu chí mục 39 mở được trang, dự án không đạt trả 404; số tin đang rao khớp đếm SQL; không có tên nguồn trong HTML; slug mới có trong CONTEXT; tiêu chí hiển thị tính ngay trong hồ sơ dự án công khai của DA13 (Hỏi-3; DA20 về sau thay phần tiêu chí)
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Chỉ dự án đạt tiêu chí mục 39 mở được trang, dự án không đạt trả 404; số tin đang rao khớp đếm SQL; không có tên nguồn trong HTML; slug mới có trong CONTEXT; tiêu chí hiển thị tính ngay trong hồ sơ dự án công khai của DA13 (Hỏi-3; DA20 về sau thay phần tiêu chí)» khi hết timebox
- Timebox: [đề xuất] 2026-12-14 (mốc Trang dự án trên Invest có thông tin nguồn)
