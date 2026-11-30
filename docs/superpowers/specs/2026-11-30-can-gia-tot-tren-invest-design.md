# Căn giá tốt trên Invest (CG7) — thiết kế

Hàng CG7 `can-gia-tot-tren-invest`, mốc MS5a (ROADMAP §3 mục 69 câu 2, 30/11). Dựng trên CG10 `gia-tot-cap-du-an` (bảng
`offer_price_rank`, đã ký) và TR1 `tin-rao-tren-invest` (trang Bán, Cho thuê của Invest, đã ký). Mục tiêu: nhà đầu tư mở trang
Bán hay Cho thuê của một thị trường trên cổng Invest và thấy các căn máy chấm «Giá tốt» cấp dự án của S03 và S06, mỗi căn kèm
«so với N căn ở <dự án>, thấp hơn trung vị X%» và dấu «Chưa xác minh».

## 1. Số đo trước khi chọn (cloud, giao dịch chỉ đọc, 30/11 ~09:30Z)

- `offer_price_rank` ĐÃ có trên cloud: 164.824 dòng, một dòng một tin, tính lúc 2026-11-30 09:02Z; quyền giống `sale_offers`
  (postgres, service_role, sync_swap). **Không cần sửa `pipeline/sync-cloud.mjs`, không cần DDL cloud.**
- Nhãn `gia-tot` cấp `du_an`: 4.239 tin (bán 1.344, thuê 2.895). Qua đúng điều kiện hiện công khai `VISIBLE` của
  `app/src/lib/offers-public.ts` (đủ năm trường lõi, 30 ngày, không S02/S08, giá trong sàn/trần): **2.092 tin** — S03 577 (5 dự án),
  S06 1.515 (243 dự án). Trong đó 82 tin rẻ hơn trung vị quá 50%, 212 tin «Cần xác minh» (quá 35%).
- Bỏ tin quá 50% (cùng ngưỡng loại `NGUONG_LOAI_PCT = 50` của Ops; Hỏi-5): **2.010 tin**. Gom cùng người bán × dự án × loại tin × số
  phòng ngủ × m² làm tròn: **1.622 dòng** (S03 543 → 361, S06 1.467 → 1.261). Mọi tin đều có khoá người bán
  (`seller_phone_hash` hoặc `seller_ref`); mọi `nut` đều có tên trong `asset_nodes`.
- Theo thị trường (dòng sau gom, bán/thuê): Hồ Chí Minh bán ~390, thuê ~950; Hà Nội bán ~200, thuê ~75; Đà Nẵng bán ~23, thuê ~45;
  Hưng Yên bán 2. Hôm nay Invest hiện **0** nhãn giá tốt: không đường nào của trang Bán, Cho thuê đọc `offer_price_rank`.
- Tin thuê thiếu m² (thước giá tháng theo số phòng ngủ) không qua `VISIBLE` (đòi `area_m2 > 0`) nên không lên Invest — ngoài phạm vi.

## 2. Hướng chọn

**Hướng A (chọn): công tắc «Chỉ căn giá tốt» trên trang Bán, Cho thuê đang có**, cạnh công tắc «Có SĐT». Thẻ nào mang nhãn hiện
Badge «Giá tốt» và dòng lý do ở mọi chế độ; bật công tắc thì danh sách chỉ còn căn giá tốt, đã gom, «Cần xác minh» đứng cuối, có
công tắc thứ hai «Ẩn tin cần xác minh». Số trên công tắc là con số trên màn của hàng.

- Hướng B (bật sẵn): mở trang là thấy ngay căn giá tốt, nhưng 95% tin còn lại biến khỏi lần mở đầu và đổi hành vi trang đã ký ở TR1.
- Hướng C (trang riêng `/vn/<market>/deals`): thêm slug, mục điều hướng, IA mới; trùng chức năng với bộ lọc. Bỏ.

Hướng A/B là câu của người (Hỏi-1 trên thẻ Cổng Phạm vi).

### Dữ liệu

- `offers-public.ts`: `getPublicOffers` nhận thêm `f.deal` (`?deal=1`) và `f.hideSuspect` (`?hide_suspect=1`). Chế độ thường: sau
  bước cắt trang, LEFT JOIN `offer_price_rank` theo `offer_id` (khoá chính) và `asset_nodes` lấy tên dự án cho đúng các dòng của
  trang — không đổi thứ tự, không đổi tổng. Chế độ giá tốt: JOIN trước bước cắt trang với điều kiện
  `cap = 'du_an' AND nhan = 'gia-tot' AND duoi_trung_vi_pct <= 50`, rồi gom bằng hàm cửa sổ:
  `PARTITION BY coalesce(seller_phone_hash, seller_ref), nut, kind, bedrooms, round(area_m2)`, đại diện là tin không
  «Cần xác minh» trước, rồi `duoi_trung_vi_pct` lớn nhất, rồi `last_seen` mới nhất, rồi `offer_id` — nhóm lẫn tin dưới 35% và tin
  «Cần xác minh» đứng theo tin hợp lệ; `hide_suspect` lọc tin trước khi gom nên nhóm còn lại tin hợp lệ, mang `n_tuong_tu` và danh sách tối đa 10 tin còn lại
  (mã, giá, m², ngày thấy). Tổng = số dòng sau gom.
