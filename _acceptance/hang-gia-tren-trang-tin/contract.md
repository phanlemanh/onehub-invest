---
schema_version: 1
feature: Nhà đầu tư mở Trang tin trên Invest và thấy câu «so với N căn cùng phường/dự án, thấp hơn (cao hơn) trung vị X%» của tin ấy
slug: hang-gia-tren-trang-tin
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [ui]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-06
design_doc: docs/superpowers/specs/2026-12-01-hang-gia-tren-trang-tin-design.md
---

# Acceptance Contract: hang-gia-tren-trang-tin

## Context

Hàng HG1 (`docs/plan/lo-trinh.json`), mốc MS5a, lượt cắt audit 30/11 (L2). Dựng trên CG7 (đã gộp `d8cd6079d`): dùng chung phép
nối bảng hạng `offer_price_rank` và khuôn câu lý do của CG7. Chỉ Trang tin; không DDL, không ghi dữ liệu. Bản chép DB máy thu M5
01/12 theo chính sách khuyến nghị (97.778 tin hiện được): 78.776 tin có dòng HG1 (cấp dự án 2.993 thấp · 364 ngang · 4.817 cao;
cấp phường 37.429 thấp · 1.959 ngang · 31.214 cao), 2.073 tin giá tốt giữ khối CG7, 12.963 tin ẩn vì lệch quá 50%, 3.958 tin
không có hạng. Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given tin hiện công khai không phải giá tốt, có dòng hạng `cap = 'du_an'` mà nút dự án có tên và
  `duoi_trung_vi_pct` không rỗng, |X| ≤ 50, When mở Trang tin, Then ngay dưới giá có đúng một dòng «So với {n} căn ở {tên dự
  án} · thấp hơn trung vị {X}%» khi X > 0, «· cao hơn trung vị {|X|}%» khi X < 0, «· ngang trung vị» khi X = 0 (X dấu phẩy thập
  phân, một chữ số); n và X bằng đúng dòng hạng. Mọi phép so (dấu, «ngang», trần 50) làm trên X đã làm tròn một chữ số:
  X tròn 0,0 là «ngang trung vị».
- AC-2 (cross-layer): Given tin có dòng hạng `cap = 'phuong'` (bảng hạng giữ đúng một dòng mỗi tin, cấp do 422 chọn) với
  `duoi_trung_vi_pct` không rỗng, |X| ≤ 50, When mở Trang tin, Then dòng HG1 dùng tên phường của tin thay cho tên dự án, cùng
  ba chiều và luật làm tròn như AC-1.
- AC-3 (cross-layer): Given tin giá tốt (đạt AC-1 của CG7), When mở Trang tin, Then khối CG7 hiện như trước (Giá tốt, Chưa xác
  minh, lý do) và không có dòng thứ hai của HG1.
- AC-4 (cross-layer): Given tin không có dòng hạng, dòng phường không có phần trăm, dòng dự án mà nút không có tên, hoặc |X|
  tròn > 50, When mở Trang tin, Then không có dòng so sánh nào và không có chữ
  «chưa có».
- AC-5: Given dòng so sánh của AC-1, AC-2, When nhìn, Then là chữ trung tính (không Badge, không màu cảnh báo) cho cả ba chiều.
- AC-6 (cross-layer): Given thẻ trên trang Bán/Cho thuê (chế độ thường và `deal=1`) và «Tin cùng tiêu chí», When so trước và
  sau hàng trên cùng tập, Then thẻ không đổi: thứ tự, tổng, công tắc, nhãn, dòng vị trí; HTML danh sách không mang thêm trường.
- AC-7: Given Trang tin ở 1280 px sáng và 390 px tối, When đọc ba tin (cấp dự án thấp hơn, cấp phường cao hơn, giá tốt), Then
  dòng so sánh đọc được, không cắt số, không cuộn ngang.
- AC-8 (cross-layer): Given bản chép DB máy thu ở M5 (READ ONLY), When đếm qua loader thật trên năm thị trường × Bán, Cho thuê,
  Then số tin có dòng HG1 theo từng cấp × chiều bằng câu đếm độc lập trên `offer_price_rank` theo đúng luật AC-1…AC-4, lệch 0.
- AC-9 (cross-layer, sau triển khai): Given main đã triển khai lên Vercel, When đếm chỉ đọc trên cloud toàn tập tin hiện công
  khai, Then số tin có dòng HG1 theo cấp × chiều bằng câu đếm độc lập theo cùng luật, lệch 0 (mốc bản chép M5 01/12: 78.776;
  audit 30/11 đếm 98.693 tin có hạng trên cloud trước khi áp chính sách). Chữ ký Cổng
  Bằng chứng không phủ việc «xong» khi eval này chưa chạy.
