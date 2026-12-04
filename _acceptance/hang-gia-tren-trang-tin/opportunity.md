---
schema_version: 1
slug: hang-gia-tren-trang-tin
feature: Nhà đầu tư mở Trang tin trên Invest và thấy câu «so với N căn cùng phường/dự án, thấp hơn (cao hơn) trung vị X%» của tin ấy
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HG1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HG1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt audit-truong-tin-3011, mã HG1
Mốc: Nhà đầu tư mở Invest thấy căn giá tốt cấp dự án của S03 và S06, kèm «so với N căn, thấp hơn trung vị X%» và dấu «chưa xác minh» — chưa có ngày.

Nhà đầu tư mở Trang tin trên Invest và thấy câu «so với N căn cùng phường/dự án, thấp hơn (cao hơn) trung vị X%» của tin ấy

Vì sao: Audit 30/11 (L2): hạng giá có cho 100% tin trên cloud, màn không hiện; CG7 chỉ phủ tin giá tốt.

Hai câu chỉ Mạnh chốt (khuyến nghị của máy kèm lối khác và giá):

- **Hỏi-1 — hiện câu hạng giá cho tin nào?** Khuyến nghị: MỌI tin có hạng cấp dự án hoặc phường (98.693 tin trên cloud,
  đo 30/11), dùng chung khối hạng của CG7; nhãn «Giá tốt» vẫn chỉ cho tin đạt luật CG7. Lý do: audit 30/11 (L2) thấy hạng
  giá có cho 100% tin mà màn không hiện; người mua cần mốc so cả khi tin không rẻ. Lối khác: chỉ tin giá tốt — rẻ hơn
  nhưng gần như trùng CG7 (CG7 đã hiện dòng lý do cho tin giá tốt), HG1 khi đó gần như không thêm gì.
- **Hỏi-2 — tin cao hơn trung vị có hiện «cao hơn X%» không?** Khuyến nghị: CÓ, chữ trung tính (không màu cảnh báo),
  cùng dòng «So với N căn ở <dự án> · cao hơn trung vị X%». Lý do: im lặng ở tin đắt làm người đọc tưởng tin không có số;
  nói thẳng giúp so giá. Lối khác: chỉ hiện khi thấp hơn — tránh làm người đăng phật ý, đổi lại người mua mất mốc so.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên cloud: số tin hiện được có câu hạng giá trên Trang tin từ 0 lên khớp đếm offer_price_rank theo chính sách hiện chốt ở Cổng Phạm vi (đo 30/11: 98.693 tin có hạng); N và X% khớp bảng hạng. Lệnh đo: phụ lục P2 của docs/research/audit-truong-tin-invest-3011.md» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên cloud: số tin hiện được có câu hạng giá trên Trang tin từ 0 lên khớp đếm offer_price_rank theo chính sách hiện chốt ở Cổng Phạm vi (đo 30/11: 98.693 tin có hạng); N và X% khớp bảng hạng. Lệnh đo: phụ lục P2 của docs/research/audit-truong-tin-invest-3011.md
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên cloud: số tin hiện được có câu hạng giá trên Trang tin từ 0 lên khớp đếm offer_price_rank theo chính sách hiện chốt ở Cổng Phạm vi (đo 30/11: 98.693 tin có hạng); N và X% khớp bảng hạng. Lệnh đo: phụ lục P2 của docs/research/audit-truong-tin-invest-3011.md» khi hết timebox
- Timebox: [đề xuất] một vòng T2 (S1→S4) trên M5, dựng trên nhánh CG7 tới khi CG7 gộp.
