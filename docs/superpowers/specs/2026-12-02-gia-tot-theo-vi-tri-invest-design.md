# CG14 — Chọn dự án và độ tin cậy cho căn giá tốt trên Invest (thiết kế)

Hồ sơ: `_acceptance/gia-tot-theo-vi-tri-invest/`. Hàng CG14, mốc MS5c (10/12). Cổng Đáng: Mạnh «CG14 build» 02/12 (qua phiên GS).
Hạng T3: ra người dùng thật trên cổng Invest.

## 1. Đã có, còn trống

CG7 (gộp 30/11) đã giao trên trang Bán, Cho thuê: công tắc «Chỉ căn giá tốt (N)», sắp mặc định «Giá tốt nhất», thẻ ghi «So với N căn
ở {dự án} · thấp hơn trung vị X%», dấu «Chưa xác minh», «Cần xác minh» đứng cuối, gom «+N tin tương tự»; lọc phường, loại hình,
giá, diện tích, phòng ngủ, có số đều áp được. HG1 thêm câu so cho mọi tin có hạng trên Trang tin.

Câu giao CG14 còn hai phần làm được ở đợt này:

1. **Chọn vị trí là dự án.** Trang chỉ lọc được theo phường; nhà đầu tư hỏi «ở dự án B căn nào giá tốt» (mỏ neo 14/11) phải lướt cả
   thị trường. Bản chép máy thu M5 02/12 (câu đếm CG7, chỉ đọc): 1.960 tin giá tốt ở 242 dự án — TP.HCM 172 dự án (thuê) và 116
   (bán), Đà Nẵng 9 và 7, Hà Nội 3 và 2, Hưng Yên 1. **Định nghĩa duy nhất** của «tin giá tốt hiện được» là câu đếm CG7
   `_acceptance/can-gia-tot-tren-invest/probes/dem-gia-tot.sql` (điều kiện hiện công khai TR1 + nhãn `gia-tot` cấp dự án, dưới trung
   vị ≤ 50%) — đúng tập loader CG7 trả. Ô cơ hội ghi 2.866 tin, 246 dự án là câu đếm thô lúc mở ô: chỉ lọc cửa sổ 30 ngày và nguồn,
   không lọc loại hình, giá, diện tích và trần 50%, nên rộng hơn tập hiện thật; không phải tin bị giấu.
2. **Độ tin cậy của phép so.** Thẻ ghi N nhưng không nói N đủ hay mỏng. Mọi tin giá tốt có N ≥ 10 (luật 09/11: dưới 10 căn không
   gắn nhãn). Phân bố: N 10–19: 795 tin · 20–49: 490 · ≥ 50: 675.

Không làm ở đợt này: dấu «Đã xác minh» — DB máy thu chưa có bảng kết quả xác minh nào (CG5 chưa có kết quả gọi), nên không có dữ
liệu để hiện; các thông số tầng, diện tích suy ra, hướng, view, nội thất, ảnh là hàng riêng (VT1, CG12, AC1…).

## 2. Thiết kế

### 2.1 Bộ lọc «Dự án» trong chế độ giá tốt

- Tham số URL `project=<id>,<id>` (mã nút `asset_nodes`, nhiều giá trị như `ward`). `parseOfferFilters` nhận danh sách số nguyên
  dương, bỏ giá trị lạ. `OfferFilters.projects: string[]`.
- Điều kiện chỉ áp khi `deal` bật: `h.nut = ANY($n::text[])` trên phép nối `DEAL_JOIN` (dòng hạng cấp dự án, nhãn giá tốt). Khi
  `deal` tắt tham số bị bỏ qua (giữ nguyên trên URL để bật lại không mất). Lý do chỉ ở chế độ giá tốt: tên dự án của tin hôm nay
  chỉ có từ dòng hạng cấp dự án (khoảng 11% tin hiện được); lọc dự án ở chế độ thường sẽ giấu phần lớn tin của dự án ấy mà không
  báo (Hỏi-1).
- Danh sách lựa chọn: `getOfferDealProjects(marketId, kind)` — mỗi dự án có ít nhất một tin giá tốt hiện được trong thị trường ×
  loại tin, kèm tên nút và số tin trước gom; sắp theo tên. Dự án nút không tên bị loại (không đoán tên). Thanh lọc thêm trường
  «Dự án» (cùng khuôn chọn nhiều như «Phường», mô tả mỗi lựa chọn «N căn giá tốt»), chỉ hiện khi `deal` bật.
- Số trên công tắc «Chỉ căn giá tốt (N)», tổng và gom AC-5 của CG7 áp trên tập đã lọc dự án như mọi bộ lọc khác: lọc dự án chạy
  TRƯỚC bước gom (điều kiện nằm trong `whereOf`, gom chạy trên tập đã lọc) — một người bán có tin ở hai dự án thì chọn dự án nào
  thấy tin của dự án ấy; đổi dự án về trang 1.
- Mã dự án trên URL không có trong danh sách lựa chọn (tin đã hết hạn hay mất nhãn, mã của thị trường khác): danh sách rỗng, chip
  và chữ trống lấy tên từ `asset_nodes` khi nút có tên, không thì ghi «dự án đã chọn» — không bao giờ chuỗi rỗng hay «undefined».
- Chọn dự án mà sau bộ lọc khác không còn tin: trạng thái trống «Chưa có căn giá tốt ở {tên dự án}» kèm nút «Xem mọi dự án» (bỏ
  tham số `project`).

### 2.2 Độ tin cậy trên dòng lý do

- Hàm thuần `dealConfidence(n)`: `n ≥ 50` → «cao», `20 ≤ n < 50` → «trung bình», `10 ≤ n < 20` → «thấp» (Hỏi-2). n < 10 không xảy
  ra với tin giá tốt; hàm trả `null` và dòng lý do giữ nguyên.
