# DA13 · Trang dự án trên Invest (trang-du-an-invest)

Hàng DA13 (`docs/plan/lo-trinh.json`), mốc MS5b «Trang dự án trên Invest có thông tin nguồn» (14/12). Câu giao: người xem mở
trang một dự án trên Invest và thấy tên, quy mô, chủ đầu tư, pháp lý, huy hiệu trạng thái, toà, giá chủ đầu tư, quỹ căn, tin
đang rao. Chỉ dự án đạt tiêu chí mục 39 mở được trang, không đạt trả 404; số tin khớp đếm SQL; không có tên nguồn trong HTML;
slug mới trong CONTEXT.md.

Căn cứ: ROADMAP §3 mục 38 (thông tin dự án công khai, cả giá CĐT và quỹ căn S08), mục 39 (nhãn «Dự án», ba huy hiệu, tiêu chí
lên Invest; giá CĐT và quỹ căn chỉ ở trang dự án), mục 44 Hỏi-1 (siết: nguồn danh mục đã qua thẻ luật), mục 45 (chưa có trang
dự án trên Invest), mục 71 (cây danh bạ L1–L12), mục 72 (DA13 bỏ DA10, DA19 khỏi `dung_tren`). Số đo: `_acceptance/trang-du-an-invest/bang-phu-ca.md`.

## 1. Bài toán (đếm 04/12, DB máy thu, chỉ đọc)

- 660 nút `project`. Theo tiêu chí chặt (nguồn danh mục S08/S09/S10 đã qua thẻ luật hoặc người duyệt) có **101** dự án đạt,
  19 có tin (12.145 tin). Tính cả thẻ luật S06 thì **417** dự án đạt, 335 có tin (25.750 tin).
- Cloud hôm nay có: tên, slug, cây, phường (`asset_nodes`), toà (`registry_buildings`), nơi gắn tin (`offer_registry_link`).
- Cloud **không** có: bảng nối dự án (`project_links`, nên cloud không tự tính được tiêu chí), chủ đầu tư, pháp lý, quy mô, tiến
  độ (chỉ ở `stg_s08_project`), giá CĐT và quỹ căn (chỉ ở `stg_s08_inventory`, `v_s09_db_quy_can` — bảng thô, không được lên).
- S07 có 411 dự án ở stg nhưng 0 dòng nối; DA15 (kho thuộc tính dự án), DA20 (độ đủ hồ sơ) chưa làm.

## 2. Phương án (khuyến nghị)

**Một view hồ sơ dự án công khai dựng sẵn ở máy thu, sync-cloud chép thành bảng** — cùng khuôn VT1 (`148_gan_tin_len_cloud.sql`):

- Migration mới (số do giám sát cấp) tạo `VIEW project_public_profiles`: **một dòng mỗi dự án đạt tiêu chí** (§4), chỉ giá trị đã
  gom, không dòng thô. Cột:
  `project_node_id, slug, name, market_area_id, ward_area_id, subzone_count, investor, legal_status, project_scale,
  development_status, sales_status, status_badge, building_count, cdt_price_min_vnd, cdt_price_max_vnd, cdt_price_as_of,
  inventory_total, inventory_available, inventory_as_of, eligibility_basis`.
  Tên cột tiếng Anh theo RESO khi có: `DevelopmentStatus` (RESO Property), `SalesStatus` (extension mục 39), `BuilderName` →
  `investor`. Thuộc tính đọc qua MỘT CTE `thuoc_tinh` từ `stg_s08_project` (bản mới nhất mỗi dự án); khi DA15 có kho thuộc tính
  thì chỉ thay CTE này.
- `pipeline/sync-cloud.mjs`: thêm `project_public_profiles` vào `FILL`; ô chữ đi qua bộ che tên nguồn như mọi ô FILL; bộ soát
  rò (leak gate) thêm kiểm bảng không có cột/giá trị mang tên nguồn thật.
- DDL cloud: tệp catch-up `docs/ops/cloud-schema-catchup-<ngày>-trang-du-an.sql`, áp theo `ap.md` — **cần lời Mạnh**.
- App đọc bảng ấy (cloud) hoặc view (local) — cùng tên, như VT1. Trang: `app/src/app/(app)/[country]/[market]/projects/[projectSlug]/page.tsx`.

Lối đã loại:
- **Lát 1 chỉ dữ liệu đã có trên cloud** (tên, phường, toà, tin): không cần migration hay DDL, nhưng thiếu năm trong chín trường
  của câu giao, và cloud không tự tính được tiêu chí (bảng nối không lên). Giữ làm đường lùi nếu Mạnh không cho DDL trước mốc.
- **Đưa nguyên `stg_s08_*` lên cloud**: trái `pii-spl.md` (không sync nguyên bảng thô S08).
- **Chờ DA15 rồi đọc kho thuộc tính**: DA15 chờ s4, DA20 hoãn; mốc 14/12 không đợi được. CTE `thuoc_tinh` là chỗ nối lại.

