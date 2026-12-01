---
schema_version: 1
slug: can-gia-tot-tren-invest
feature: Nhà đầu tư mở cổng Invest và thấy các căn máy chấm «giá tốt» (từ cấp dự án trở xuống), kèm lý do, chỉ số so với thước, dấu «chưa xác minh» hoặc «đã xác minh» và ngày xác minh khi đội đã gọi
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh — «Theo khuyến nghị» 30/11 08:21Z, câu 2 của ROADMAP §3 mục 69 (mốc MS5a: CG7 làm trước MS3, MS4; Cổng Đáng ghi ở LUAT.md của đợt dot0-cam-mau)
decided_at: 2026-11-30T08:21:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: CG7
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng CG7 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt can-gia-tot-0311, mã CG7
Mốc: Nhà đầu tư mở Invest thấy căn giá tốt cấp dự án của S03 và S06, kèm «so với N căn, thấp hơn trung vị X%» và dấu «chưa xác minh» — chưa có ngày.

Nhà đầu tư mở cổng Invest và thấy các căn máy chấm «giá tốt» (từ cấp dự án trở xuống), kèm lý do, chỉ số so với thước, dấu «chưa xác minh» hoặc «đã xác minh» và ngày xác minh khi đội đã gọi

Vì sao: Phiên nghiệm thu people-hien-so-goc 03/11: Mạnh chấm 3, «Không sử dụng được» (PR #282, docs/plan/pham-vi-can-gia-tot-0311.md). Đích cuối của vòng: thông tin đã xác minh cho nhà đầu tư; dựng trên đường đưa tin và người bán lên cloud của TR1.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: nhà đầu tư mở Bán, Cho thuê trên Invest có thấy căn giá tốt cấp dự án của S03 và S06 không, bao nhiêu căn?
- Kết quả nào là SỐNG: [đề xuất, chốt ở Cổng Phạm vi] tổng số trên công tắc «Chỉ căn giá tốt» qua năm thị trường × Bán, Cho thuê trên
  cloud từ 0 lên ≥ 1.500 dòng và bằng câu đếm độc lập (đo 30/11 chỉ đọc: 1.622 dòng từ 2.010 tin; S03 361, S06 1.261)
- Kết quả nào là CHẾT: sau triển khai số trên màn vẫn 0, hay lệch câu đếm độc lập
- Timebox: mốc MS5a dự báo xong 01/12 (`du-bao.json`)
