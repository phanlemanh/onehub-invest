---
schema_version: 1
slug: gan-tin-len-cloud
feature: Tin trên cloud mang dự án, toà, căn đã phân xử ở máy thu (UniversalPropertyId / UniversalPropertySubId), ghép được với danh bạ bằng UPI theo RESO DD 2.1
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-01T08:01:29Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VT1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VT1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/audit-truong-tin-3011.md#482ecb06f1ee3f22e0020f7ffe09b7db86226e1c` — chưa có trang: mã VT1
Mốc: Nhà đầu tư mở Invest thấy căn giá tốt cấp dự án của S03 và S06, kèm «so với N căn, thấp hơn trung vị X%» và dấu «chưa xác minh» — chưa có ngày.

Tin trên cloud mang dự án, toà, căn đã phân xử ở máy thu (UniversalPropertyId / UniversalPropertySubId), ghép được với danh bạ bằng UPI theo RESO DD 2.1

Vì sao: Audit 30/11 (L4, mục 3d): bảng gắn offer_* chỉ ở máy thu, nên Invest không phân biệt được tin đã đối chiếu với danh bạ và tin chỉ có chữ; PL37 cần biết điều này.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Số tin trên cloud có toà, phân khu, căn theo danh bạ khớp máy thu (đo máy thu 30/11: 1.278 toà · 349 phân khu · 33 căn, +1.086 tin có dự án); cấy tên nguồn thật vào một dòng thì bộ soát đỏ; không field_assertions thô hay view gắn nào lên cloud. Lệnh đo: phụ lục P5 của docs/research/audit-truong-tin-invest-3011.md trên hai phía» chưa?
- Kết quả nào là SỐNG: [đề xuất] Số tin trên cloud có toà, phân khu, căn theo danh bạ khớp máy thu (đo máy thu 30/11: 1.278 toà · 349 phân khu · 33 căn, +1.086 tin có dự án); cấy tên nguồn thật vào một dòng thì bộ soát đỏ; không field_assertions thô hay view gắn nào lên cloud. Lệnh đo: phụ lục P5 của docs/research/audit-truong-tin-invest-3011.md trên hai phía
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Số tin trên cloud có toà, phân khu, căn theo danh bạ khớp máy thu (đo máy thu 30/11: 1.278 toà · 349 phân khu · 33 căn, +1.086 tin có dự án); cấy tên nguồn thật vào một dòng thì bộ soát đỏ; không field_assertions thô hay view gắn nào lên cloud. Lệnh đo: phụ lục P5 của docs/research/audit-truong-tin-invest-3011.md trên hai phía» khi hết timebox
- Timebox: …
