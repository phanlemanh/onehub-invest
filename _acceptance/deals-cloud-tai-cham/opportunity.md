---
schema_version: 1
slug: deals-cloud-tai-cham
feature: Người vận hành mở trang Căn giá tốt trên cloud và thấy danh sách trong vài giây thay vì 60–100 giây
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: CG19
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng CG19 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/sau-soat-nguon-2011.md#571f282c4201f107330fa3a28e4f7de283ad776f` — chưa có trang: mã CG19
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Người vận hành mở trang Căn giá tốt trên cloud và thấy danh sách trong vài giây thay vì 60–100 giây

Vì sao: Sau khi bảng offer_price_rank lên cloud (20/11) trang có số thật — Bán 7.636, Cho thuê 9.912 — nhưng tải 60–100 giây.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên cloud: thời gian mở trang Căn giá tốt, đo ba lần, từ 60–100 giây (đo 20/11) xuống dưới ngưỡng chốt ở S1 sau khi đo EXPLAIN chỉ đọc; số căn trên trang không đổi so với trước; index trên cloud chỉ áp khi có lời riêng của Mạnh» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên cloud: thời gian mở trang Căn giá tốt, đo ba lần, từ 60–100 giây (đo 20/11) xuống dưới ngưỡng chốt ở S1 sau khi đo EXPLAIN chỉ đọc; số căn trên trang không đổi so với trước; index trên cloud chỉ áp khi có lời riêng của Mạnh
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên cloud: thời gian mở trang Căn giá tốt, đo ba lần, từ 60–100 giây (đo 20/11) xuống dưới ngưỡng chốt ở S1 sau khi đo EXPLAIN chỉ đọc; số căn trên trang không đổi so với trước; index trên cloud chỉ áp khi có lời riêng của Mạnh» khi hết timebox
- Timebox: …
