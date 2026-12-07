# Thiết kế CG11 — Giá tốt cấp toà và phân khu (gia-tot-cap-toa)

Hàng CG11 của `docs/plan/lo-trinh.json`, mốc MS3 «S03 tới toà». Dãy P1, đợt dot0-cam-mau. Viết 01/12/2026.

## 1. Bài toán và đích

Người vận hành mở một toà trên `/ops/deals` và thấy căn nào rẻ trong chính toà đó, so với căn cùng loại (và cùng số phòng ngủ
khi đủ căn). Toà chưa đủ căn thì tin lùi lên phân khu, rồi dự án, và trang ghi rõ vì sao lùi. Lọc được theo dải tầng.

Đích MS3, Mạnh chốt 30/11 câu 3 = (A), ROADMAP §3: ô 1 là tin căn hộ S03 có **toà hoặc phân khu**. Ô 2 là tin có hạng cấp
toà hoặc phân khu, đích **từ 50% số tin ở ô 1**. Tầng là bộ lọc, chỉ đếm. Ô 2 (`building_ranked` của `600_data_flow.sql`)
hiện bằng 0.

Định nghĩa «giá tốt» (Mạnh 09/11, ROADMAP §3 mục 42) áp nguyên ở cấp toà và phân khu, không đổi:
- nhóm từ 10 phiếu;
- nhãn khi giá ≤ p20 của nhóm **và** dưới trung vị từ 5%;
- mỗi căn một phiếu;
- tầng, hướng, nội thất là bộ lọc, không chia nhóm.

## 2. Số đo trước khi viết mã (bảng phủ ca, DB máy thu, giao dịch chỉ đọc, 01/12)

| Chiều × giá trị | Số tin | Ai đọc đầu ra này phía sau |
|---|---|---|
| Tin S03 căn hộ `offer_building.status = gan` (ô 1) | 5.232 (toà 3.566 · vùng 1.666) | thước MS3, `/ops/deals` |
| `xung_dot` | 52 (không chấm cấp toà) | — |
| Tin toà mà nút vùng của toà là subzone · project · building | 3.288 · 15 · 264 | bước tìm phân khu |
| Tin vùng mà nút là subzone · building (không có dòng `buildings`) | 1.335 · 331 | bước tìm phân khu |
| Nhóm toà bán gia-m2 ≥10 · 5–9 · <5 (chưa gom phiếu) | 25 nhóm/1.051 tin · 19/132 · 47/99 | 424 |
| Nhóm toà thuê giá tháng ≥10 · 5–9 · <5 (chưa tách PN) | 55/1.565 · 24/161 · 26/65 | 424 |
| Nhóm toà thuê gia-m2 ≥10 · 5–9 · <5 | 4/73 · 9/55 · 54/101 | 424 |
| Nhóm vùng bán gia-m2 ≥10 · 5–9 · <5 | 7/225 · 8/49 · 7/16 | 424 |
| Nhóm vùng thuê giá tháng ≥10 · 5–9 · <5 | 16/953 · 1/5 · 6/13 | 424 |
| Tầng biết: `offer_unit.floor` · `floor_raw` một–hai chữ số | 64 · 200 trên 5.232 | bộ lọc dải tầng |
| Hạng hiện có trong `offer_price_rank` của ô 1 | gần hết `cap = du_an`; không hạng: 539 | không đổi (lối B) |

Ước thô ô 2 nếu chỉ chấm nhóm từ 10 phiếu (chưa gom phiếu, chưa tách PN): khoảng 3.900/5.232 = 75%. Tin toà lùi lên phân khu
cha còn tăng thêm. Đích 50% là 2.616 tin. Số thật đo ở AC-9.

Ô bỏ, kèm lý do:
- Tin S06, S01 không có `offer_building`, nên không có cấp toà. Ngoài phạm vi: nối tin S06 vào toà là hàng khác.
- 331 tin vùng trỏ nút `building` không có dòng `buildings`: không có cấp toà; được chấm ở phân khu tổ tiên gần nhất nếu có.

## 3. Quyết định đã chốt

- **D1 (GS chốt 01/12, lối B):** hạng cấp toà và phân khu ghi vào bảng mới `offer_price_rank_toa` (migration 147, số do sổ
  GS cấp). `offer_price_rank` giữ nguyên dòng cấp dự án/phường từng byte. Năm bên đọc `cap = 'du_an'` không đổi: app
  `deals.ts`, `/api/v1/deals`, data-api `listings.ts`, `423`, `425`. Nhờ vậy đường MS5a lên cloud (CG7, VT0, HG1, VT1)
  không đổi. Giá: mỗi tin có hai hạng (dự án và toà/phân khu), nên màn luôn nói đang hiện hạng cấp nào. Lùi bằng cách xoá
  bảng. Lối A (một dòng mỗi tin ở cấp mịn nhất, thêm cột dự án, sửa năm bên đọc) bị loại vì giẫm MS5a. Mạnh muốn A thì sửa ở
  Cổng Phạm vi.