- Thứ tự chế độ giá tốt, mặc định «Giá tốt nhất»: `can_xac_minh` sai trước, đúng sau (CONTEXT.md «Tin cần xác minh»: đứng sau mọi
  căn giảm đến 35%), trong nhóm `duoi_trung_vi_pct` giảm dần, rồi `offer_id`. Các kiểu sắp khác vẫn giữ «Cần xác minh» ở cuối.
- `getOfferWards`, `hasPublicOffers` không đổi. Đếm cho nhãn công tắc: một câu `count(*)` riêng trên cùng điều kiện (đã gom).
- Bảng hạng vắng (DB chưa có bảng, `to_regclass` null): công tắc không hiện, trang chạy như hôm nay.
- Trang tin `/listing/offer_…` (`getPublicOffer`): cùng khối nhãn + lý do.
- Không ghi dữ liệu, không tính lại điểm (luật 10): truy vấn chỉ chọn và gom để hiển thị. Gom là tầng hiển thị, không phải rào dữ liệu.

### Chữ trên màn

- Badge `success-light` «Giá tốt». Dòng lý do: «So với {N} căn ở {tên dự án} · thấp hơn trung vị {X}%» (X một chữ số thập phân, dấu
  phẩy). Tin thuê dùng giá/m² nên cùng câu; tin bán ghi thêm trung vị «{trung vị}/m²» trong lời giải thích.
- Badge `warning-light` «Chưa xác minh» trên mọi thẻ giá tốt, lời giải thích gộp: giá tốt do máy chấm từ tin rao, đội chưa gọi
  người bán xác minh; tin S03 thêm câu nguồn chưa đối chiếu (đang có). Một thẻ không bao giờ có hai Badge cùng chữ (Hỏi-2).
- Badge `destructive-light` «Cần xác minh» khi rẻ hơn trung vị quá 35%, lời giải thích nói vì sao.
- «+{N} tin tương tự»: nút phụ trong thẻ, mở Popover liệt kê các tin còn lại (giá, m², «Thấy từ …»), mỗi dòng là liên kết Trang tin.
- Thuật ngữ mới vào CONTEXT.md cùng commit: «Chỉ căn giá tốt», «+N tin tương tự» (khác «Tin cùng tiêu chí»), sửa «Căn giá tốt» (có
  mặt trên Invest, có tin thuê). Trang Phương pháp thêm mục `#gia-tot`.
- Tên dự án (AC-11, Mạnh thêm ở Cổng Phạm vi 30/11): mọi tin có dòng hạng cấp dự án (mọi nhãn) hiện «{tên dự án} · {phường}» ở dòng
  vị trí của thẻ và Trang tin; nguồn tên là nút `asset_nodes` của dòng hạng — cùng phép nối đã có cho lý do giá tốt, không DDL. Tin
  không có dòng hạng cấp dự án giữ dòng vị trí cũ. Khi hàng VT1 đưa `offer_project` lên cloud thì đổi nguồn tên sang bảng đó.

## 3. Ngoài phạm vi

- «Đã xác minh» kèm ngày xác minh: cloud không có bảng kết quả gọi; CG5 làm song song, không chặn (ghi chú hàng CG7).
- «Rẻ trong phường», cấp toà/phân khu, khoảng giá/m² suy ra (CG16), data-api (đã có `priceRank`, hàng PB riêng).
- Tốc độ `/ops/deals` trên cloud (CG19), index cloud.
- Gom trong chế độ thường (bảng hạng chỉ có dự án cho tin đã chấm).

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: Trang Bán `/vn/hanoi/listings/sale` → bật «Chỉ căn giá tốt (N)» → danh sách căn giá tốt đã gom, mỗi thẻ có lý do → bấm
  thẻ sang Trang tin, hoặc «+N tin tương tự» xem các tin cùng người, cùng cỡ (điểm ra: Trang tin, «Xem số»).
- Biên: thị trường không có căn giá tốt → công tắc ghi «(0)», bật lên ra trạng thái trống có nút «Xem tất cả tin»; kết hợp bộ lọc
  khác ra rỗng → «Xoá bộ lọc»; bảng hạng vắng → không có công tắc.
