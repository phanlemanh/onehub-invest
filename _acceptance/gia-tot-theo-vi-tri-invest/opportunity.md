---
schema_version: 1
slug: gia-tot-theo-vi-tri-invest
feature: Nhà đầu tư chọn một vị trí và thông số trên cổng Invest và thấy căn giá tốt đang rao xếp theo hạng, mỗi căn ghi so với bao nhiêu căn cùng nhóm, thấp hơn trung vị bao nhiêu, độ tin và dấu đã xác minh
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-02T03:40:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: CG14
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng CG14 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/can-gia-tot-vi-tri.md#91238b9784bb1f1d04077cdf336a49f81184726f` — chưa có trang: trang đợt can-gia-tot-vi-tri-0911
Mốc: Căn giá tốt theo vị trí và thông số trên Invest: tầng, diện tích suy ra, hướng, view, nội thất, ảnh — 10/12/2026.

Nhà đầu tư chọn một vị trí và thông số trên cổng Invest và thấy căn giá tốt đang rao xếp theo hạng, mỗi căn ghi so với bao nhiêu căn cùng nhóm, thấp hơn trung vị bao nhiêu, độ tin và dấu đã xác minh

Vì sao: Đích cuối của phân tích 09/11: nhà đầu tư ở giai đoạn chọn căn hỏi «ở vị trí X, thông số Y, căn nào giá tốt» và gọi người bán vài căn đầu danh sách.

## Đã có trên Invest (CG7, gộp 30/11) và phần còn trống

CG7 đã giao trên trang Bán, Cho thuê: công tắc «Chỉ căn giá tốt», sắp «Giá tốt nhất», thẻ ghi «So với N căn ở {dự án} · thấp hơn
trung vị X%», dấu «Chưa xác minh», gom tin cùng người bán; HG1 thêm câu so sánh cho mọi tin có hạng trên Trang tin. Phần câu giao
CG14 còn trống (đo bản chép máy thu M5, 02/12, chỉ đọc):

- Chọn vị trí: trang chỉ lọc được theo phường; chưa chọn được dự án. 2.866 tin giá tốt đang hiện nằm ở 246 dự án.
- Độ tin: thẻ có N căn so nhưng chưa nói N đủ hay mỏng; mọi tin giá tốt hiện có N ≥ 10 (trung vị 59; 833 tin N 10–19).
- Dấu «Đã xác minh»: DB chưa có bảng kết quả xác minh nào (CG5 chưa có kết quả gọi) — không dựng được ở đợt này.
- Thông số khác của mốc MS5c (tầng, diện tích suy ra, hướng, view, nội thất, ảnh) là các hàng riêng (CG12, AC1, VT1…).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: chọn một dự án trên trang Bán hay Cho thuê, nhà đầu tư có thấy ngay các căn giá tốt của dự án ấy xếp theo
  hạng, mỗi căn ghi so với bao nhiêu căn và độ tin của phép so, không?
- Kết quả nào là SỐNG: trên cloud sau triển khai, ≥ 200 dự án chọn được có ít nhất một căn giá tốt (bản chép 02/12: 246); trong phiên
  nghiệm thu, ≥ 3/5 người tìm ra căn giá tốt đầu danh sách của một dự án cho trước trong ≤ 2 phút và đọc đúng độ tin của nó.
- Kết quả nào là CHẾT: < 100 dự án có căn giá tốt chọn được, hoặc ≤ 1/5 người tìm ra căn trong 2 phút.
- Timebox: mốc MS5c, 10/12/2026.

## Quyết định Cổng Đáng

Mạnh gõ ở phiên GS khoảng 03:40Z 02/12, GS chuyển nguyên văn: «Cổng Đáng: CG14 build · CG12 build · AC1 build vòng 1 · GC3 build · GT4 build».
