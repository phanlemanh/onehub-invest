# HT62 — bảy ca data-api tự cấy dữ liệu (design)

Hàng nền HT62 (đợt hang-nen-0512, vai `nen`, T2, không mốc), đứng trên HT61. Lời giao của GS (05/12): S0/S1 tới sát Cổng Phạm
vi để Mạnh duyệt cùng lượt với HT61; bảng phủ ca đếm từ dữ liệu thật — mỗi ca cần tối thiểu những dòng nào, và ca tự cấy vào DB
`oneinvest_suite_*` thế nào để vẫn là đối chứng dương thật.

## Vấn đề

HT61 đưa bộ test data-api (11 tệp, 65 ca) vào job `data-api` của CI trên DB dựng trống từ migration. Đường nền của HT61
(`_acceptance/ci-chay-test-data-api/duong-nen.md`, soát M5 + runner 47493826275): 58 qua, 7 đỏ — cùng một gốc: bảy ca chọn dữ
liệu có sẵn trong DB thử chép máy thu, không tự cấy. HT61 bỏ qua đúng bảy ca ấy trên CI (khoá `data-api` của
`scripts/ci-bo-qua.json`, mỗi ca trỏ HT62). HT62 làm bảy ca tự đủ dữ liệu rồi gỡ khoá: **CI 58 → 65/65 ca**.

## Bảng phủ ca (đếm 05/12, chỉ đọc trên DB máy thu `oneinvest` :5433; DB của CI đếm 0 ở mọi ô)

| Ca | Dữ liệu tối thiểu ca cần | Máy thu có | CI có | Cấy gì | Ai đọc đầu ra phía sau |
|---|---|---|---|---|---|
| PB4-AC-1..4 (`anh-kho-rieng.test.ts`) | `/v1/listings?kind=sale` ≥ 3 tin hiện (2 tin ánh xạ ảnh + 1 đối chứng không ánh xạ), `rent_lt` ≥ 2, `rent_st` ≥ 2 (bảng `listings`); dòng `media` mã `S0x` có URL `http(s)` cho tin bán, thuê dài (khoá nối + lưới chặn host nguồn) | bán hiện 74.900 · thuê dài 107.105 · ngắn hạn 1.093 · `media` S0x 1.104.397 dòng / 177.927 tin | 0 | một phường cấy; 3 tin bán + 2 tin thuê dài (`sale_offer_records`, nguồn S06), 2 căn ngắn hạn (`listings`), mỗi tin bán/thuê một dòng `media` S06 với URL host `.invalid` | khách `/v1/listings` (ảnh tin từ kho riêng, không URL nguồn) |
| DRL-PB6 (`dong-ba-route.test.ts`) | 1 toà `active` có ≥ 1 căn `active`, nút dự án (hay phân khu có cha dự án) | 243 toà có căn | 0 | một phường, một nút dự án, một toà, một căn — khuôn `properties.test.ts` | khách `/v1/properties*` (đường Property không đọc `stg_*`, bảng S02) |
| PB20-AC-1 (`listings-tham-so.test.ts`) | tin bán hiện có `bedrooms = 2` và `= 0`; đường giá tốt (`minBelowMedianPct=10`) có ≥ 1 tin `bedrooms = 2` | bed 2: 21.403 · bed 0: 646 · bảng hạng 182.005 dòng, dưới trung vị ≥ 10% trong 45 ngày 8.696, trong đó bed 2: 2.700 | 0 | phường cấy; tin bán bed 2 dưới trung vị 30%, tin bán bed 2 dưới trung vị 8%, tin bán bed 0; dòng `offer_price_rank` cho hai tin bed 2 | khách `/v1/listings` lọc phòng ngủ, căn giá tốt |
| PB20-AC-2 (`listings-tham-so.test.ts`) | `kind=sale&minBelowMedianPct=10` có ≥ 1 tin; tập so của mức kẹp 0 không rỗng | 8.696 | 0 | dùng chung dòng cấy của PB20-AC-1 | khách `/v1/listings` căn giá tốt |

Số «máy thu có» cho thấy bảy ca hiện xanh trên DB chép máy thu nhờ dữ liệu thật, không phải nhờ test tự đủ. Lệnh đếm: truy vấn
chỉ đọc (`BEGIN READ ONLY`) trong lượt S1, ghi ở sổ quyết định.

## Thiết kế

