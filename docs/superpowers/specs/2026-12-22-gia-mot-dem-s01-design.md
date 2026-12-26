# HT76 giá một đêm S01 đúng số đêm (gia-mot-dem-s01) — thiết kế

Hàng HT76 của `docs/plan/lo-trinh.json`. Làn thu phát hiện ngày 21/12, giám sát xác nhận trên mã. Mọi số dưới đây đo ngày 21/12/2026,
19:02Z, chỉ đọc, trên bản chép DB máy thu ở M5 (số căn khớp số đọc trên máy thu cùng ngày). Đầu ra: `_acceptance/gia-mot-dem-s01/do/nen-2112.json`,
chạy lại bằng `do-gia-mot-dem.mjs` cùng thư mục.

## 1. Vấn đề

Trang của căn thuê ngắn hạn S01 in một số tiền kèm nhãn «cho 2 đêm» hay «cho 1 đêm». Số tiền là tổng của cả kỳ. `extractListing` của
`pipeline/transform-airbnb.mjs` lấy số tiền làm `price_listed` («giá một đêm») mà không đọc nhãn. `transform-hcmc-simple.mjs` sai y như vậy.

734 trên 1.001 căn đang rao có giá mang tổng của 2 đêm (73 %): Hà Nội 477/629, TP.HCM 255/369, Hải Phòng 2/3.

`nights.price` là bản chép của `price_listed`: nguồn không cho giá từng đêm (`stg_abnb_nights` không có cột giá). Vì vậy giá mọi đêm của
734 căn này cũng sai, và mọi chỉ số tính từ đó sai theo.

Mức sai không đều: từng phường cao hơn số đúng từ 1,14 tới 2,00 lần, tuỳ tỉ lệ căn 2 đêm. Trong các phường có từ 5 căn, xếp theo RevPAR,
17/23 phường Hà Nội và 12/19 phường TP.HCM đổi hạng.

## 2. Số nào trên màn đổi

| Số | Hà Nội | TP.HCM | Hải Phòng |
|---|---|---|---|
| Căn vào mẫu | 606 | 360 | 3 |
| ADR | 2.021.469 → 1.338.530 | 3.561.195 → 2.237.362 | 1.475.518 → 1.120.176 |
| RevPAR | 314.512 → 208.256 | 692.102 → 434.821 | 177.871 → 135.035 |
| Giá niêm yết, trung vị | 1.252.691 → 690.000 | 1.800.000 → 1.078.016 | 1.153.261 → 989.784 |
| Doanh thu mỗi căn, trung vị | 40.400.625 → 24.031.966 | 100.761.667 → 68.303.300 | 78.818.052 → 39.409.026 |

Công suất, số căn, số đêm không đổi. Căn thu mới tới lúc áp làm số lệch nhẹ; số chạy thử ở hồ sơ áp là số của ngày áp.

Nơi hiện: trang thị trường, phường, bản đồ, bộ lọc giá, thẻ căn «…/đêm», trang căn, Lợi suất; `leaseAmount` của data-api
(`leaseAmountFrequency: Daily`); phần hiệu chuẩn ở `/ops/quality`.

## 3. Bảng phủ ca

Đơn vị đếm: căn đang rao (1.211), theo bản thu mới nhất của từng căn.

| Chiều | Giá trị | Số căn | Xử lý | Ai đọc phía sau |
|---|---|---|---|---|
| Nhãn số đêm | cho 1 đêm | 267 | giữ nguyên số | `listing_records.price_listed` → 300, 400, 410, app, data-api |
| | cho 2 đêm | 734 | chia 2 | như trên |
| | số đêm khác | 0 | chia đúng số ấy | như trên |
| | có giá mà không nhãn, hay nhãn không đọc được («cho 1 tháng») | 0 | giá trống, đếm và in cảnh báo | căn rời mẫu của 300, 400, 410; trang hiện «chưa có giá» |
| Ô giá | trang không có ô giá | 210 | giá trống như hôm nay | như trên |
| Đơn giá in sẵn «N đêm x P» | tổng bằng N × P | 728 | không dùng P (xem mục 4) | — |
| | tổng thấp hơn N × P | 273 | không dùng P | — |
| Giảm giá | có ô giá sau giảm cạnh giá gốc | 190 | lấy giá sau giảm rồi chia (Hỏi-1) | như trên |
| | chỉ có một ô giá, giá ấy đã trừ giảm | 121 | lấy ô giá rồi chia | như trên |
| Chỗ in giá | khối chi tiết trang (`pdpSections`, bản v1–v11) | 1.001 | đọc thứ hai | `stg_abnb_listings.payload` |
| | khối đặt phòng (`pdpBookIt`, bản v17) | 0, chưa có bản nào | đọc trước | như trên |
| Đơn vị tiền | ₫ | 1.001 | nhận | — |
| | tiền khác | 0 | giá trống, đếm | — |
| Đường dự phòng regex trên cả trang | căn phải nhờ tới nó | 0 | bỏ | — |
| Chia lẻ | tổng không chia hết cho số đêm | 84 trên 1.045 bản cuối trên đĩa | làm tròn tới đồng | — |
| Tiền tố bản thu | `hanoi__` · `hcmc__` · `vn__` | 913 · 434 · 2 căn trong stg | áp đủ ba; lượt tuần chỉ chạy `hanoi` | lệnh áp |
| Bộ transform | `transform-airbnb.mjs` | lượt tuần | dùng hàm chung | `finalize-hanoi.sh` |
| | `transform-hcmc-simple.mjs` | chỉ chạy tay | dùng hàm chung | — |
| Giá từng đêm | đêm mang giá của căn | 353.685 đêm | đặt lại một lần lúc áp (256.595 đêm đổi số) | 300, 400, 410, trang căn |
| | đêm trống giá vì căn trống giá | 65.335 đêm | giữ trống | — |
| Căn ngoài S01 trong `listings` | — | 0 | ngoài phạm vi, vì không còn dòng nào | — |

