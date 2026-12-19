---
schema_version: 1
feature: "Người xem mở danh sách Bán, Cho thuê trên Invest và thấy tin S03 chưa ghi m² hiện dải diện tích có nhãn «suy ra» (tin bán kèm Khoảng giá/m² suy ra); tin này không vào lọc diện tích; dải lên cloud"
slug: dien-tich-suy-ra-len-cong
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [ui, db, pipeline]
status: signed-off
approved_by: Mạnh
approved_at: 2026-12-02T04:22:50Z
design_doc: docs/superpowers/specs/2026-12-02-dien-tich-suy-ra-len-cong-design.md
---

# Acceptance Contract: dien-tich-suy-ra-len-cong

## Context

Hàng GC3, mốc MS5c (10/12), Cổng Đáng «GC3 build» (Mạnh 02/12). Đứng trên GC2 (phát biểu dải `dtsr-*`, migration 154). Hạng T3
vì có migration và DDL cloud. Thiết kế: `design_doc`.

## Criteria

- AC-1 (cross-layer): Given DB có phát biểu dải sống của GC2, When đọc view `offer_area_band` (migration 158), Then mỗi tin S03 sống
  thiếu m² có dải có đúng một dòng (`area_low`, `area_high`, `muc`, `n`) bằng phát biểu của nó; tin có m², tin nghỉ, tin có bài
  gắn nhãn ý định khác `offer` (`inquiry`, `not_listing`, `unknown`) không có dòng; số dòng bằng đếm SQL độc lập trên `field_assertions`.
- AC-2 (cross-layer): Given cloud có bảng `offer_area_band`, When lượt sync chạy, Then bảng cloud bằng view máy thu (dòng, cột);
  dòng của tin nghỉ rời cùng tin; cloud chưa có bảng thì lượt sync bỏ qua có cảnh báo; anon/authenticated không đọc được bảng.
- AC-3 (cross-layer): Given bảng dải có mặt, When gọi danh sách Bán, Cho thuê, Then tin hiện = tin có m² thoả `VISIBLE` cũ + tin thiếu
  m² có dải thoả các điều kiện còn lại của `VISIBLE`; số tin thêm bằng đếm SQL độc lập; bảng vắng → tập tin hiện bằng hôm nay.
- AC-4: Given bản chép DB máy thu, Then tập tin thêm lên cổng giao với tin có bài nhãn `inquiry`, `not_listing` hay `unknown` là 0
  (mỗi giá trị một phép đếm), và mọi tin thêm có `kind` bán
  hay thuê, nguồn S03.
- AC-5: Given cùng dữ liệu, When lọc theo diện tích (`area_min`, `area_max`) hay sắp `perm2-asc`, Then kết quả của tin có m² trước và
  sau bằng nhau (thứ tự, tập); tin chỉ có dải không xuất hiện khi lọc diện tích; khi sắp giá/m² tin dải đứng sau mọi tin có m².
- AC-6 (judgment): Given một tin bán và một tin thuê có dải, When mở danh sách và trang tin, Then thẻ hiện «≈ <thấp>–<cao> m² · suy ra»
  thay cho «— m²», trang tin nêu mức («theo trục/toà/phân khu»), tin bán hiện «Khoảng giá/m² <a>–<b> tr/m² · suy ra», tin thuê
  không hiện giá/m²; tin có m² hiện y như hôm nay.
- AC-7: Given tin dải, Then `toPublicOffer` giữ `areaM2 = null` và có `areaBand`; khoá gom giá tốt (`DEAL_GROUP`) của hai tin dải khác
  nhau khác nhau; tin tương tự của tin dải rỗng, không lỗi.
- AC-8: Given Hỏi-2 chốt, Then bậc dữ liệu của tin dải và câu `complete` của «Dòng chảy dữ liệu» theo đúng lời chốt (khuyến nghị:
  không đổi — tin dải là B0), hai bên đếm khớp nhau.
- AC-9: Given `CONTEXT.md`, Then có thuật ngữ «Diện tích · suy ra» (nhãn · code `areaBand` · `_Avoid_`) và «Khoảng giá/m²» nêu nguồn
  dải của GC2 trên Invest; test slug route xanh (không route mới).

## Coverage

Số đếm trên DB máy thu 02/12 (chỉ đọc). «Ai đọc phía sau»: người xem Invest; cloud.