- AC-10: Given app, When chạy typecheck, lint (onehub-ui, slug URL), design gate và sàn thiết kế trên tệp vòng chạm, Then sạch.

## Câu hỏi ở Cổng Phạm vi

- Hỏi-1 — hiện câu cho tin nào. Khuyến nghị: mọi tin có hạng — 78.776 tin có dòng HG1 trên bản chép M5 (sau trần Hỏi-3), nhãn
  «Giá tốt» vẫn chỉ theo luật CG7. Lối khác: chỉ tin giá tốt — 2.073 tin, đúng tập CG7 đã hiện, hàng không thêm gì.
- Hỏi-2 — tin đắt hơn trung vị. Khuyến nghị: hiện «cao hơn trung vị X%», chữ trung tính. Lối khác: chỉ hiện khi thấp hơn —
  người mua mất mốc so ở 36.031 tin (còn 42.745 tin có dòng).
- Hỏi-3 — tin lệch quá 50%. Khuyến nghị: không hiện câu (12.963 tin, cùng trần 50% của CG7; lệch lớn thường là giá hay diện
  tích nhập sai). Lối khác: hiện cả — đúng số, nhưng câu «cao hơn trung vị 180%» trên tin nhập sai làm người đọc mất tin vào
  mọi câu.

- Hỏi-4 — duyệt UI không có bản mẫu. Khuyến nghị: bỏ bản mẫu trước S3, duyệt bằng chuỗi ở bảng trạng thái, ảnh ba chiều có ở E7
  tại Cổng Bằng chứng. Lối khác: dựng bản mẫu trên M5 và chụp trước khi duyệt — thêm khoảng nửa giờ máy.

## Coverage

Trục (liệt kê tay, xem dòng `descope` «bỏ coverage-scan» trong sổ):
- Cấp nhóm (một dòng mỗi tin, cấp do 422 chọn — bản chép M5: 0 tin có hai dòng, 0 dòng dự án nút không tên): dự án có tên ·
  dự án nút không tên · phường · không hạng → AC-1, AC-2, AC-4.
- Chiều: thấp hơn · ngang (gồm X tròn về 0,0) · cao hơn · lệch quá 50% hai chiều (gồm biên 50,04) → AC-1, AC-2, AC-4.
- Nhãn: giá tốt (CG7) · không nhãn · rẻ trong phường → AC-1, AC-3.
- Màn: Trang tin · thẻ (không đổi) × 1280 sáng · 390 tối → AC-6, AC-7.
- Lớp đo: lược đồ tạm (test) · bản chép máy thu M5 · cloud sau triển khai → AC-1…AC-6, AC-8, AC-9.

## Đường đo

- «Số tin có câu hạng giá trên Trang tin khớp đếm `offer_price_rank` theo chính sách chốt ở Cổng Phạm vi» (bat_khi): AC-8 trên
  máy thu (E8), AC-9 trên cloud sau triển khai (E11, `not-run` trong lượt chấm). N và X khớp bảng hạng: AC-1, AC-2.

## Out of scope

- Câu hạng giá trên thẻ danh sách.
- Đổi luật tính hạng hay ngưỡng trong pipeline/sql/422.
- Hạng cấp toà, tầng (chờ VT1, PL37).
- Biểu đồ phân bố giá trong nhóm.
- Tổng số tin có dòng HG1 theo cấp × chiều so với số ghim của bản chép 04/12 trong ±3% (thu phạm vi ở Cổng Bằng chứng vòng 3,
  GS phán 2026-12-06): chuyển sang hợp đồng mới «câu đếm mốc cố định». E8 vẫn chặn ở lệch 0 mọi ô và hai tập bằng nhau.

## Notes