1. **Mỗi tệp tự cấy trong `before()`, tự dọn trong `after()`.** Khoá cấy mang hạt riêng của lượt (khuôn `HAT` của
   `tin-hien-thi.test.ts`, `properties.test.ts`): mã phường `vn-ht62…`, `offer_id` `ht62-<hạt>-…`, khoá toà/căn riêng. Dọn
   bằng đúng danh sách khoá đã cấy, theo thứ tự ngược khoá ngoại. Dọn là bắt buộc dù DB thử là DB dùng một lần: job CI chạy
   11 tệp nối nhau trên CÙNG một DB, nên dòng sót của tệp này làm ca của tệp sau xanh hay đỏ vì dữ liệu của tệp khác.
2. **Luôn cấy, ở mọi môi trường.** Không «cấy khi thiếu»: cấy-khi-thiếu làm DB máy thu và DB của CI đi hai nhánh mã khác
   nhau, và nhánh cấy không bao giờ chạy ở lượt chấm có dữ liệu thật.
3. **Đối chứng dương nhắm đúng dòng đã cấy.** Ca không còn hỏi «tập có rỗng không» mà hỏi «khoá đã cấy có trong tập không»:
   - PB4: chọn tin bằng `area=<phường cấy>` thay cho «tin đầu trang». Trên DB máy thu, trang đầu là tin thật xếp theo
     `offer_id`; tin cấy không chắc lên trang đầu. Phần đối chiếu khoá nối trên mẫu tin thật có dòng `media` giữ nguyên —
     trên máy thu nó vẫn chạm dữ liệu thật.
   - DRL-PB6: chọn đúng toà cấy (`building_key` cấy) thay cho `LIMIT 1` bất kỳ.
   - PB20: tin bed 2 dưới trung vị 30% phải có trong trọn tập `bedroomsTotal=2` và `minBelowMedianPct=10`; tin 8% phải VẮNG
     ở `minBelowMedianPct=10` và CÓ ở mức kẹp 0 (đối chứng âm cùng fixture); tin bed 0 phải có ở `bedroomsTotal=0`.
4. **Dòng bảng hạng giá cấy tay cho tin cấy** (`offer_price_rank`, đúng khuôn câu chèn của `tin-hien-thi.test.ts`,
   `listing-reso.test.ts`, `truong-vi-tri.test.ts`). Bên viết thật của bảng là SQL pipeline (`pipeline/sql/420…424`); data-api
   đẩy ra kho công khai bằng subtree nên test không gọi được bên viết ấy. Bên viết có test riêng ở pipeline. Ghi là giới hạn
   đã biết.
5. **Không đổi mã route** (`data-api/src/**`), migration, `scripts/ci-db-init.mjs`, `.github/workflows/ci-test.yml`. Ca cấy
   lộ ra lỗi route thật → dừng, báo GS mở hàng riêng; không sửa trong hàng này.
6. **Gỡ bỏ qua:** khoá `data-api` của `scripts/ci-bo-qua.json` về `[]`; test `scripts/ci-bo-qua-data-api.test.mjs` (HT61 AC-8)
   đổi từ «đúng bảy mục trỏ HT62» sang «khoá rỗng — thêm mục là đỏ».
7. **Phụ thuộc HT61:** HT62 chỉ gộp sau HT61. S3 bắt đầu bằng gộp `main` có HT61 vào nhánh (merge, không rebase).

## Chiều đỏ

Mỗi tệp có cặp hai chiều trên cùng fixture cấy: route lành → xanh; bản sao route bị cấy lỗi → đúng ca đỏ, thông điệp ghim.
Ba đột biến (probe `cay-loi-route.mjs`, sửa bản sao trong thư mục tạm, không đụng cây):

| Đột biến | Ca phải đỏ |
|---|---|
| bỏ điều kiện `t.bedrooms = $n` của `/v1/listings` | PB20-AC-1 |
| bỏ ngưỡng `duoi_trung_vi_pct >= minPct` | PB20-AC-2 |
| `soAnh` trả rỗng (bỏ ảnh kho riêng) | PB4-AC-1 |
| `/v1/properties/:upi` trả 404 | DRL-PB6 |

## Đường nền

Dùng số đo của HT61, không chạy lại: soát M5 `449a847fa-20261205T142405` và runner 47493826275 trên nhánh thử mang khung CI —
65 ca, 58 qua, 7 đỏ đúng bảy ca này. Không chạy `duong-nen.mjs` trên Mac mini: bộ suite của kho chạm DB :5433, và luật đợt
cấm chạy test chạm DB trên Mac mini khi chưa giữ khoá `s4`.

## Đặc tả UX

Bỏ — không có mặt người nhìn (dòng `descope` trong sổ).