- Dòng lý do của khối giá tốt (thẻ và Trang tin, cùng một thành phần `OfferDealBlock`): «So với {n} căn ở {dự án} · thấp hơn trung
  vị {X}% · độ tin cậy {mức}». Chữ thường, không Badge mới, không màu trạng thái — mức chỉ là chữ trung tính.
- Lời giải thích «Giá tốt» (popover hiện có) và trang Phương pháp `#gia-tot` thêm một câu: độ tin cậy theo số căn đem so.
- CONTEXT.md: sửa mục «Độ tin cậy» — thêm nghĩa trên căn giá tốt (theo số căn của nhóm so, ba mức, ngưỡng 20 và 50), cùng commit.

### 2.3 Không đổi

Thứ tự, tổng, công tắc, Badge, dòng vị trí ở chế độ thường; luật chấm hạng và ngưỡng của 422; data-api; `sync-cloud`; DDL. Mọi
cột mới đều đọc từ bảng đã lên cloud (`offer_price_rank`, `asset_nodes`).

## 3. Đo

- Lược đồ tạm (test): ma trận dự án × bộ lọc × chế độ, ma trận n → mức, trạng thái trống, rò dữ liệu, đột biến trên bản sao loader
  và hàm mức (bản sao ra `app/tests/_cg14-mut/`, bài học CG7b).
- Bản chép máy thu M5 (chỉ đọc): với mỗi thị trường × loại tin, mỗi dự án trong danh sách lựa chọn — số tin loader trả khi lọc dự án
  bằng câu đếm độc lập theo `nut`; tổng các dự án bằng số trên công tắc trước gom; số dự án bằng câu đếm; mức độ tin trên dòng loader
  khớp n của dòng hạng.
- Cloud sau triển khai (`not-run` trong lượt chấm): số dự án chọn được ≥ 200 (ngưỡng ô cơ hội) và lệch 0 với câu đếm.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: trang Bán (hay Cho thuê) của một thị trường → bật «Chỉ căn giá tốt» → thanh lọc hiện «Dự án» → chọn một dự án → danh
  sách chỉ còn căn giá tốt của dự án đó, sắp «Giá tốt nhất», mỗi thẻ ghi «So với N căn … · độ tin cậy {mức}» → bấm «Xem số» hay mở
  Trang tin (điểm ra: Trang tin, «Xem số»).
- Biên: dự án có một căn; chọn hai dự án; dự án mà bộ lọc giá làm rỗng; tắt «Chỉ căn giá tốt» khi đang chọn dự án (danh sách về
  chế độ thường, trường «Dự án» ẩn, tham số giữ để bật lại); mã dự án lạ trên URL (bỏ qua).
- Lỗi & quay lại: lỗi tải danh sách → Alert «Thử lại» hiện có của vùng tin rao; trống → «Xem mọi dự án».

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Trang Bán / Cho thuê (chế độ giá tốt) | Tìm căn giá tốt trong dự án mình quan tâm | Từ menu Bán, Cho thuê / tới Trang tin, «Xem số» |
| Trang tin | Đọc lý do giá tốt kèm độ tin cậy | Từ thẻ / về danh sách |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-offers-deal-project-loading | Bán / Cho thuê | Skeleton lưới thẻ đang có | Chờ |
| ST-offers-deal-project | Bán / Cho thuê | Chip «Dự án: {tên}», thẻ căn giá tốt của dự án, «Chỉ căn giá tốt (N)» theo dự án | Mở Trang tin, «Xem số», đổi dự án |
| ST-offers-deal-project-empty | Bán / Cho thuê | «Chưa có căn giá tốt ở {tên dự án}» + nút «Xem mọi dự án» | Bỏ lọc dự án |
| ST-offers-deal-no-projects | Bán / Cho thuê | Thị trường chưa có căn giá tốt: trạng thái trống CG7 «Chưa có căn giá tốt ở {thị trường}», không có trường «Dự án» | «Xem tất cả tin» |
| ST-offers-normal | Bán / Cho thuê | Như trước hàng, không có trường «Dự án» | Bật «Chỉ căn giá tốt» |
| ST-offers-error | Bán / Cho thuê | Alert lỗi + «Thử lại» (đang có) | Thử lại |
| ST-listing-deal-confidence | Trang tin | Khối giá tốt CG7, dòng lý do có «· độ tin cậy {mức}» | Đọc, «Xem số» |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- `project` nhiều giá trị, phân cách dấu phẩy; chỉ áp khi `deal=1`; đổi dự án về trang 1; mã không phải số nguyên dương bị bỏ.
- 390 px: chip «Dự án» xuống dòng như các chip lọc khác, không cuộn ngang; dòng lý do xuống tối đa ba dòng, không cắt số.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| Thanh lọc `filters` (ReUI) trong `OffersExplorer` | dùng | Thêm một trường cùng khuôn «Phường» |
| `OfferDealBlock` | mở rộng | Thêm vế độ tin cậy vào dòng lý do đang có |
| Trạng thái trống vùng tin rao (`Empty` đang dùng) | dùng | Chữ và nút mới cho dự án rỗng |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: màn đã là danh sách thẻ → Trang tin (CG7, TR1); hàng chỉ thêm một bộ lọc và một vế chữ, không đổi khuôn — luồng hiển nhiên,
không tra mẫu.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Nhà đầu tư đang chọn căn |
| Việc chính | Tìm căn giá tốt trong một dự án cụ thể và biết phép so có chắc không |
| Tần suất | mỗi tuần |
| Số bản ghi | vài chục (mỗi dự án) tới hàng trăm (cả thị trường) |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->