## 3. Huy hiệu trạng thái

Một huy hiệu mỗi trang, theo thứ tự ưu tiên:
1. «Đang mở bán» — quỹ căn CĐT ở bản chụp mới nhất còn ít nhất một căn chưa bán (S08 `state = 'notSold'`, S09 trạng thái đang
   bán). `sales_status = 'OnSale'`.
2. «Đã bàn giao» — tiến độ nguồn thuộc tập {«Đã bàn giao», «Nhận sổ hồng ngay»}. `development_status = 'Complete'`.
3. Không huy hiệu — mọi ca còn lại. «Sắp mở bán» chưa có nguồn nào ở DA13 (đếm 0), nên không bao giờ hiện ở hàng này.
Bảng ánh xạ chữ nguồn → giá trị nằm trong `pipeline/mappings.yaml` (RESO-first, ADR-0011). Trạng thái bán S09 hôm nay chỉ có một
giá trị (`AVAILABLE`, 1.294 dòng); tiến độ S08 có chín chữ.

**Gộp khi một dự án có quỹ ở cả S08 và S09** (2 dự án trong 417, đếm 04/12): không cộng hai quỹ. Dùng nguồn có bản chụp mới
nhất; cùng ngày thì S08. Giá, quỹ và ngày `as_of` lấy trọn từ nguồn đã chọn, không trộn.

## 4. Tiêu chí mở trang (mục 39 siết mục 44)

Ba vế, đủ cả ba — tính trong view, không ở app:
- (a) có dòng nối `noi` của nguồn danh mục qua thẻ luật chưa đảo, hoặc dòng `noi-tay`, hoặc dòng `noi` của `s08_project_links`;
  biến thể Rộng tính cả thẻ luật S06 (Hỏi-2). Nút ứng viên S09 (`can_cu = 'ung-vien'`) không tính.
- (b) `area_ids` có một khu `submarket`.
- (c) có tin hiện công khai gắn dự án (`offer_registry_link.project_node_id`) hoặc quỹ căn CĐT.
Dự án không có dòng trong bảng → trang 404. Slug đúng mà thị trường trong URL sai → 308 sang URL đúng.

## 5. Phần độc lập và phần đứng trên hàng khác

| Phần | Đứng trên | Làm được ngay? |
|---|---|---|
| View hồ sơ + tiêu chí + huy hiệu (đọc stg S08/S09) | không | có |
| Thuộc tính dự án từ S07, S10–S16 | DA3, DA15, DAZ3 | không — DA13 chỉ S08 (+S09 quỹ căn) |
| Tin S06 gắn dự án (biến thể Rộng) | DA7, DS2 | đã có `offer_project` S06 16.004 tin; DA7/DS2 chỉ tăng phủ |
| Lên cloud | DN4 (danh bạ lên cloud) | `asset_nodes` đã lên; DA13 thêm một bảng, không chờ DN4 |
| Độ đủ hồ sơ (DA20) | DA20 | không — DA13 dùng tiêu chí riêng trong view (Hỏi-3) |

## 6. SPL

Không mã `S0x`, tên nguồn thật hay URL bài gốc trong HTML Invest; dòng nguồn trên trang chỉ ghi «theo danh mục chủ đầu tư, cập
nhật {ngày}». Tên dự án, chủ đầu tư, pháp lý là công khai (mục 38). Thêm trang vào `scripts/quet-ten-nguon-html.mjs` (`TRANG`).

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: thẻ tin hoặc Trang tin có tên dự án → bấm tên dự án → trang dự án: đầu trang (tên, huy hiệu, phường), hàng số (tin
  đang rao, toà, quỹ còn, giá CĐT), Thông tin dự án, Toà, Tin đang rao (Bán | Cho thuê) → mở một tin (điểm ra: Trang tin)
- Biên: dự án không có thông tin CĐT → các ô ghi «Chưa có thông tin», không ẩn khối; không toà → khối Toà ghi «Chưa có danh sách
  toà»; không tin ở loại đang chọn → trạng thái trống có nút sang loại kia; nhiều hơn 24 tin → phân trang