- Lỗi & quay lại: truy vấn lỗi → khung lỗi «Thử lại» của vùng (đang có); tắt công tắc → về danh sách đầy đủ, giữ bộ lọc khác.

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Bán / Cho thuê (vùng tin rao) | Tìm căn đáng xem trong một thị trường | Từ menu Bán, Cho thuê / tới Trang tin |
| Trang tin | Hiểu một căn và liên hệ | Từ thẻ / tới «Xem số» |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-offers-loading | Bán/Cho thuê | Skeleton lưới thẻ đang có | Chờ |
| ST-offers-deal-list | Bán/Cho thuê | Công tắc bật, «N căn giá tốt», thẻ Badge + lý do, «Cần xác minh» cuối | Mở tin, mở «+N tin tương tự» |
| ST-offers-deal-empty | Bán/Cho thuê | «Chưa có căn giá tốt ở {thị trường}» + nút «Xem tất cả tin» | Tắt công tắc |
| ST-offers-deal-filtered-empty | Bán/Cho thuê | «Không có căn giá tốt khớp bộ lọc» + nút «Xoá bộ lọc» | Xoá bộ lọc, giữ công tắc |
| ST-offers-no-rank | Bán/Cho thuê | Không có công tắc; danh sách như hôm nay | Dùng bộ lọc khác |
| ST-offers-error | Bán/Cho thuê | Khung lỗi của vùng + «Thử lại» | Thử lại |
| ST-offer-deal | Trang tin | Khối Giá tốt: Badge, lý do, Chưa xác minh / Cần xác minh | Xem số |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- `deal=1`, `hide_suspect=1` trên URL; đổi công tắc về trang 1, giữ bộ lọc khác; `hide_suspect` chỉ có tác dụng khi `deal=1`.
- Popover «+N tin tương tự» mở bằng chạm, Enter; tối đa 10 dòng, quá thì ghi «và M tin khác».
- 390 px: dòng lý do xuống dòng, không cắt chữ số.

### 5. Xuất xứ component

| Component | Nấc | Vì sao |
|---|---|---|
| `Switch` + `Label` (ui) | dùng | Cùng kiểu công tắc «Có SĐT» đang có |
| `Badge` (reui) `success-light`/`warning-light`/`destructive-light` | dùng | Luật ReUI: trạng thái bằng Badge -light |
| `Popover` (ui) qua `OfferLabelHelp` | mở rộng | Thêm mục giải thích «deal», «suspect» |
| `Popover` + `Button variant="link"` | ghép | Danh sách «+N tin tương tự» |
| `Empty` (ui) | dùng | Trạng thái trống có hành động |

### 6. Khuôn IA đã chọn + căn cứ

Khuôn IA: danh-sách-chi-tiết (master-detail)
Căn cứ: trang Bán, Cho thuê đã là lưới thẻ → Trang tin (TR1); hàng chỉ thêm một bộ lọc và một dòng trên thẻ, không đổi khuôn. Luồng hiển nhiên, không tra mẫu.

### 7. Thẻ việc

| Trường | Giá trị |
|---|---|
| Ai dùng | Nhà đầu tư (khách công khai, không đăng nhập) |
| Việc chính | Tìm căn đang rao rẻ hơn hẳn các căn cùng dự án để gọi người bán |
| Tần suất | mỗi tuần |
| Số bản ghi | hàng trăm trở lên |
| Thiết bị | cả hai |
<!-- UX-SPEC-TEMPLATE>>> -->

## Kế hoạch ReUI (trước khi viết mã)

- Vùng: `components/listing/offers-explorer.tsx` (công tắc, sắp), `offer-card.tsx` (Badge, dòng lý do, «+N»), mới
  `offer-deal.tsx` (khối nhãn dùng chung thẻ và Trang tin), `offer-label-help.tsx` (thêm hai mục), `offer-body.tsx` (khối trên Trang tin).
- Thành phần cài sẵn, không đặt cao, bo, đệm, bóng, chuyển động trên chúng; `gap-1`/`gap-2` trong hàng nhãn, `text-sm` lý do,
  `text-xs` không dùng dưới mức này. Màu chỉ token ngữ nghĩa. Không thêm chuyển động.
- Mỗi vùng dữ liệu: Skeleton có sẵn, trống có hành động, lỗi có «Thử lại» (đang có ở `RegionError`).
- Tự soát sau khi viết theo `.agents/skills/reui/SKILL.md`, hai vòng.

## Đường đo

- Ô trên màn: số trên công tắc «Chỉ căn giá tốt (N)» và tổng «N căn giá tốt» của danh sách, cộng qua năm thị trường × Bán, Cho thuê.
  Trước: 0. Sau (đo 30/11 trên cloud): 1.622. Lệnh đo độc lập: `probes/dem-gia-tot.sql` (chỉ đọc, viết lại điều kiện từ mã nguồn,
  không gọi hàm của app) so với số bóc từ HTML của trang thật.
- Trên bản chép DB máy thu ở M5 (28/11, 4.079 tin nhãn): cùng phép so trước khi gộp. Trên cloud: sau khi PR gộp và Vercel triển
  khai, đọc trang Invest thật (không cần đăng nhập) và chạy câu đếm chỉ đọc.
