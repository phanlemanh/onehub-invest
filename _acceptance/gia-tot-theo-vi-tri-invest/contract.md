---
schema_version: 1
feature: Nhà đầu tư bật «Chỉ căn giá tốt», chọn một hay vài dự án trên trang Bán, Cho thuê của cổng Invest và thấy căn giá tốt của dự án ấy xếp theo hạng, mỗi căn ghi so với bao nhiêu căn, thấp hơn trung vị bao nhiêu và độ tin cậy của phép so
slug: gia-tot-theo-vi-tri-invest
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-03
design_doc: docs/superpowers/specs/2026-12-02-gia-tot-theo-vi-tri-invest-design.md
---

# Acceptance Contract: gia-tot-theo-vi-tri-invest

## Context

Hàng CG14 (`docs/plan/lo-trinh.json`), mốc MS5c (10/12). Cổng Đáng: Mạnh «CG14 build» 02/12 (qua phiên GS). Dựng trên CG7 (gộp
30/11: công tắc, sắp «Giá tốt nhất», dòng lý do, dấu «Chưa xác minh», gom) — hàng này thêm bộ lọc «Dự án» trong chế độ giá tốt và vế
độ tin cậy trên dòng lý do. Không DDL, không ghi dữ liệu, không đổi `sync-cloud`, không đổi luật chấm hạng. Bản chép máy thu M5 02/12
(câu đếm CG7): 1.960 tin giá tốt ở 242 dự án. Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given thị trường có tin giá tốt ở nhiều dự án, When bật «Chỉ căn giá tốt» trên trang Bán hay Cho thuê, Then
  thanh lọc có trường «Dự án» liệt đúng các dự án có ít nhất một tin giá tốt hiện được của thị trường × loại tin (nút có tên; sắp
  theo tên), mỗi lựa chọn ghi «{N} căn giá tốt» bằng số tin trước gom; dự án nút không tên không có trong danh sách; khi công tắc
  tắt, trường «Dự án» không hiện.
- AC-2 (cross-layer): Given chế độ giá tốt, When chọn một hay nhiều dự án (`?project=<id>,<id>`), Then danh sách chỉ gồm tin giá tốt
  của các dự án đó (lọc dự án chạy trước bước gom «+N tin tương tự»; người bán có tin ở hai dự án thì mỗi dự án thấy tin của chính
  nó), số trên công tắc và tổng bằng số dòng ấy, các bộ lọc phường, loại hình, giá, diện
  tích, phòng ngủ, có số và «Ẩn tin cần xác minh» vẫn áp; đổi dự án về trang 1; mã dự án không phải số nguyên dương bị bỏ qua; dự
  án không có tin giá tốt cho ra trạng thái trống AC-5.
- AC-3 (cross-layer): Given chế độ giá tốt có lọc dự án, When sắp mặc định «Giá tốt nhất» và từng kiểu sắp khác, Then thứ tự đúng
  luật AC-3 của CG7 trong tập đã lọc (tin «Cần xác minh» cuối; mức dưới trung vị giảm dần; cùng mức thì mã tin tăng dần).
- AC-4 (cross-layer): Given chế độ thường (`deal` tắt) với `project` trên URL, When mở trang, Then tham số bị bỏ qua: thứ tự, tổng,
  công tắc, Badge, dòng vị trí của thẻ bằng đúng trang không có `project`; tham số còn trên URL để bật lại giá tốt thì lọc dự án
  áp lại.
- AC-5: Given chế độ giá tốt và lọc dự án mà sau mọi bộ lọc không còn tin, When dựng vùng tin rao, Then hiện «Chưa có căn giá tốt ở
  {tên dự án}» (nhiều dự án thì «ở các dự án đã chọn»; mã không có trong danh sách lựa chọn thì tên lấy từ nút, nút không tên thì
  «ở dự án đã chọn» — không chuỗi rỗng, không «undefined») và nút «Xem mọi dự án» bỏ tham số `project`; thị trường không có tin giá tốt
  nào giữ trạng thái trống của CG7 và không có trường «Dự án».
- AC-6 (cross-layer): Given tin giá tốt với n của dòng hạng, When dựng khối giá tốt trên thẻ và Trang tin, Then dòng lý do là «So với
  {n} căn ở {dự án} · thấp hơn trung vị {X}% · độ tin cậy {mức}» với mức «cao» khi n ≥ 50, «trung bình» khi 20 ≤ n < 50, «thấp»
  khi 10 ≤ n < 20; chữ trung tính (không Badge mới, không lớp màu trạng thái); tin không giá tốt không có vế độ tin cậy; lời giải
  thích «Giá tốt» và mục `#gia-tot` của trang Phương pháp nói độ tin cậy theo số căn đem so.
