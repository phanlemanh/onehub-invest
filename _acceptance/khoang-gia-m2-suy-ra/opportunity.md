---
schema_version: 1
slug: khoang-gia-m2-suy-ra
feature: Người vận hành mở một tin S03 thiếu m² trên Ops và thấy «Khoảng giá/m²» có nhãn «suy ra» dựng từ dải diện tích theo dự án hoặc toà × số phòng ngủ, và nhãn riêng «Giá tốt · suy ra» chỉ khi cả khoảng đạt ngưỡng giá tốt; cổng Invest hiện dải có nhãn sau khi dải lên cloud
owner: phanlemanh@gmail.com
stage: decided                # discovery | decided | archived
decision: build   # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-11-19T04:57:19Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: CG16
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng CG16 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/sau-soat-s03-1911.md#6b2ffa5d717b660a7cc8fdae18fd2f08d9de63b7` — chưa có trang: mã CG16
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Người vận hành mở một tin S03 thiếu m² trên Ops và thấy «Khoảng giá/m²» có nhãn «suy ra» dựng từ dải diện tích theo dự án hoặc toà × số phòng ngủ, và nhãn riêng «Giá tốt · suy ra» chỉ khi cả khoảng đạt ngưỡng giá tốt; cổng Invest hiện dải có nhãn sau khi dải lên cloud

Vì sao: Mạnh «Giá trên m2 sẽ thành Khoảng giá / m2» và «Duyệt cả hai» (18/11 23:12Z). Kiểm ngược 19/11: dải dự án × số phòng ngủ phủ 97%, m² thật trong dải 86%; giá/m² thật nằm trong khoảng 89% (301 tin bán); trên 1.486 tin bán có m² thật giả như thiếu, «cả khoảng đạt ngưỡng» gắn 125, đúng 116 (93%, 87–96%), điểm giữa dải chỉ 54%.

## Quyết định ở Cổng Đáng

Mạnh gõ ở phiên giám sát 2026-11-19T04:57:19Z, nguyên văn «Làm cả ba», trả lời câu «Cổng Đáng gom ba hàng DF8, CG16, CG17: cho
làm cả ba không?». Hàng này là CG16. Giám sát giao N1 làm S1 tới Cổng Phạm vi ngày 19/11 (sau CG17, lúc lat-khai chờ main xanh).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên DB máy thu: tin bán S03 thiếu m² mang «Giá tốt · suy ra» khớp đếm độc lập (đo 19/11: 66 tin); thước so chỉ dựng từ tin có m² thật; dải không dùng để chia giá khi chấm hạng (hạng hiện có không đổi); đọc lại mẫu mỗi tuần, độ đúng dưới 90% thì nhãn tắt; tin có m² thật vẫn một giá/m²; Invest chỉ hiện dải sau khi dải đồng bộ lên cloud, không vào lọc diện tích» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên DB máy thu: tin bán S03 thiếu m² mang «Giá tốt · suy ra» khớp đếm độc lập (đo 19/11: 66 tin); thước so chỉ dựng từ tin có m² thật; dải không dùng để chia giá khi chấm hạng (hạng hiện có không đổi); đọc lại mẫu mỗi tuần, độ đúng dưới 90% thì nhãn tắt; tin có m² thật vẫn một giá/m²; Invest chỉ hiện dải sau khi dải đồng bộ lên cloud, không vào lọc diện tích
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên DB máy thu: tin bán S03 thiếu m² mang «Giá tốt · suy ra» khớp đếm độc lập (đo 19/11: 66 tin); thước so chỉ dựng từ tin có m² thật; dải không dùng để chia giá khi chấm hạng (hạng hiện có không đổi); đọc lại mẫu mỗi tuần, độ đúng dưới 90% thì nhãn tắt; tin có m² thật vẫn một giá/m²; Invest chỉ hiện dải sau khi dải đồng bộ lên cloud, không vào lọc diện tích» khi hết timebox
- Timebox: …
