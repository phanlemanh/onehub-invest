---
schema_version: 1
slug: dien-tich-suy-ra-toa-truc
feature: Tin căn hộ S03 thiếu số m² mà gắn được toà, trục hoặc phân khu nhận một phát biểu diện tích suy ra dạng dải, dựng từ tin có ghi số cùng chỗ và cùng loại căn, không đổi area_m2, giá/m² và thước giá
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build   # Mạnh «GC2: build» (02/12, GS chuyển nguyên văn)
decided_by: Mạnh
decided_at: 2026-12-02
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: GC2
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng GC2 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/chu-de/mo-hinh-pipeline-mot-can-nha.md#ab7adc9c9461ebc62192c4f0fb261985a20f0907` — chưa có trang: trang đợt gan-can-s03-0411
Mốc: Căn giá tốt theo vị trí và thông số trên Invest: tầng, diện tích suy ra, hướng, view, nội thất, ảnh — 10/12/2026.

Tin căn hộ S03 thiếu số m² mà gắn được toà, trục hoặc phân khu nhận một phát biểu diện tích suy ra dạng dải, dựng từ tin có ghi số cùng chỗ và cùng loại căn, không đổi area_m2, giá/m² và thước giá

Vì sao: Đo 04/11: chỉ 45/2.175 tin thiếu m² có trục. Dải từ tin có ghi số đúng hơn dải từ S08 ở mọi mức, và chỉ 1 tin có S08 mà không có dải.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Thử ngược giấu số, tách bán và thuê, đạt ngưỡng chốt ở Cổng Phạm vi; băm area_m2, price_perm2 và thước trước sau bằng nhau; danh mục (diện tích căn danh bạ, thay S08 theo Hỏi-4 Cổng Phạm vi 02/12) lệch dải thì có thẻ ở /ops» chưa?
- Kết quả nào là SỐNG: [đề xuất] Thử ngược giấu số, tách bán và thuê, đạt ngưỡng chốt ở Cổng Phạm vi; băm area_m2, price_perm2 và thước trước sau bằng nhau; danh mục (diện tích căn danh bạ, thay S08 theo Hỏi-4 Cổng Phạm vi 02/12) lệch dải thì có thẻ ở /ops
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Thử ngược giấu số, tách bán và thuê, đạt ngưỡng chốt ở Cổng Phạm vi; băm area_m2, price_perm2 và thước trước sau bằng nhau; danh mục (diện tích căn danh bạ, thay S08 theo Hỏi-4 Cổng Phạm vi 02/12) lệch dải thì có thẻ ở /ops» khi hết timebox
- Timebox: [đề xuất] 2026-12-10 (mốc Căn giá tốt theo vị trí và thông số trên Invest: tầng, diện tích suy ra, hướng, view, nội thất, ảnh)
