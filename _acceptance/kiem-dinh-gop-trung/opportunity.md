---
schema_version: 1
slug: kiem-dinh-gop-trung
feature: Mỗi tuần Haiku gom mù một mẫu bản chữ S03, kết quả so với khoá gom đang chạy; tỉ lệ gộp nhầm, tách nhầm kèm cận Wilson hiện trên Ops, cặp lệch lên thẻ duyệt
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-02T03:34:30Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GT4
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GT4 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/dinh-vi-gom-tin-s03.md#b77428029e34624bf732a2bb51a21f1ef40976b6` · `onehub-invest-tri-thuc:wiki/chu-de/gom-tach-gop-tin-s03.md#e155973f65b396dce340affaafc41eb2962b0c02` · `onehub-invest-tri-thuc:wiki/chu-de/mo-hinh-pipeline-mot-can-nha.md#ab7adc9c9461ebc62192c4f0fb261985a20f0907` — chưa có trang: trang đợt gom-tach-gop-0511
Mốc: Một căn là một dòng: bài đăng lại và đổi giá của cùng người bán không thành dòng mới trên Căn giá tốt — 10/12/2026.

Mỗi tuần Haiku gom mù một mẫu bản chữ S03, kết quả so với khoá gom đang chạy; tỉ lệ gộp nhầm, tách nhầm kèm cận Wilson hiện trên Ops, cặp lệch lên thẻ duyệt

Vì sao: Audit 09–10/11 đã đo: gộp nhầm 25% [17–35%] ở tin nhiều bản chữ, tách nhầm 2–4%; Haiku gom mù 200 bản chữ gộp đúng 98% [88–100%], bắt 9/9 ca gộp nhầm thật của luật. Mạnh chốt 10/11 (ROADMAP §3 mục 41): Haiku đề xuất gom trên đường ống và gom mù mỗi tuần làm thước; Opus, Sonnet chỉ làm thước ngoài đường ống.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: đã đạt «Thước nền 120 nhãn audit 09–10/11 (80 tin nhiều bản chữ, 40 cặp tách; nhãn ở kho riêng, kho chỉ giữ băm và số đếm) cho ra lại số gộp nhầm, tách nhầm của audit; lượt tuần chạy trong trần tiền đã chốt ở Cổng Phạm vi và ghi sổ cuộc gọi; cặp lệch thành thẻ mang hai bản chữ; không ghi gì vào tin (luật 7)» chưa?
- Kết quả nào là SỐNG: Thước nền 120 nhãn audit 09–10/11 (80 tin nhiều bản chữ, 40 cặp tách; nhãn ở kho riêng, kho chỉ giữ băm và số đếm) cho ra lại số gộp nhầm, tách nhầm của audit; lượt tuần chạy trong trần tiền đã chốt ở Cổng Phạm vi và ghi sổ cuộc gọi; cặp lệch thành thẻ mang hai bản chữ; không ghi gì vào tin (luật 7)
- Kết quả nào là CHẾT: chưa đạt «Thước nền 120 nhãn audit 09–10/11 (80 tin nhiều bản chữ, 40 cặp tách; nhãn ở kho riêng, kho chỉ giữ băm và số đếm) cho ra lại số gộp nhầm, tách nhầm của audit; lượt tuần chạy trong trần tiền đã chốt ở Cổng Phạm vi và ghi sổ cuộc gọi; cặp lệch thành thẻ mang hai bản chữ; không ghi gì vào tin (luật 7)» khi hết timebox
- Timebox: 2026-12-10 (mốc Một căn là một dòng: bài đăng lại và đổi giá của cùng người bán không thành dòng mới trên Căn giá tốt)

## Quyết định Cổng Đáng

Mạnh gõ ở phiên GS (GS ghi «khoảng 03:40Z»; máy nhận lúc 03:34Z) 02/12, GS chuyển nguyên văn: «Cổng Đáng: CG14 build · CG12 build · AC1 build vòng 1 · GC3 build · GT4 build».
Ngưỡng trên là ngưỡng chốt, sửa theo lời Mạnh ở Cổng Phạm vi (Hỏi-1: nhãn ở kho riêng, kho chỉ giữ băm).