- AC-7 (cross-layer): Given mọi chế độ có và không có `project`, When đọc HTML và dữ liệu gửi xuống trình duyệt của trang Bán, Cho
  thuê, Trang tin, Then không có SĐT, `seller_phone_hash`, `seller_ref`, mã nguồn `S0x`, tên nguồn thật hay `run_id`; danh sách lựa
  chọn dự án chỉ mang mã nút, tên, số; chữ trên cổng không có «thước».
- AC-8: Given trang Bán ở 390 px nền tối và 1280 px nền sáng, When chế độ giá tốt có chọn dự án, Then chip «Dự án» và dòng lý do có
  độ tin cậy đọc được, không cắt số, không cuộn ngang; trạng thái trống AC-5 có nút bấm được.
- AC-9 (cross-layer): Given bản chép DB máy thu ở M5 (giao dịch READ ONLY), When với mỗi thị trường × Bán, Cho thuê và mỗi dự án
  trong danh sách lựa chọn, đọc số tin loader trả khi lọc dự án ở chế độ giá tốt, Then bằng câu đếm độc lập `probes/dem-du-an.sql`
  theo `nut` (lệch 0 mọi dự án), số dự án bằng câu đếm, tổng các dự án bằng số tin giá tốt trước gom của thị trường × loại tin, và
  mức độ tin cậy trên dòng loader khớp n của dòng hạng ở mọi tin.
- AC-10 (cross-layer, sau triển khai): Given main đã triển khai lên Vercel, When đếm chỉ đọc trên cloud, Then số dự án chọn được (gộp
  năm thị trường × Bán, Cho thuê, đếm nút riêng) ≥ 200 và bằng câu đếm độc lập, lệch 0 (bản chép M5 02/12: 242). Chữ ký Cổng Bằng
  chứng không phủ việc «xong» khi eval này chưa chạy.
- AC-11: Given app, When chạy typecheck, lint (onehub-ui, slug URL), design gate và sàn thiết kế trên tệp giao diện vòng chạm, Then
  sạch; CONTEXT.md có nghĩa mới của «Độ tin cậy» trên căn giá tốt và nhãn bộ lọc «Dự án» cùng commit với chữ mới.

## Câu hỏi ở Cổng Phạm vi

- Hỏi-1 — bộ lọc «Dự án» hiện ở đâu. Khuyến nghị: chỉ trong chế độ «Chỉ căn giá tốt» — tên dự án của tin hôm nay chỉ có từ dòng
  hạng cấp dự án (khoảng 11% tin hiện được), lọc ở chế độ thường sẽ giấu phần lớn tin của dự án mà không báo. Lối khác: cả hai chế
  độ kèm lời «chỉ tính tin đã xếp hạng theo dự án» — đầy đủ hơn về lối vào nhưng danh sách thường của dự án thiếu khoảng chín phần
  mười tin; đợi VT1 (tên dự án cho mọi tin) thì mở rộng.
- Hỏi-2 — mức độ tin cậy. Khuyến nghị: theo số căn đem so, «cao» từ 50, «trung bình» 20–49, «thấp» 10–19 (bản chép 02/12: 675 ·
  490 · 795 tin); dưới 10 không có nhãn (luật 09/11). Lối khác: theo độ phân tán giá trong nhóm (p20 so trung vị) — sát nghĩa «chắc»
  hơn nhưng khó giải thích trên thẻ và cần thêm cột lên cloud.
- Hỏi-3 — duyệt UI không có bản mẫu. Khuyến nghị: bỏ bản mẫu trước S3, duyệt bằng chuỗi ví dụ và bảng trạng thái; ảnh 390 px và
  1280 px có ở E8 tại Cổng Bằng chứng. Lối khác: dựng bản mẫu trên M5 và chụp trước khi duyệt — thêm khoảng nửa giờ máy.
- Hỏi-5 — độ phủ bằng ma trận viết tay hay quét hình thái. Khuyến nghị: ma trận viết tay (E2 đủ bảy bộ lọc kết hợp với dự án, cộng
  ô kết hợp nhiều bộ lọc) thay cho quét hình thái — bài toán hai chiều trên khuôn CG7 đã quét. Lối khác: chạy quét hình thái trước
  khi duyệt — thêm khoảng nửa giờ máy, có bằng chứng độ phủ trên giấy.
