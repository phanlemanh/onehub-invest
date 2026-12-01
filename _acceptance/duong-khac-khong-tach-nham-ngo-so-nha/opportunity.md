---
schema_version: 1
slug: duong-khac-khong-tach-nham-ngo-so-nha
feature: Hai tin của cùng một căn, một tin ghi thêm ngõ, số nhà hay tên dự án vào street_raw, không bị luật «đường khác» của bộ đánh giá ghép căn kết luận khác căn
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: "Mạnh «Theo khuyến nghị» 30/11 16:43Z (ghi_chu HD18 lo-trinh.json; GS dẫn 01/12)"
decided_at: 2026-11-30T16:43:00Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HD18
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HD18 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/no-cong-3011.md#db61d77a49d6262ff3d232bfbf05dcb7cbbad6d8` — chưa có trang: mã HD18
Mốc: Một căn là một dòng: bài đăng lại và đổi giá của cùng người bán không thành dòng mới trên Căn giá tốt — chưa có ngày.

Hai tin của cùng một căn, một tin ghi thêm ngõ, số nhà hay tên dự án vào street_raw, không bị luật «đường khác» của bộ đánh giá ghép căn kết luận khác căn

Vì sao: HD2 Ngoài-1 (mức cao; Cổng Bằng chứng, Mạnh «Theo khuyến nghị» 30/11 14:31Z: mở hợp đồng mới): luật «đường khác» trong judge-entity.ts so street_raw thô, khoảng 6% tin rao ghi thêm ngõ, số nhà hay tên dự án nên bị tách nhầm; thẻ duyệt hiện «Lệch» ở dòng đường.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Bảng ca từ DB máy thu: cặp «Phố X» ↔ «ngõ N Phố X», «số 12 Phố X», «Dự án Y, Phố X» không bị loại vì đường; cặp hai phố khác hẳn vẫn bị loại; số cặp bị loại vì «đường khác» trên hàng duyệt thật đo trước và sau, kèm số cặp trong khoảng 6% tin ghi kiểu này» chưa?
- Kết quả nào là SỐNG: [đề xuất] Bảng ca từ DB máy thu: cặp «Phố X» ↔ «ngõ N Phố X», «số 12 Phố X», «Dự án Y, Phố X» không bị loại vì đường; cặp hai phố khác hẳn vẫn bị loại; số cặp bị loại vì «đường khác» trên hàng duyệt thật đo trước và sau, kèm số cặp trong khoảng 6% tin ghi kiểu này
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Bảng ca từ DB máy thu: cặp «Phố X» ↔ «ngõ N Phố X», «số 12 Phố X», «Dự án Y, Phố X» không bị loại vì đường; cặp hai phố khác hẳn vẫn bị loại; số cặp bị loại vì «đường khác» trên hàng duyệt thật đo trước và sau, kèm số cặp trong khoảng 6% tin ghi kiểu này» khi hết timebox
- Timebox: …
