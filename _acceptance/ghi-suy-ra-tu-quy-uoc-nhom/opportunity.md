---
schema_version: 1
slug: ghi-suy-ra-tu-quy-uoc-nhom
feature: Tin S03 của nhóm có quy ước đã bật nhận dự án, phân khu, toà từ quy ước thành phát biểu suy ra kèm trích quy ước và phiên bản; chữ bài nói khác thì chữ bài thắng; tắt quy ước thì giá trị rút theo
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-02T04:40:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GCQ2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GCQ2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/mo-hinh-pipeline-mot-can-nha.md#ab7adc9c9461ebc62192c4f0fb261985a20f0907` — chưa có trang: trang đợt gan-can-s03-0411
Mốc: Tin căn hộ S03 gắn toà của danh bạ và có hạng cấp toà, lọc được theo tầng — 09/12/2026.

Tin S03 của nhóm có quy ước đã bật nhận dự án, phân khu, toà từ quy ước thành phát biểu suy ra kèm trích quy ước và phiên bản; chữ bài nói khác thì chữ bài thắng; tắt quy ước thì giá trị rút theo

Vì sao: Mạnh chốt 04/11 «Cho ghi suy ra», sửa Q4/H5: 73% tin căn hộ không nêu dự án trong chữ, chỉ phá hoà thì các tin đó không bao giờ có dự án và PL20 không biết gắn vào đâu.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Mỗi nhóm chỉ bật khi quy ước đạt ≥ 95% trên mẫu nhãn GC0 của nhóm đó; 0 ô do quy ước đè giá trị chữ bài; tắt một nhóm thì phát biểu của nhóm đó rút hết, chạy lại ra y nguyên; nhóm chưa bật không đổi một dòng; tin của nhóm chưa bật không được tính bậc B2 (Định vị) từ quy ước» chưa?
- Kết quả nào là SỐNG: [đề xuất] Mỗi nhóm chỉ bật khi quy ước đạt ≥ 95% trên mẫu nhãn GC0 của nhóm đó; 0 ô do quy ước đè giá trị chữ bài; tắt một nhóm thì phát biểu của nhóm đó rút hết, chạy lại ra y nguyên; nhóm chưa bật không đổi một dòng; tin của nhóm chưa bật không được tính bậc B2 (Định vị) từ quy ước
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Mỗi nhóm chỉ bật khi quy ước đạt ≥ 95% trên mẫu nhãn GC0 của nhóm đó; 0 ô do quy ước đè giá trị chữ bài; tắt một nhóm thì phát biểu của nhóm đó rút hết, chạy lại ra y nguyên; nhóm chưa bật không đổi một dòng; tin của nhóm chưa bật không được tính bậc B2 (Định vị) từ quy ước» khi hết timebox
- Timebox: [đề xuất] 2026-12-09 (mốc Tin căn hộ S03 gắn toà của danh bạ và có hạng cấp toà, lọc được theo tầng)
