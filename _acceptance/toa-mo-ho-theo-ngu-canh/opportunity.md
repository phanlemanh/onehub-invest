---
schema_version: 1
slug: toa-mo-ho-theo-ngu-canh
feature: Tin S03 ghi mã toà mà mã đó chỉ có ở một dự án của danh bạ nhận dự án suy ra từ mã; mã có ở nhiều dự án được giải bằng dự án của nhóm hay người bán, còn mơ hồ thì lên thẻ duyệt
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build           # Mạnh «Build cả bốn» ở phiên giám sát, Cổng Đáng DV2–DV5 (10/11, sổ đợt h-20261110T142001Z-142)
decided_by: Mạnh
decided_at: 2026-11-10     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: DV3
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng DV3 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/dinh-vi-gom-tin-s03.md#b77428029e34624bf732a2bb51a21f1ef40976b6` — chưa có trang: trang đợt dinh-vi-gom-tin-s03-1011
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Tin S03 ghi mã toà mà mã đó chỉ có ở một dự án của danh bạ nhận dự án suy ra từ mã; mã có ở nhiều dự án được giải bằng dự án của nhóm hay người bán, còn mơ hồ thì lên thẻ duyệt

Vì sao: Đo 09/11: mã toà duy nhất trong danh bạ cho thêm khoảng 390 tin S03 chưa có dự án; 159 tin mang mã có ở hai dự án (Grand Park và Ocean Park 1).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Mã duy nhất ra đúng dự án từ 95% trên mẫu đọc tay; 0 tin bị gán dự án khi mã mơ hồ mà không có ngữ cảnh; thẻ mơ hồ mang tin mẫu và các dự án ứng viên» chưa?
- Kết quả nào là SỐNG: [đề xuất] Mã duy nhất ra đúng dự án từ 95% trên mẫu đọc tay; 0 tin bị gán dự án khi mã mơ hồ mà không có ngữ cảnh; thẻ mơ hồ mang tin mẫu và các dự án ứng viên
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Mã duy nhất ra đúng dự án từ 95% trên mẫu đọc tay; 0 tin bị gán dự án khi mã mơ hồ mà không có ngữ cảnh; thẻ mơ hồ mang tin mẫu và các dự án ứng viên» khi hết timebox
- Timebox: …

## Quyết định Cổng Đáng

Mạnh, 10/11, ở phiên giám sát đợt (sổ đợt h-20261110T142001Z-142, giám sát chuyển nguyên văn): «Build cả bốn» (Cổng Đáng DV2–DV5) và «ưu tiên các hạng mục liên quan đến định vị».