## 4. Cách làm

**Hàm chung `pipeline/lib/s01-gia.mjs`**, thuần, không DB: `giaMotDem(payload)` → `{ gia, soDem, lyDo }`.

1. Duyệt ô giá theo thứ tự: khối đặt phòng (`pdpBookIt.data.node.pdpPresentation.bookIt.structuredDisplayPrice`), rồi từng section của
   `pdpSections`.
2. Ở mỗi ô: số tiền là `discountedPrice ?? price ?? priceString` của `primaryLine`; số đêm là N trong nhãn `qualifier` dạng «N đêm».
   Dùng ô đầu tiên có số tiền ₫ và N ≥ 1; giá = làm tròn (số tiền ÷ N).
3. Không ô nào dùng được → `gia` là `null`, `lyDo` nói vì sao: `khong-o-gia`, `khong-nhan`, `khong-phai-dong`.

Chia tổng chứ không lấy đơn giá in sẵn P: P lúc là giá trước giảm, lúc là giá sau giảm, nên lấy P là trộn hai loại giá.

**Bỏ đường dự phòng regex.** Hôm nay không căn nào cần. Từ bản v17, trang không có giá vẫn có danh sách căn tương tự mang giá; regex sẽ lấy
giá của căn khác.

**`transform-airbnb.mjs`** gọi hàm chung, in một dòng đếm theo số đêm và lý do trống. In thêm dòng `CẢNH BÁO` khi có căn mang số tiền mà
không đọc được nhãn, không phải ₫, hay khi căn đang có giá bị lần thu mới làm trống giá.

**Giá đêm đặt lại một lần, lúc áp**, bằng `_acceptance/gia-mot-dem-s01/ap-may-thu/dat-lai-gia-dem.sql`. Thiếu bước này thì 256.595 đêm giữ tổng cũ
và ADR không đổi. Luật chạy hằng tuần giữ nguyên: chỉ lấp đêm trống, không ghi đè giá đã có. Vậy giá căn đổi về sau không làm đổi ADR của tháng đã qua;
việc đêm sắp tới có nên theo giá mới hay không thuộc BT26.

**`transform-hcmc-simple.mjs`** dùng cùng hàm giá.

**Bộ nạp** nhận thêm 17 ở `import-airbnb.mjs` và `import-chotot.mjs` (test đang giữ hai danh sách bằng nhau). 12–16 thuộc bộ nạp khác, vẫn từ
chối. `payload` đã lưu nguyên vẹn vào stg nên không cần cột mới.

**Chữ:** ghi vào `CONTEXT.md` (mục Giá niêm yết) và `pipeline/mappings.yaml` rằng giá lấy từ tổng của kỳ chia số đêm, sau giảm, trước thuế. Nhãn trên
màn không đổi.

Không migration, không đổi `collector/**`, DATA-CONTRACT, SQL 300–450, app hay data-api.

## 5. Giá sau giảm hay trước giảm (Hỏi-1)

Khuyến nghị: sau giảm. Đó là số khách trả lúc xem, đúng nghĩa «đang để trên kênh» của từ vựng, và là số transform lấy từ trước tới nay.
`LeaseAmount` của RESO DD 2.1 là số tiền thuê, không có trường riêng cho giá trước giảm, nên chuẩn không chọn thay.

Trước giảm thì ADR Hà Nội là 1.382.479 thay vì 1.338.530, TP.HCM 2.330.187 thay vì 2.237.362 (cao hơn 3–4 %). Giá này ổn định hơn, vì giảm
giá đặt sớm hay phút chót đổi theo ngày xem; đổi lại nó cao hơn số khách trả.

## 6. Áp và thứ tự

- Gộp sau ZC29 (đang phủ `pipeline/**`), trước lượt thu tuần Chủ nhật 27/12 19:30 giờ VN.
- **Gộp là đã hẹn giờ đổi số công khai, nên không gộp khi chưa có lời áp của Mạnh (Hỏi-2):** lượt tuần chạy mã trên `main`, nên nếu chưa áp tay thì 19:30 ngày 27/12 giá trên thẻ căn Hà Nội tự đổi, còn
  ADR và TP.HCM thì chưa. Vì vậy áp tay ngay sau khi gộp, đủ ba tiền tố trong một buổi.
- **Áp máy thu là đã đổi cổng công khai:** đồng bộ cloud chạy mỗi 15 phút, không có bước duyệt. Lời áp của Mạnh phải phủ cả hai.
- Bộ thu v17 chỉ được dựng `dist` sau khi hàng này vào `main`; dựng trước thì lượt tuần dừng ở bước nạp.
- **Trước lượt tuần đầu của v17:** thu thử vài căn, chạy bộ đọc giá trên bản thật. Không ra giá thì báo làn thu trước 19:30.
- Hồ sơ áp: `_acceptance/gia-mot-dem-s01/ap-may-thu/ap.md`.

## 7. Thấy trong lúc đo, không làm ở đây

- Một căn Hà Nội để giá treo 20.100.000 ₫ «cho 1 đêm», kín 340/365 đêm, một mình kéo ADR Hà Nội từ khoảng 1.151.000 lên 1.338.530.
- Từ 13/12 trang chi tiết hết ô giá; đường sửa là v17 của phiên thu. Lượt tuần bỏ qua căn đã thu, nên tới nay 0 căn đang có giá bị trống giá.
  Nếu một lượt thu lại căn cũ mà trang không có giá thì căn ấy mất giá, y như trước vòng này; BT26 sửa, vòng này chỉ thêm cảnh báo.