- **D2:** cấp chọn cho tin có toà là toà khi nhóm toà ≥ 10 phiếu. Không thì phân khu khi nhóm phân khu ≥ 10, ghi
  `ly_do = toa-duoi-10`. Không thì dòng không số, `ly_do = toa-pk-duoi-10`, và trang đọc hạng dự án như cũ. Không có ca «5–9
  có số không nhãn» ở cấp toà, phân khu: cấp dự án đã gánh ca đó (CG10).
- **D3:** phân khu của tin là nút `subzone` gần nhất đi lên từ:
  - nút vùng của toà (`v_toa_nut_vung.region_node_id`) với tin gắn toà;
  - `offer_building.subzone_node_id` với tin gắn vùng.
  Không có tổ tiên subzone thì không có cấp phân khu. Nhóm phân khu gom MỌI phiếu trong phân khu: tin gắn vùng và tin của mọi
  toà trong phân khu, kể cả toà đã đủ 10 — cùng cách nhóm dự án của 422 gom mọi phường của dự án; nhóm không phụ thuộc toà nào
  đã đủ căn.
- **D4:** nhóm, PN và phiếu chép luật 422:
  - nhóm = (nút × loại × bán/thuê), thêm PN khi nhóm PN ≥ 10; không thì so cả nhóm và ghi `pn_lui = true`;
  - thuê thiếu m² so giá tháng × PN (QĐ4);
  - phiếu = căn (`property_offers`), tin thấy sau cùng làm đại diện;
  - tin loại ra theo luật 422 (`chua-ro-loai`, `thieu-gia`, `ngoai-khoang`, `phi-ly`…) không có dòng.
  `ly_do` chỉ mang lý do lùi; `pn_lui` là cột riêng.
- **D5:** tầng của tin = `offer_unit.floor` khi `status = gan`; không thì `floor_raw` khi là số 1–2 chữ số; còn lại NULL.
  Ghi kèm `tang_nguon` (`danh-ba` | `tin`). Tầng là bộ lọc, không chia nhóm (mục 42).
