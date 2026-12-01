---
schema_version: 1
slug: gia-tot-cap-toa
feature: Người vận hành thấy tin gắn được toà xếp hạng trong nhóm toà × loại (× số phòng ngủ) và lọc được theo dải tầng; toà chưa đủ căn thì tin lùi về phân khu, dự án và dòng ghi lý do lùi
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-01T19:00:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: CG11
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng CG11 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/can-gia-tot-vi-tri.md#91238b9784bb1f1d04077cdf336a49f81184726f` — chưa có trang: trang đợt can-gia-tot-vi-tri-0911
Mốc: Tin căn hộ S03 gắn toà của danh bạ và có hạng cấp toà, lọc được theo tầng — chưa có ngày.

Người vận hành thấy tin gắn được toà xếp hạng trong nhóm toà × loại (× số phòng ngủ) và lọc được theo dải tầng; toà chưa đủ căn thì tin lùi về phân khu, dự án và dòng ghi lý do lùi

Vì sao: Phân tích 09/11: S03 dày theo toà (525/884 tin bán nằm trong nhóm phường + toà từ 10) nhưng gần như không chung phường với S06; nhóm toà là chỗ «giá tốt» đo chênh giữa các căn tương đương.

## Ngưỡng chết / ngưỡng UAT

(Đề xuất của máy theo đích MS3 Mạnh chốt 30/11 câu 3 = (A) và mỏ neo 09/11; người ký Cổng Đáng sửa ô nào nghĩ khác.)

- Câu hỏi phép đo trả lời: hạng cấp toà/phân khu có phủ đủ tin S03 căn hộ đã gắn toà hay phân khu, và nhãn «Giá tốt» cấp toà có
  đúng mắt người không?
- Kết quả nào là SỐNG: trên DB máy thu sau áp, ô «Có hạng cấp toà» (tin S03 căn hộ gắn toà hoặc phân khu có hạng toà/phân khu)
  ≥ 50% ô 1 (tin S03 căn hộ gắn toà hoặc phân khu), đo bằng câu của `600_data_flow.sql`; và Mạnh mở 10 tin nhãn cấp toà, ≤ 3 sai
  rõ.
- Kết quả nào là CHẾT: ô 2 < 30% ô 1 sau áp (nhóm toà quá mỏng — xem lại ngưỡng 10 phiếu hay chờ thêm tin), hoặc ≥ 5/10 nhãn
  sai rõ (định nghĩa nhóm toà không đo đúng căn tương đương).
- Timebox: một vòng feature-loop (tối đa 3 lượt chấm); số đo sau áp trong ngày áp.
