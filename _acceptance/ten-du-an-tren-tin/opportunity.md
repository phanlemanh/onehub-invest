---
schema_version: 1
slug: ten-du-an-tren-tin
feature: Nhà đầu tư mở thẻ tin và Trang tin trên Invest và thấy tên dự án của tin, nhãn «Toà · theo tin đăng» thay cho «Block», và tỉnh/thành trên thẻ
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VT0
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VT0 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt audit-truong-tin-3011, mã VT0
Mốc: Nhà đầu tư mở Invest thấy căn giá tốt cấp dự án của S03 và S06, kèm «so với N căn, thấp hơn trung vị X%» và dấu «chưa xác minh» — chưa có ngày.

Nhà đầu tư mở thẻ tin và Trang tin trên Invest và thấy tên dự án của tin, nhãn «Toà · theo tin đăng» thay cho «Block», và tỉnh/thành trên thẻ

Vì sao: Audit 30/11 (L1, L3): cloud đã có dự án cho 10.645 tin mà Invest không hiện ở tin nào; nhãn «Block» là chữ tin đăng (Property.BuildingName), cần phân biệt với «theo danh bạ».

Phạm vi thu nhỏ (giám sát 01/12): phần «tên dự án · phường» trên thẻ và Trang tin đã nằm trong AC-11 của CG7
(`can-gia-tot-tren-invest`, đã ký). VT0 chỉ còn: đổi nhãn «Block» (`app/src/components/listing/offer-body.tsx`) thành
«Toà · theo tin đăng», và hiện tỉnh/thành trên thẻ tin. Dựng trên `main` sau khi CG7 gộp.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên cloud: số tin hiện được có tên dự án trên màn từ 0 lên khớp đếm độc lập qua offer_price_rank cấp dự án + asset_nodes (đo 30/11: 10.645 / 98.693); tin có chữ toà hiện nhãn «Toà» (4.734). Lệnh đo: phụ lục P0, P2 của docs/research/audit-truong-tin-invest-3011.md» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên cloud: số tin hiện được có tên dự án trên màn từ 0 lên khớp đếm độc lập qua offer_price_rank cấp dự án + asset_nodes (đo 30/11: 10.645 / 98.693); tin có chữ toà hiện nhãn «Toà» (4.734). Lệnh đo: phụ lục P0, P2 của docs/research/audit-truong-tin-invest-3011.md
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên cloud: số tin hiện được có tên dự án trên màn từ 0 lên khớp đếm độc lập qua offer_price_rank cấp dự án + asset_nodes (đo 30/11: 10.645 / 98.693); tin có chữ toà hiện nhãn «Toà» (4.734). Lệnh đo: phụ lục P0, P2 của docs/research/audit-truong-tin-invest-3011.md» khi hết timebox
- Timebox: [đề xuất] một vòng T2 (S1→S4) trên M5, mục tiêu trước khi đóng mốc MS5a.
