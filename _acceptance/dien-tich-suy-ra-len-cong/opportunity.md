---
schema_version: 1
slug: dien-tich-suy-ra-len-cong
feature: Người xem mở danh sách Bán, Cho thuê trên cổng Invest và thấy tin S03 chưa ghi số m² hiện dải kèm nhãn «suy ra», tin này không vào lọc diện tích và hiện Khoảng giá/m² có nhãn suy ra
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build   # Mạnh «Cổng Đáng: CG14 build · CG12 build · AC1 build vòng 1 · GC3 build · GT4 build» (~03:40Z 02/12, GS chuyển nguyên văn)
decided_by: Mạnh
decided_at: 2026-12-02
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GC3
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GC3 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/mo-hinh-pipeline-mot-can-nha.md#ab7adc9c9461ebc62192c4f0fb261985a20f0907` — chưa có trang: trang đợt gan-can-s03-0411
Mốc: Căn giá tốt theo vị trí và thông số trên Invest: tầng, diện tích suy ra, hướng, view, nội thất, ảnh — 10/12/2026.

Người xem mở danh sách Bán, Cho thuê trên cổng Invest và thấy tin S03 chưa ghi số m² hiện dải kèm nhãn «suy ra», tin này không vào lọc diện tích và hiện Khoảng giá/m² có nhãn suy ra

Vì sao: Đo 04/11: 2.100 tin S03 chỉ thiếu m² nên chưa lên cổng, đang hiện 1.259. Bỏ điều kiện m² cũng bỏ một lớp lọc vô tình, nên phải đi cùng nhãn ý định.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Số tin thêm khớp đếm SQL độc lập; 0 tin đi tìm mua hay không phải tin rao lọt lên; lọc và sắp theo m² không đổi với tin có số» chưa?
- Kết quả nào là SỐNG: [đề xuất] Số tin thêm khớp đếm SQL độc lập; 0 tin đi tìm mua hay không phải tin rao lọt lên; lọc và sắp theo m² không đổi với tin có số
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Số tin thêm khớp đếm SQL độc lập; 0 tin đi tìm mua hay không phải tin rao lọt lên; lọc và sắp theo m² không đổi với tin có số» khi hết timebox
- Timebox: [đề xuất] 2026-12-10 (mốc Căn giá tốt theo vị trí và thông số trên Invest: tầng, diện tích suy ra, hướng, view, nội thất, ảnh)