- **D6:** `xep-hang-gia.mjs` chạy 424 sau 422, trong cùng giao dịch.
  - DB thiếu view `offer_building`, hay chưa áp 147 → in đúng một dòng rồi bỏ; `offer_price_rank` y như trước.
  - Dò bằng `to_regclass` theo search_path, không ghi `public.` (bài học #456).
- **D7:** `600_data_flow.sql`: `building_ranked` đếm DISTINCT tin S03 căn hộ, `offer_building.status = gan`, có `hang_pct`
  trong `offer_price_rank_toa` (toà + phân khu, đích MS3 (A)) — cùng tập lọc với ô 1 để tỉ lệ không bị thổi bởi tin khác loại.
  `project_ranked` không đổi.
- **D8:** bảng mới chỉ ở máy thu, không lên cloud (không chạm `sync-cloud.mjs`; DDL cloud cần lời riêng của Mạnh). Ops trên
  cloud không có bảng thì màn không lỗi và không hiện hạng cấp toà.

## 4. Thiết kế

- `db/migrations/147_offer_price_rank_toa.sql`:
  - bảng `offer_price_rank_toa`, khoá `offer_id` FK `sale_offer_records` ON DELETE CASCADE;
  - cột: `kind`, `property_type`, `bedrooms`, `thuoc`, `gia_tri`, `cap` CHECK (`toa`, `phan_khu`) hoặc NULL, `nut`,
    `building_key`, `subzone_node_id`, `pn_nhom`, `pn_lui`, `n`, `trung_vi`, `p20`, `hang_pct`, `duoi_trung_vi_pct`;
  - `nhan` CHECK `gia-tot`, `ly_do` CHECK (`toa-duoi-10`, `toa-pk-duoi-10`) hoặc NULL;
  - `tang`, `tang_nguon`, `computed_at`, `run_id`;
  - index `(cap, nut)`;
  - idempotent (`IF NOT EXISTS`). RESO: bảng tính sẵn nội bộ, không phải field dữ liệu tin, nên không thêm field RESO.
- `pipeline/sql/424_offer-price-rank-toa.sql`: một câu INSERT; tham số `$1` run_id, `$2` tin phi lý (như 422).
- `pipeline/xep-hang-gia.mjs`: thêm `SQL_424` và bước 424 (D6), có tham số `sql424` cho ca đột biến.
- `app/src/lib/deals.ts` và `deals-chi-tiet.ts`:
  - `getHangToa(offerId)`;
  - `getDealsToa({ building | subzone, floor })`: mỗi căn một dòng, xếp theo `hang_pct`;
  - `parseFloor('a-b')`;
  - câu chứng minh cấp toà, phân khu;
  - chữ lý do lùi.
  Bảng vắng → rỗng, không ném.
- `app/src/app/ops/deals/page.tsx` và `[offerId]`:
  - chế độ `?building=<key>`, `?subzone=<id>`, kèm `&floor=a-b`;
  - trang một căn thêm khối «Hạng cấp toà» hay «Hạng cấp phân khu»: câu, nhãn, link tới danh sách toà; tin lùi thì dòng lý do.
- `CONTEXT.md`: thuật ngữ «Hạng cấp toà», «Hạng cấp phân khu», «Dải tầng» (nhãn · code · định nghĩa).

Vùng mã cần khai thêm ở Cổng Phạm vi, ngoài `ranh_gioi` của hàng:
- `db/migrations/147_*`
- `pipeline/xep-hang-gia.mjs`
- `pipeline/sql/600_data_flow.sql`
- `pipeline/scripts/gia-tot-toa*`
- `pipeline/tests/so-moc-s03.itest.mjs` (ca building_ranked)
- `app/tests/gia-tot-toa*`
- `CONTEXT.md`
- `_acceptance/config.yaml`: bốn khoá `cg11_db`, `cg11_doc`, `cg11_ranh`, `cg11_do`

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: trang một căn → khối «Hạng cấp toà» → bấm tên toà → `/ops/deals?building=<key>` (danh sách căn giá tốt của toà) →
  chọn dải tầng → danh sách chỉ còn căn biết tầng trong dải (điểm ra: trang một căn của căn khác).
- Biên:
  - toà có thật mà 0 hạng → trạng thái «Toà chưa đủ căn để xếp hạng» kèm link lên phân khu và dự án;
  - lọc tầng ẩn mọi căn → trạng thái trống kèm «Bỏ lọc tầng»;
  - Ops trên cloud (bảng vắng) → không có khối toà, không lỗi.
- Lỗi & quay lại: khoá toà lạ → «Không tìm thấy toà» kèm «Bỏ lọc toà»; dải tầng sai dạng → bỏ qua lọc, dòng báo «Dải tầng
  không hợp lệ».

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| /ops/deals?building= | Xem căn rẻ trong một toà | trang một căn / trang một căn khác |
| /ops/deals?subzone= | Xem căn rẻ trong một phân khu | trang một căn / trang một căn khác |
| /ops/deals/[offerId] (khối mới) | Thấy căn này rẻ thế nào so với căn cùng toà | danh sách / danh sách toà |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-deals-toa-loading | /ops/deals?building= | Skeleton bảng (loading.tsx có sẵn) | chờ |
| ST-deals-toa-co-hang | /ops/deals?building= | Tiêu đề «Toà <tên> · <dự án>», nhãn «Hạng cấp toà», mỗi căn một dòng | mở trang một căn |
| ST-deals-toa-khong-thay | /ops/deals?building= | «Không tìm thấy toà» | Bỏ lọc toà |
| ST-deals-toa-chua-du | /ops/deals?building= | «Toà chưa đủ căn để xếp hạng» + link phân khu, dự án | đi lên cấp trên |
| ST-deals-toa-loc-tang-rong | /ops/deals?building=&floor= | «Không căn nào biết tầng trong dải a–b» + số căn ẩn vì chưa rõ tầng | Bỏ lọc tầng |
| ST-deals-toa-tang-sai | /ops/deals?building=&floor=x | Dòng báo «Dải tầng không hợp lệ», danh sách không lọc | sửa dải |
| ST-can-hang-toa | /ops/deals/[offerId] | «So với N căn cùng toà <tên> (<dự án>), cùng loại …» + «Giá tốt» khi có | mở danh sách toà |
| ST-can-hang-lui | /ops/deals/[offerId] | «Toà chưa đủ 10 căn — so ở cấp phân khu <tên>» hoặc «… so ở cấp dự án» | — |
| ST-can-khong-bang | /ops/deals/[offerId] | Không có khối toà (cloud, bảng vắng) | — |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- `floor` nhận `a-b` (số nguyên 0–99, a ≤ b) hoặc `a` (một tầng); sai dạng thì bỏ qua và báo.
- Danh sách toà không cắt 30: giới hạn như chế độ dự án (SO_CAN_DU_AN).

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| DealsGrid, Badge reui, Empty, Button | dùng | Chế độ toà là bản sao chế độ dự án của CG10 |
| Ô nhập dải tầng | ghép (Input + Button trong form GET) | Lọc bằng tham số URL như các lọc có sẵn |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: màn `/ops/deals` và trang một căn đã là danh-sách-chi-tiết (CG10); chế độ toà nối vào cùng khuôn, không có khuôn khả dĩ thứ hai.

### 7. Thẻ việc

- Ai: người vận hành Ops · Việc: tìm căn rẻ trong một toà · Vào: trang một căn hay URL · Xong khi: thấy danh sách xếp hạng
  có câu so sánh · Dữ liệu: `offer_price_rank_toa`.
<!-- UX-SPEC-TEMPLATE>>> -->
