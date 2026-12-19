---
schema_version: 1
slug: huong-view-noi-that
feature: Người vận hành lọc Căn giá tốt theo hướng, view, nội thất, pháp lý; giá trị đến từ trường nguồn S06 và chữ bài S03 thành phát biểu có bằng chứng, và bộ lọc nói phủ bao nhiêu tin
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-02T03:40:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: CG12
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng CG12 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/can-gia-tot-vi-tri.md#91238b9784bb1f1d04077cdf336a49f81184726f` — chưa có trang: trang đợt can-gia-tot-vi-tri-0911
Mốc: Căn giá tốt theo vị trí và thông số trên Invest: tầng, diện tích suy ra, hướng, view, nội thất, ảnh — 10/12/2026.

Người vận hành lọc Căn giá tốt theo hướng, view, nội thất, pháp lý; giá trị đến từ trường nguồn S06 và chữ bài S03 thành phát biểu có bằng chứng, và bộ lọc nói phủ bao nhiêu tin

Vì sao: Mạnh nêu hướng, view, nội thất là thông số tra cứu (09/11). Dữ liệu thô S06 căn hộ bán 09/11: hướng 29%, nội thất 66%; chưa field nào thành phát biểu.

## Phủ dữ liệu hôm nay (bản chép máy thu M5, 02/12, chỉ đọc)

Tin S06 mới nhất theo mã tin, đếm khoá trong payload nguồn:

| Loại (mã danh mục S06) | Tin | Hướng | Hướng ban công | Nội thất | Pháp lý |
|---|---:|---:|---:|---:|---:|
| Căn hộ (1010) | 47.657 | 5.136 | 6.432 | 27.137 | 21.909 |
| Nhà ở (1020) | 64.193 | 12.729 | 0 | 26.341 | 36.689 |
| Đất (1040) | 12.158 | 3.966 | 0 | 0 | 8.219 |
| Văn phòng, mặt bằng (1030) | 13.983 | 1.951 | 0 | 3.753 | 4.895 |
| Phòng trọ (1050) | 25.486 | 0 | 0 | 18.691 | 0 |

- Hướng đã thành phát biểu (`field_assertions.direction_faces`: 85.042 dòng); nội thất và pháp lý chưa — CHECK của
  `field_assertions.field` chưa có hai trường này, nên mở là một migration (hàng lên T3, số migration xin GS; số trống kế 154).
- View: S06 không có trường; chỉ có trong chữ bài S03, phải đọc bằng model (luật 7: phát biểu kèm bằng chứng, ba model được phép).
- Bộ lọc nằm ở `/ops/deals` (người vận hành), không ở Invest.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: người vận hành lọc Căn giá tốt theo hướng, nội thất, pháp lý (và view khi có) có ra danh sách đủ dùng,
  và bộ lọc có nói thật nó phủ bao nhiêu tin không?
- Kết quả nào là SỐNG: trên `/ops/deals`, mỗi bộ lọc hiện số tin có giá trị / tổng; căn hộ bán có phát biểu nội thất ≥ 50% và pháp lý
  ≥ 40% tin S06 (hôm nay 57% và 46% có trong payload); số trên bộ lọc khớp câu đếm độc lập, lệch 0.
- Kết quả nào là CHẾT: phát biểu không lên được (dưới 20% tin có giá trị sau transform), hoặc bộ lọc che phần tin thiếu giá trị.
- Timebox: mốc MS5c, 10/12/2026. View từ S03 có thể tách vòng sau nếu vượt mốc.

## Quyết định Cổng Đáng

Mạnh gõ ở phiên GS khoảng 03:40Z 02/12, GS chuyển nguyên văn: «Cổng Đáng: CG14 build · CG12 build · AC1 build vòng 1 · GC3 build · GT4 build».