- Hỏi-4 — đích ship. Khuyến nghị: lên Invest ngay khi gộp (T3, không rào — cùng QĐ3 14/11 của CG7), đích cloud ≥ 200 dự án chọn
  được. Lối khác: giữ sau cờ tới phiên nghiệm thu — an toàn hơn, trễ mốc MS5c.

## Coverage

Trục liệt kê tay (Hỏi-5; bảng phủ ca đếm trên bản chép máy thu M5 02/12, câu đếm CG7):
- Thị trường × loại tin × số dự án có giá tốt: TP.HCM thuê 172 · bán 116; Đà Nẵng thuê 9 · bán 7; Hà Nội thuê 3 · bán 2; Hưng Yên
  bán 1; Hải Phòng 0 → AC-1, AC-5 (ca không có dự án nào), AC-9.
- Chọn dự án: một · nhiều · mã lạ · mã có thật không có tin giá tốt · mã của thị trường khác · dự án rỗng sau lọc · tắt chế độ giá
  tốt → AC-2, AC-4, AC-5.
- Bộ lọc khác kết hợp (mỗi bộ một ô với dự án, thêm ô giá + diện tích + hai dự án): phường, loại hình, giá, diện tích, phòng ngủ,
  có số, ẩn cần xác minh → AC-2.
- Gom: người bán có tin giá tốt ở hai dự án → AC-2.
- Sắp: «Giá tốt nhất» và từng kiểu khác → AC-3.
- n của dòng hạng: 10–19 (795) · 20–49 (490) · ≥ 50 (675) · biên 19/20/49/50 → AC-6, AC-9.
- Nút dự án không tên: 0 trên bản chép (giữ ô để chặn hồi quy) → AC-1.
- Màn × khổ: danh sách giá tốt có chọn dự án · trống · Trang tin × 1280 sáng · 390 tối → AC-5, AC-6, AC-8.
- Hồi quy chế độ thường, rò dữ liệu → AC-4, AC-7.
- Lớp đo: lược đồ tạm (test) · bản chép máy thu M5 · cloud sau triển khai → AC-1…AC-7, AC-9, AC-10.

## Đường đo

- «≥ 200 dự án chọn được có ít nhất một căn giá tốt trên cloud» (ô cơ hội): AC-9 trên bản chép máy thu (E9), AC-10 trên cloud sau
  triển khai (E10, `not-run` trong lượt chấm).
- «≥ 3/5 người tìm ra căn giá tốt đầu danh sách của một dự án trong 2 phút và đọc đúng độ tin cậy» (ô cơ hội): phiên nghiệm thu sau
  khi ship (`/acceptance-gate:uat-session`), không phải eval của lượt chấm.

## Out of scope

- Dấu «Đã xác minh» và ngày xác minh: DB máy thu chưa có bảng kết quả xác minh nào (CG5 chưa có kết quả gọi).
- Lọc dự án ở chế độ thường và tên dự án cho tin chưa có dòng hạng cấp dự án (VT1, cần DDL cloud).
- Tầng, diện tích suy ra, hướng, view, nội thất, pháp lý, ảnh (VT1, CG16, CG12, AC1).
- Đổi luật chấm hạng, ngưỡng, nhóm so của 422; data-api; `sync-cloud`; DDL hay index trên cloud.
- Độ tin cậy theo độ phân tán giá (Hỏi-2, lối khác).

## Notes

- Treo — ghi ở S3 2026-12-04 theo phán của GS, chờ Mạnh phê ở Cổng Bằng chứng (sổ d-20261204T162151Z-14, -15):
  - Treo-E9: đối chứng đỏ của E9 dùng thêm phép xoá tên một nút có thật trong câu đếm; phép «bỏ điều kiện tên nút» nguyên văn vẫn chạy kèm và in là tương đương, vì bản chép máy thu M5 (đo 2026-12-04T16:21:27Z) có 0 nút mồ côi, 0 nút không tên trong 276 nút dự án giá tốt. Không phê thì E9 quay về nguyên văn.
  - Treo-T4: T4 sửa thêm app/src/components/listing/offers-filter-sheet.tsx (mục «Dự án» của tấm lọc di động) để AC-8 đạt ở 390 px; ngoài danh sách tệp T4 của kế hoạch đã duyệt ở Cổng 1.5.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: lời mô tả E10 trong evals.yaml không khớp lệnh đếm dự án thật sự chạy trên bản triển khai; số và giao diện không sai, sửa chữ mô tả khi chạy E10.