- Một dòng mỗi tin: bảng hạng đã giữ một dòng mỗi tin, cấp do luật «chọn cấp» của pipeline/sql/422 quyết; HG1 không chọn lại.
- Ngoài-1 (máy định tuyến 2026-12-02, đề xuất S4 known-limits): Phần chú thích đầu tệp đo mô tả luật so sánh cũ, nên người duyệt đọc đầu tệp có thể hiểu sai khi nào phép đo báo đạt. Người dùng cuối không thấy gì khác đi trên Trang tin. — `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts`
- Ngoài-2 (máy định tuyến 2026-12-02, đề xuất S4 known-limits): Một bài kiểm tự động tưởng là đã thử các trường hợp số lẻ sát biên nhưng thực ra không thử. Người dùng không thấy khác biệt vì dữ liệu thật đã được làm tròn sẵn. — `app/tests/hang-gia-tren-trang-tin.test.tsx`
- Ngoài-3 (máy định tuyến 2026-12-02, đề xuất S4 known-limits): Phép tự thử của công cụ đo số tin không chứng minh được nó phát hiện lệch ở ngưỡng 50%. Người dùng không thấy ảnh hưởng ngay, chỉ là độ tin cậy của số đo thấp hơn công bố. — `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts`
- Ngoài-4 (máy định tuyến 2026-12-02, đề xuất S4 known-limits): Phép tự thử của công cụ đo không thật sự đi qua bộ so sánh, nên có thể báo an toàn khi nó mù trước ngưỡng 50%. Người dùng cuối không thấy gì khác. — `_acceptance/hang-gia-tren-trang-tin/probes/do-may-thu.mts`
- Ngoài-5 (máy định tuyến 2026-12-02, đề xuất S4 known-limits): Dữ liệu thử của một số bài kiểm do tay dựng, không đi qua bước tính hạng thật, nên lệch quy ước dấu có thể lọt. Dữ liệu thật vẫn được đối chiếu ở bước đếm trên bản chép máy thu. — `_acceptance/hang-gia-tren-trang-tin/evals.yaml`
- Ngoài-6 (máy định tuyến 2026-12-02, đề xuất S4 known-limits): Bài kiểm tính chữ kỳ vọng bằng cùng công thức với trang, nên nếu cả hai cùng đảo chiều thì bài kiểm vẫn xanh. Người dùng chưa gặp lỗi nào. — `app/tests/hang-gia-tren-trang-tin.test.tsx`
- Môi trường đo E8 (GS phán 2026-12-06): trên DB máy thu và M5, hai tên `offer_registry_link` và `registry_buildings` là view, loader không đẩy điều kiện `offer_id` xuống được nên mỗi tin khoảng 13,7 s (94.873 tin khoảng 45 giờ). E8 đo trong DB lượt dùng một lần với hai view dựng thành bảng, giống cloud; dữ liệu lấy từ chính view, đối chứng 20 tin view ↔ bảng trùng 20/20. Tiêu chí E8 không đổi. Bằng chứng: `evidence/E8-m5-bang-giong-cloud-20261206.txt`.
- Known limits — thu phạm vi ở Cổng Bằng chứng vòng 3 (GS phán 2026-12-06, chờ Mạnh duyệt lại Cổng Phạm vi):
  - Tổng so số ghim ±3%: câu đếm của probe E8 lọc tin thấy trong 30 ngày tính theo now(), nên trên một bản chép đứng yên
    tổng trôi xuống theo giờ đo. Bản chép 04/12 12:35Z đo ngày 06/12 lúc 10:46Z: tổng 74.805 so với số ghim 79.172 (−5,5%);
    theo cấp từ −4,6% (phường · ngang) tới −10,1% (dự án · thấp). Cùng lượt đo này, mọi ô loader khớp câu đếm (lệch 0), hai
    tập bằng nhau, và hai đối chứng đều đỏ đúng kỳ vọng. Đo lại tổng bằng hợp đồng mới «câu đếm mốc cố định» (mốc giờ cố
    định thay cho now()). Probe E8 tách mã thoát: chỉ phần này đỏ thì thoát 4 (mã E8 khai kỳ vọng), mọi lỗi khác thoát 1;
    đối chứng trong cùng lệnh: cấy một ô lệch phải ra 1, bỏ phép so số ghim phải ra 0.
- Known limits — chọn ở Cổng Bằng chứng 2026-12-06:
  - Ngoài-1: Chú thích đầu tệp đo còn tả luật so sánh cũ, người duyệt đọc đầu tệp có thể hiểu sai khi nào phép đo báo đạt; Trang tin không đổi.
  - Ngoài-2: Bài kiểm các ca số lẻ sát biên không thật sự thử phép làm tròn, vì dữ liệu thật đã tròn sẵn; người dùng không thấy khác.
  - Ngoài-3: Phép tự thử của công cụ đếm tin chưa chứng được nó bắt lệch ở ngưỡng 50%; số đo kém chắc hơn lời mô tả.
  - Ngoài-4: Phép tự thử của công cụ đo không đi qua bộ so, nên có thể báo an toàn khi nó mù trước ngưỡng 50%; người dùng không thấy khác.
  - Ngoài-5: Dữ liệu thử của vài bài kiểm dựng tay, không qua bước tính hạng thật, nên lệch quy ước dấu có thể lọt; bước đếm trên dữ liệu thật vẫn đối chiếu.
  - Ngoài-6: Bài kiểm tính chữ kỳ vọng bằng cùng công thức với trang, nên nếu cả hai cùng đảo chiều thì bài kiểm vẫn xanh.