| Trục | Giá trị | Số (bán · thuê) | Ai đọc phía sau | AC |
|---|---|---|---|---|
| Tin S03 đủ điều kiện cổng trừ m² | có m² · thiếu m² | 2.986·1.182 · 1.197·5.153 | Invest | AC-3 |
| Tin thiếu m² có dải | trục · toà · phân khu | 1·1 · 89·496 · 298·1.569 | Invest | AC-1, AC-3, AC-6 |
| Ý định (nhãn xấu nhất của các bài) | offer · inquiry · not_listing · unknown · không nhãn | 371·1.932 · 0·4 · 0·0 · 0·1 · 17·129 | Invest | AC-1, AC-4 |
| Lọc / sắp | lọc m² · sắp giá/m² · không lọc | — | người xem | AC-5 |
| Hiện chữ | thẻ · trang tin · bán · thuê · có m² | — | người xem | AC-6 |
| Bảng dải | có mặt · vắng | — | app, sync | AC-2, AC-3 |
| Bậc dữ liệu | B0 · B1 | — | Ops, «Dòng chảy dữ liệu» | AC-8 |

## Out of scope

- Lọc hay sắp theo dải; suy diện tích để tìm tin tương tự.
- Nguồn khác S03, nhà, đất; data-api.
- Nhãn «Giá tốt · suy ra» trên Invest.

## Đường đo

- Số trên màn (đường găng MS5c): số tin S03 trên danh sách Bán, Cho thuê của Invest cloud đổi từ X (đo ngay trước áp) lên X + tin
  dải thoả `VISIBLE` (dự kiến ≤ 388 bán, ≤ 2.066 thuê); lệnh đo trước và sau ở `ap.md` (câu đếm trên cloud qua mgmt, chỉ đọc).

- «Số tin thêm khớp đếm SQL độc lập» → AC-3 (đếm trên bản chép DB máy thu, câu đếm viết thẳng trên `field_assertions` +
  `silver_labels`, không đọc view).
- «0 tin đi tìm mua hay không phải tin rao lọt lên» → AC-4.
- «Lọc và sắp theo m² không đổi với tin có số» → AC-5.

## Hỏi ở Cổng Phạm vi

- Hỏi-1 (khó đảo: ra người dùng thật) — hiện tin có dải trên Invest? Khuyến nghị có (tới 388 bán, 2.066 thuê).
- Hỏi-2 — bậc B1 nhận dải là có diện tích? Khuyến nghị không (tin dải là B0 có nhãn).
- Hỏi-3 — hiện tin thuê có dải (thử ngược trúng 82,6 %, bán 88,6 %)? Khuyến nghị có.
- Hỏi-4 — hiện dải mức phân khu với nhãn «theo phân khu»? Khuyến nghị có.
- Hỏi-5 (khó đảo: ghi ra cloud) — lời riêng: tạo bảng cloud `offer_area_band`, cấp `sync_swap` SELECT/INSERT/DELETE, cho sync ghi.
  Khuyến nghị có, áp sau gộp theo `ap.md`; lùi REVOKE, DROP TABLE.

## Known limits

- Dải là số môi giới ghi (thông thuỷ / tim tường lẫn nhau); nhãn «suy ra» nói điều đó, không chia cơ sở đo.
- Lọc ý định dựa trên nhãn `silver_labels` (2.308/2.454 tin có nhãn); tin chưa có nhãn đi qua như tin rao.

## Notes

- Migration local 158 do GS cấp (02/12). Phụ thuộc GC2 gộp trước (cột `value_low`, rule `dtsr-*`).
- Known limits — chọn ở Cổng Bằng chứng 2026-12-05:
  - Ngoài-1: Tin S03 mà model đọc hỏng (nhãn «unknown») bị loại khỏi cổng như tin không phải rao, dù có dải; hôm nay 0 tin.
  - Ngoài-2: Danh sách tin qua API của app có `areaM2` rỗng kèm trường mới `areaBand` cho tin dải; bên đọc giả định luôn có m² sẽ hiển thị sai.
  - Ngoài-3: Đêm số tin dải giảm mạnh thì chốt «bảng co quá mức» dừng lượt đồng bộ, cổng giữ số cũ tới khi người vận hành gỡ.
  - Ngoài-4: Tin S03 trùng mã bài với bài nguồn khác mang nhãn khác «rao» sẽ không hiện dải; chưa đếm được ca nào.
  - Ngoài-5: Tờ áp chưa nói thẳng migration 168 chỉ áp ở máy thu, không lên cloud.
  - Ngoài-6: Chú thích đầu `gc3-ui-db.sh` còn ghi «áp 154 và 158», thiếu 168.
  - Ngoài-9: Thước và probe đo mở giao dịch ngoài khối bắt lỗi; lỗi giữa chừng có thể để lại giao dịch hỏng và che lỗi gốc trong nhật ký đo.
  - Ngoài-10: Ca chiều đỏ của DTD-2 đo hai ảnh chụp khác nhau, có thể đỏ sai khi chạy trên DB đang nạp.
