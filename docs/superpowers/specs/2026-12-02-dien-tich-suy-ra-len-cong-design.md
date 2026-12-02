# GC3 — Diện tích suy ra lên cổng Invest (dien-tich-suy-ra-len-cong)

Hàng GC3, đợt `gan-can-s03-0411`, mốc MS5c (10/12). Cổng Đáng: Mạnh «GC3 build» (02/12). Đứng trên GC2 (phát biểu dải
`living_area` rule `dtsr-*`, cột `value_low`, migration 154). Nhận phần Invest và đồng bộ cloud mà CG16 tách ra (Hỏi-1 của
`khoang-gia-m2-suy-ra`, Mạnh 19/11).

## Vấn đề

Cổng Invest chỉ hiện tin có m² (`VISIBLE`, `app/src/lib/offers-public.ts:38`). Đo 02/12 trên DB máy thu (chỉ đọc), tin S03 đủ
loại tin, giá > 0, có phường: bán 2.986 có m² · 1.197 thiếu; thuê 1.182 có m² · 5.153 thiếu. Theo dải của GC2 (nhóm ≥ 5 tin có
số, p10–p90), số tin thiếu m² có dải: bán 388 (trục 1 · toà 89 · phân khu 298), thuê 2.066 (1 · 496 · 1.569). Trong đó 4 tin thuê
có bài gắn nhãn «đi tìm» (`silver_labels.listing_intent = 'inquiry'`); 2.308/2.454 tin có nhãn ý định.

## Thiết kế

### 1. Máy thu — view `offer_area_band` (migration 158, GS cấp 02/12)

Một dòng mỗi tin S03 sống có phát biểu dải sống: `offer_id`, `area_low` (= `value_low`), `area_high` (= `value`), `muc`
(`truc|toa|phan_khu`), `n`, `rule_id`. Tin nhiều post: lấy dòng của post có `id` phát biểu nhỏ nhất (GC2 bảo đảm các post của một
tin cùng dải). Loại tin có bất kỳ bài nào gắn nhãn khác `offer` trong `silver_labels.listing_intent` (`inquiry`, `not_listing`,
`unknown`) — lời hàng: «0 tin đi tìm mua hay không phải tin rao lọt lên»; nhãn chỉ ở máy thu nên lọc ngay tại nguồn. Đo 02/12
trên tin có dải: bán offer 371 · không nhãn 17; thuê offer 1.932 · inquiry 4 · unknown 1 · không nhãn 129. Tin không nhãn đi qua. Tin có `area_m2 > 0` không có dòng.

### 2. Cloud — bảng `offer_area_band`

Bảng cùng cột (DDL `docs/ops/cloud-schema-catchup-2026-12-0x-offer-area-band.sql`, không khoá ngoại, REVOKE anon/authenticated như
`offer_price_rank`), quyền `sync_swap` SELECT, INSERT, DELETE ở tệp GRANT riêng. `pipeline/sync-cloud.mjs`: thêm vào `FILL` sau
`offer_price_rank`, `CHILD_OF_LIVE` (`offer_id` → `sale_offers`), `BANG_TUY_CHON` (vắng trên cloud thì lượt sync bỏ qua có cảnh
báo). Áp DDL, GRANT, ghi dữ liệu cloud là lời riêng của Mạnh (Hỏi-5), chạy SAU khi PR gộp theo `ap.md`.

### 3. App — điều kiện hiện

- `VISIBLE` nhận `(o.area_m2 > 0 OR EXISTS (SELECT 1 FROM offer_area_band b WHERE b.offer_id = o.offer_id))` khi bảng có mặt
  (dò `to_regclass` một lần như `offer_price_rank`, `offers-public.ts:91-93`); bảng vắng → điều kiện cũ từng byte.
- Lọc m² (`area_min/max`) giữ nguyên câu `o.area_m2 >= / <=`: tin chỉ có dải tự rơi khỏi lọc (không vào lọc diện tích).
- Sắp `perm2-asc` giữ `price_perm2 ASC NULLS LAST`: tin dải đứng cuối.
- `toPublicOffer`: `areaM2` giữ `null` (không đổi thành 0), thêm `areaBand: { low, high, muc } | null`.
- `DEAL_GROUP` (`:87-88`): khoá có `round(area_m2)` → tin dải dùng `'dai:' || offer_id` để không dồn chung một nhóm.
- Tin tương tự (comps, `:420`): tin dải không có comps (trả rỗng), không suy diện tích để tìm tin giống.
- Bậc dữ liệu B1 (`data-level.ts`, `data-flow-queries.ts:80`): theo Hỏi-2.

### 4. App — hiện chữ

- Thẻ tin (`offer-card.tsx:27`) và trang tin (`offer-body.tsx:28`): tin có dải hiện «≈ 51–64 m² · suy ra» thay cho «— m²»; nhãn
  mức ở trang tin («theo toà», «theo trục», «theo phân khu»). Dùng lại hàm chữ của CG16 (`chuDaiSuyRa` trong
  `app/src/lib/deals-chi-tiet.ts:269`) — chuyển sang `lib/format` dùng chung nếu cần.
- Tin bán có dải: «Khoảng giá/m² 45–60 tr/m² · suy ra» (`chuKhoangGiaM2`, `deals-chi-tiet.ts:264`) = giá ÷ [cận trên, cận dưới];
  tin thuê không hiện giá/m² (như tin có m² hôm nay).
- Tin có m² thật: không đổi một ký tự.

### 5. Từ vựng

`CONTEXT.md`: thêm «Diện tích · suy ra» (nhãn · `areaBand` · nguồn `offer_area_band` · `_Avoid_` «diện tích ước tính», «m² ảo»);
sửa «Khoảng giá/m²» nói khoảng dựng từ dải trục/toà/phân khu (GC2) trên Invest, dải dự án × PN (CG16) ở Ops.

## Hỏi ở Cổng Phạm vi

- Hỏi-1 (kho_dao: ship ra người dùng thật) — hiện tin có dải trên Invest Bán, Cho thuê? Khuyến nghị có: bán thêm tới 388 tin, thuê
  tới 2.066 (trước các điều kiện giá, độ tươi của `VISIBLE`).
- Hỏi-2 — bậc B1 («đủ năm trường lõi») có nhận dải suy ra là có diện tích? Khuyến nghị KHÔNG: B1 giữ nghĩa m² thật, tin dải là B0
  có nhãn suy ra; thước bậc và «Dòng chảy dữ liệu» không đổi.
- Hỏi-3 — tin thuê: dải trúng thử ngược 82,6 % (bán 88,6 %). Hiện tin thuê có dải? Khuyến nghị có, cùng nhãn.
- Hỏi-4 — dải mức phân khu (thống kê nhóm) hiện trên Invest với nhãn «theo phân khu»? Khuyến nghị có (298 bán, 1.569 thuê).
- Hỏi-5 (kho_dao: cam kết ra ngoài kho) — lời riêng cloud: tạo bảng `offer_area_band`, cấp `sync_swap` SELECT/INSERT/DELETE, cho
  sync ghi dữ liệu. Khuyến nghị có, áp sau gộp theo `ap.md`; lùi: REVOKE, DROP TABLE.

## Ngoài phạm vi

- Lọc hay sắp theo dải; suy diện tích để tìm tin tương tự.
- Dải cho nguồn khác S03, nhà, đất.
- Data-api (`data-api/**`) — không đổi.
- Nhãn «Giá tốt · suy ra» trên Invest (CG16 chỉ Ops).