- Lỗi & quay lại: slug không đạt → trang 404 của Invest có nút về thị trường; lỗi tải vùng tin → lỗi tại chỗ có «Thử lại»

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Trang dự án | đọc hồ sơ một dự án và chọn tin để mở | thẻ tin, Trang tin, tìm kiếm ⌘K / Trang tin |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-du-an-day-du | Trang dự án | huy hiệu, bốn ô số, Thông tin dự án đủ ô, Toà, lưới tin | mở tin |
| ST-du-an-thieu-cdt | Trang dự án | ô Chủ đầu tư, Pháp lý, Quy mô, Giá CĐT, Quỹ căn ghi «Chưa có thông tin» | đọc tin |
| ST-du-an-khong-toa | Trang dự án | khối Toà: «Chưa có danh sách toà của dự án này» | đọc tiếp |
| ST-tin-loading | Trang dự án | Skeleton lưới thẻ đúng bố cục | chờ |
| ST-tin-empty | Trang dự án | «Chưa có tin bán ở {dự án}» + nút «Xem tin cho thuê» (và ngược lại) | đổi loại |
| ST-tin-error | Trang dự án | lỗi tại chỗ «Không tải được tin» + «Thử lại» | thử lại |
| ST-du-an-404 | 404 | «Không tìm thấy dự án» + nút «Về {thị trường}» | về thị trường |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Bán | Cho thuê là `?kind=sale|rent`, trang là `?page=n`; đổi loại về trang 1. 390 px: hàng số thành lưới 2×2, khối Thông tin một cột
- Tên dự án trên thẻ tin và Trang tin thành liên kết tới trang dự án khi dự án đạt tiêu chí (chỉ khi có dòng hồ sơ)

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| `PageHeader` (`components/page/page-header.tsx`) | dùng | khung trang bắt buộc, breadcrumb thị trường → Dự án |
| `StatTiles` (`components/page/stat-tiles.tsx`) | dùng | hàng bốn ô số như Trang tin |
| `reui/frame` + lưới `dl` | ghép | Thông tin dự án, Toà — cùng khuôn Thông số của `offer-body.tsx` |
| `reui/badge` | dùng | huy hiệu trạng thái (`success-light`, `secondary`) |
| `OfferCard` (`components/listing/offer-card.tsx`) | dùng | lưới tin như trang Bán |
| `ui/tabs`, `ui/pagination`, `ui/empty`, `ui/skeleton`, `RegionError` | dùng | Bán/Cho thuê, phân trang, ba trạng thái vùng |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: một-cột-cuộn
Căn cứ: trang hồ sơ một bản ghi, cùng archetype «Record detail» của Trang tin và trang thị trường (`routes.md`); luồng hiển nhiên.
### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Nhà đầu tư |
| Việc chính | xem một dự án có đáng xem tiếp không (pháp lý, giá CĐT, quỹ còn) và mở tin đang rao trong dự án |
| Tần suất | mỗi ngày |
| Số bản ghi | hàng trăm trở lên |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->

## 7. Kế hoạch ReUI (7 dòng)

1. Bề mặt: operational (Invest, `(app)/**`).
2. Archetype: Record detail.
3. Họ khung: Frame-led (PageHeader + StatTiles + các Frame), không Card trong Frame.
4. Mật độ: mặc định.
5. Vùng từ trên xuống: PageHeader (breadcrumb `{thị trường} / Dự án`, tiêu đề tên dự án, mô tả «{phường}, {thị trường}», huy hiệu ở
   actions) → StatTiles (Tin đang rao · Toà · Căn CĐT còn · Giá CĐT) → Frame «Thông tin dự án» (Chủ đầu tư, Pháp lý, Quy mô, Tình
   trạng, Phân khu, dòng nguồn) → Frame «Toà» (lưới tên toà) → Frame «Tin đang rao» (Tabs Bán | Cho thuê, lưới `OfferCard`, phân trang).
6. Trạng thái: Thông tin, Toà dựng phía máy chủ (404 khi không có hồ sơ); vùng Tin có Skeleton, Empty có hành động, RegionError có
   «Thử lại».
7. Motion: không.

## 8. Câu hỏi ở Cổng Phạm vi

- Hỏi-1 (khó đảo, DDL cloud): làm view hồ sơ công khai + sync-cloud + DDL cloud (đủ chín trường) hay lát 1 chỉ dữ liệu đã có
  trên cloud (bốn trường)? Khuyến nghị: view hồ sơ.
- Hỏi-2: thẻ luật S06 có tính là «nguồn danh mục» của tiêu chí không? Chặt 101 trang (19 có tin), Rộng 417 (335 có tin).
  Khuyến nghị: Rộng — S06 du_an là danh mục dự án của một trang rao, thẻ luật S06 Mạnh đã xem mẫu; trang thiếu CĐT ghi «Chưa có
  thông tin».
- Hỏi-3: tiêu chí hiển thị tính trong view của DA13 thay vì đọc bảng độ đủ hồ sơ của DA20 (chưa có); DA20 sau này thay CTE tiêu
  chí. Khuyến nghị: đồng ý.
- Hỏi-4: slug `projects`, URL `/vn/<thị trường>/projects/<slug dự án>`. Khuyến nghị: đồng ý.
- Hỏi-5: giá CĐT S16 (3 dự án) chưa lên Invest ở DA13 (hồ sơ nap-s16 đã chốt không đưa giá S16 thành giá); chỉ S08, S09.
- Hỏi-6: luật huy hiệu §3 («Đang mở bán» thắng «Đã bàn giao»; «Đã hoàn thiện» không tính là đã bàn giao).
