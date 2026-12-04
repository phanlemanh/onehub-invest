# Audit trường thông tin của tin: máy thu → cloud → data-api → màn Invest (30/11)

Lệnh của Mạnh 30/11, khi xem Cổng Phạm vi của CG7: tin thiếu dự án, phân khu, toà, địa chỉ căn, địa chỉ nhà, «hiện nay mới chỉ
có trường phường», và phải kiểm mọi tin, không riêng căn giá tốt. Đây là audit chỉ đọc của phiên KT.TT. Số đo lấy lúc 30/11
khoảng 10:30–11:10Z trên DB máy thu (Mac mini) và trên cloud bằng truy vấn `SELECT` trong `BEGIN READ ONLY`. Tập đếm là **tin
hiện được trên Invest**: điều kiện `VISIBLE` của `app/src/lib/offers-public.ts` (loại hình đã biết, giá và m² dương, có
`area_id`, tin bán từ 500 triệu, tin thuê 0,5–500 triệu/tháng, bỏ S02 và S08, thấy trong 30 ngày). Lệnh đo ở phụ lục.

## Năm điều chính

1. **Màn Invest hiện 0 tên dự án trên 98.693 tin.** Cloud đã có sẵn tên dự án của **10.645 tin**, qua bảng hạng giá
   (`offer_price_rank.cap = 'du_an'`) và `asset_nodes`. Hiện được ngay, không cần DDL.
2. **Hạng giá «so với N căn» có trên cloud cho 98.693 / 98.693 tin (100%), nhưng màn Invest hiện 0 tin.** data-api có trả
   trường này. Câu so sánh chỉ hiện ở `/ops/deals`.
3. **Toà, phân khu, căn theo danh bạ có ở máy thu nhưng cloud có 0 tin.** Ba bảng `offer_project`, `offer_building`,
   `offer_unit` không có trong `sync-cloud`. Máy thu có 11.731 tin có dự án, 1.278 tin có toà và 349 tin có phân khu theo danh
   bạ, 33 tin tới căn. Phần chữ toà của tin (4.734 tin) đã lên cloud và hiện ở Trang tin dưới nhãn «Block».
4. **Dữ liệu thô của S06 có sẵn nội thất (44.586 tin, 47%), pháp lý (39.066 tin, 41%), hướng (12.616 tin, 13%) và tầng
   (3.757 tin), nhưng bộ chuyển chưa đọc ra.** Ở canonical, cả bốn trường là 0. Riêng `floor_raw` của S06 là 0 trên 95.616 tin.
5. **Ảnh: 97.584 tin (99%) có ảnh ở máy thu, cloud và Invest có 0.** Bảng `media` không sync, thẻ tin chưa có ô ảnh. Lời
   «ảnh đầu công khai» đã có từ 02/11; hàng AC1 và PB4 nằm ở MS5c.

Tập tin đo: 98.700 tin ở máy thu và 98.693 tin trên cloud. Lượt sync gần nhất lệch 7 tin, nên hai lớp gần như trùng nhau. Theo
nguồn: S03 có 3.076 tin, S06 có 95.624. S05 có 30 tin nhưng 0 hiện được, vì lần cuối thấy là 21/10. S01 (thuê ngắn hạn) có
1.093 căn ở bảng riêng `listings`, 482 căn thấy trong 30 ngày. S02 và S08 không hiện, theo luật.

## 1. Ma trận trường × nguồn × lớp

Ký hiệu: số là tin có giá trị. **MT** là máy thu (canonical), **CL** là cloud, **API** là data-api `/v1/listings`, **Thẻ** là
thẻ tin ở danh sách, **Tin** là Trang tin `/listing/[id]`. «—» nghĩa là không có trường. Invest chưa có trang «Căn giá tốt»;
mục ấy chỉ có ở `/ops/deals`, và CG7 đang làm trên nhánh.

### 1a. Vị trí

| Trường | S03 căn hộ (2.880) | S03 nhà đất (196) | S06 căn hộ (25.651) | S06 nhà đất (42.664) | S06 khác (27.309) | CL | API | Thẻ | Tin |
|---|---|---|---|---|---|---|---|---|---|
| Phường | 100% | 100% | 100% | 100% | 100% | 100% | có (`mlsAreaMinor`) | có | có |
| Tỉnh/thành | qua cây khu | ← | ← | ← | ← | có | có (`mlsAreaMajor`) | **không** | chỉ breadcrumb |
| Quận (chữ nguồn) | 0 | 0 | 100% | 100% | 100% | có | không | không | không (Ops có) |
| Dự án (danh bạ, `offer_project`) | 2.847 | 188 | 8.696 (34%) | 0 | 0 | **không có bảng** | chỉ mã nút trong `priceRank` | **không** | **không** |
| Dự án (qua hạng cấp dự án) | 2.826 | 171 | 7.650 | 0 | 0 | 10.645 | mã nút | không | không |
| Phân khu (danh bạ) | 349 | 0 | 0 | 0 | 0 | **không có bảng** | không | không | không |
| Toà (danh bạ, `offer_building`) | 1.278 | 0 | 0 | 0 | 0 | **không có bảng** | không | không | không |
| Toà (chữ tin, `block_raw`) | 1.916 | 51 | 2.261 | 397 | 109 | 4.734 | **không** | không | «Block» |
| Tầng (danh bạ, `offer_unit`) | 33 | 0 | 0 | 0 | 0 | không có bảng | không | không | không |
| Tầng (chữ tin, `floor_raw`) | 184 | 23 | **0** (thô có 3.757) | 0 | 0 | 207 | không | không | «Tầng» |
| Mã căn (danh bạ) | 33 | 0 | 0 | 0 | 0 | không có bảng | không | không | không |
| Mã căn (chữ tin, `unit_number`) | 776 | 19 | 1.735 | 517 | 97 | **loại** (không trong CLOUD_ALLOW) | không | không | không (Ops ở máy thu) |
| Số nhà (`street_number`) | 0 | 0 | 4.812 | 6.369 | 8.672 | **loại** | không | luật cắt (`streetOf`) | không |
| Đường (`street_raw`) | **0** | **0** | 25.174 | 41.232 | 27.174 | 93.574 | **không** | có | có |
| Toạ độ | **0** | 0 | 25.639 | 42.651 | 27.303 | **loại** | khai trường nhưng cột vắng trên cloud | không | không |

### 1b. Thông số, giá, người bán, thời gian

| Trường | S03 căn hộ | S03 nhà đất | S06 căn hộ | S06 nhà đất | S06 khác | CL | API | Thẻ | Tin |
|---|---|---|---|---|---|---|---|---|---|
| Loại hình, diện tích, giá, giá/m² | 100% | 100% | 100% | 100% | 100% | 100% | có | có (giá/m² chỉ tin bán) | có |
| Phòng ngủ | 2.729 (95%) | 35 | 25.482 (99%) | 36.077 (85%) | 14 | có | có | có | có |
| Phòng tắm | **0** | 0 | 19.011 (74%) | 25.487 (60%) | 8 | có | có | căn hộ | có |
| Số tầng nhà | 0 | 0 | 15 | 24.594 (58%) | 50 | có | **không** | nhà phố | có |
| Mặt tiền | 0 | 0 | 8 | 30.096 (71%) | 54 | có | **không** | đất | có |
| Hạng giá, «so với N căn» | 100% | 100% | 100% | 100% | 100% | 98.693 | có (`priceRank`) | **không** | **không** |
| Hướng | chưa đo (chữ bài) | ← | thô 2.551 (+ ban công 3.219) | thô 8.731 | thô 1.334 | — | — | — | — |
| Nội thất | chưa đo (chữ bài) | ← | thô 15.534 (61%) | thô 14.373 (34%) | thô 14.679 | — | — | — | — |
| Pháp lý | chưa đo (chữ bài) | ← | thô 12.023 (47%) | thô 23.667 (55%) | thô 3.376 | — | — | — | — |
| View | chưa đo (chữ bài) | ← | không có khoá thô | ← | ← | — | — | — | — |
| Kiểu căn, tình trạng bàn giao | — | — | thô 25.650 kiểu căn; 3.053 tình trạng (tin bán) | — | — | — | — | — | — |
| Ảnh (`media`) | 1.973 (69%) | 71 | 25.615 | 42.626 | 27.299 | **không sync** | `media: null` | **chưa có ô** | **không** |
| Tên người bán | 100% | 100% | 100% | 100% | 100% | 98.691 | **không** (chờ L3, PB19) | «Đăng bởi» | có |
| SĐT («Xem số») | 2.386 (83%) | 182 | 15.782 (62%) | 25.475 (60%) | 14.981 (55%) | 58.799 | **không** (chờ L3) | nút «Xem số» | nút «Xem số» |
| Lần đầu thấy, lần cuối thấy | 100% | 100% | 100% | 100% | 100% | có | có | «Thấy từ N ngày» | có |
| Ngày đăng gốc của nguồn | — | — | thô có | ← | ← | — | — | — | — |
| Nguồn (mã) | S03 | S03 | S06 | S06 | S06 | có | có | chỉ nhãn «Chưa xác minh» cho S03 | như thẻ |

Hàng «thô» đếm khoá có mặt trong bản chụp mới nhất của tin ở bảng stg của S06 (95.616 / 95.616 tin khớp được bản chụp). Có khoá
chưa chắc có giá trị dùng được, nên số ấy là trần. S03 chỉ đếm được ở canonical. Hướng, nội thất, pháp lý, view của S03 nằm
trong chữ bài, mà phiên này không đọc chữ bài (xem «Chưa đo được»).

**S01 (thuê ngắn hạn, bảng `listings`, 1.093 căn):** tên, loại phòng, phòng ngủ, số khách, toạ độ có ở 100%; giá niêm yết 975;
ảnh 1.073; phòng tắm 0; `property_type` 0. Lên cloud qua `listings`. Invest hiện ảnh (tối đa 10 tấm), toạ độ dùng cho bản đồ.
S01 không có dự án, toà hay địa chỉ: nguồn không cho. Ma trận trên không gồm S01.

## 2. Lỗ theo nhãn lớp

Mỗi lỗ mang đúng một nhãn. «Số tin» là số tin sẽ có thêm thông tin trên màn khi lấp lỗ.

| # | Lỗ | Nhãn lớp | Số tin | Ghi chú |
|---|---|---|---|---|
| L1 | Tên dự án trên thẻ và Trang tin | **có trên cloud, màn không hiện** (API chỉ trả mã nút) | 10.645 | qua bảng hạng + `asset_nodes` |
| L2 | Hạng giá, «so với N căn cùng phường/dự án» trên Trang tin | **API trả, màn không hiện** | 98.693 | chính sách: hiện cho mọi tin hay chỉ tin giá tốt (CG7) |
| L3 | Dự án theo danh bạ của tin chưa có hạng cấp dự án | **có ở máy thu, chưa lên cloud** | 1.086 | 11.731 − 10.645 |
| L4 | Toà, phân khu, căn theo danh bạ | **có ở máy thu, chưa lên cloud** | 1.278 toà · 349 phân khu · 33 căn | ba bảng `offer_*` |
| L5 | Chữ toà, chữ tầng của tin trên API | **có trên cloud, API không trả** | 4.734 toà · 207 tầng | |
| L6 | Nhãn «Block» thay vì «Toà» | **API trả, màn không hiện** (lệch từ vựng) | 4.734 | `CONTEXT.md` dùng «Toà» |
| L7 | Nội thất, pháp lý, hướng, tầng, kiểu căn, tình trạng bàn giao của S06 | **chưa có dữ liệu ở máy thu: bộ đọc chưa ra** (thô có) | nội thất 44.586 · pháp lý 39.066 · hướng 12.616 · tầng 3.757 | canonical chưa có cột; RESO-first trước khi thêm |
| L8 | Dự án của S06 căn hộ chưa nối | **chưa có dữ liệu ở máy thu: bộ gắn chưa ra** | ~4.800 có mã dự án nguồn chưa nối (13.512 thô − 8.696) | DA7, DA3 |
| L9 | Toà, tầng, căn của S03 theo danh bạ còn thấp (44%, 1%, 1%) | **chưa có dữ liệu ở máy thu: bộ gắn chưa ra** | 1.602 tin S03 căn hộ chưa có toà | MS3 |
| L10 | Ảnh | **có ở máy thu, chưa lên cloud** | 97.584 | luật cho ảnh đầu (02/11); URL trỏ CDN nguồn → PB4 |
| L11 | Đường của S03 | **chưa có dữ liệu ở máy thu: bộ đọc chưa ra** | 0 / 3.076 | phần lớn S03 là căn hộ trong dự án, nên giá trị thấp |
| L12 | Phòng tắm của S03 | **chưa có dữ liệu ở máy thu: bộ đọc chưa ra** | 0 / 3.076 | |
| L13 | Toạ độ tin rao | **có ở máy thu, chưa lên cloud** (không trong CLOUD_ALLOW) | 95.593 | có thể lộ số nhà; cần chính sách |
| L14 | Số tầng nhà, mặt tiền, toà, tầng, đường qua API | **có trên cloud, API không trả** | 24.658 · 30.155 · 93.574 | gộp vào lớp API (PB12) |
| L15 | Tên, SĐT người bán qua API | **bị luật chặn có chủ ý** cho tới lớp L3 (lời 28/11, chưa có mã) | 98.691 · 58.799 | PB19 |
| L16 | Số nhà | **bị luật chặn có chủ ý** (FRAMING §3.3, `streetOf`; CLOUD_ALLOW) | 19.853 | không phải lỗ |
| L17 | Mã căn chữ tin | **bị luật chặn có chủ ý** (chỉ hiện mã căn khi khớp danh bạ; không trong CLOUD_ALLOW) | 3.144 | |
| L18 | Đường dẫn trang gốc | **bị luật chặn có chủ ý** (`SOURCE_EXCLUDE`, tầng A theo tên miền) | — | ngoại lệ nút S01 riêng |
| L19 | S02, S08 | **bị luật chặn có chủ ý** (AGENTS luật 5) | — | |
| L20 | S05 | **chưa có dữ liệu ở máy thu: nguồn đứng** | 30 tin, lần cuối thấy 21/10 | làn ZCode (ZT) |
| L21 | SĐT S06 còn 55–62% | **chưa có dữ liệu ở máy thu: nguồn chưa thu số** | ~39.000 tin thiếu | làn ZCode (thu số S06) |
| L22 | Tỉnh/thành trên thẻ | **có trên cloud, màn không hiện** | 98.693 | nhỏ, đọc được qua phường |

## 3. Đối chiếu lộ trình và hàng đề xuất

### 3a. Lỗ đã có hàng

| Lỗ | Hàng | Mốc | Trạng thái 30/11 |
|---|---|---|---|
| L2 (phần tin giá tốt) | CG7 `can-gia-tot-tren-invest` | MS5a | đang làm trên nhánh (Cổng Phạm vi) |
| L4 (chữ toà, phân khu chưa đối chiếu) | PL37 `hien-toa-phan-khu-nguyen-van` | MS5a | chưa mở; `dung_tren` rỗng, cần L4 lên cloud để phân biệt hai nhãn |
| L8 | DA7 `noi-du-an-s06` (282 dự án), DA3 bảng nối | MS5b | DA3 xong (PR #601); DA7 chưa |
| L9 | PL20, PL36, DA75, GCH1, GCQ1, GCQ2, CG11, DA14 | MS3 | đang theo mốc |
| L7 (một phần, chỉ bộ lọc Ops) | CG12 `huong-view-noi-that` | MS5c | chưa mở; CG12 là bộ lọc Ops, không phủ hiện trên Invest |
| L7 (S03 hướng) | SV2 `s03-luu-tang-huong` | MS5c | chưa mở |
| L10 | AC1 `anh-tin-cong-khai`, PB4 `anh-tin-qua-api-kho-rieng`, NH2 | MS5c / MS5b | PB4 có nhánh; AC1 chưa mở |
| L4 (phía danh bạ) | DN4 `danh-ba-len-cloud` | MS5b | chỉ có `opportunity.md`; DN4 phủ toà, trục, căn, bảng nối dự án, **không** phủ bảng gắn tin `offer_*` |
| L14, L15 | PB12 (lớp đường data-api), PB19 (hồ sơ liên hệ người bán), MSA | MSA | chưa có mã lớp L0–L3 |
| L20, L21 | làn ZCode | — | báo LL |

### 3b. Hàng đề xuất mới, xếp theo «số tin thêm thông tin trên màn / công»

| Thứ tự | Mã tạm · slug | Lớp | Cỡ | Tin thêm trên màn | Phụ thuộc | DDL / ghi cloud | Chèn vào |
|---|---|---|---|---|---|---|---|
| 1 | **VT0** `ten-du-an-tren-tin` | màn | T2 | 10.645 có tên dự án. Gộp luôn nhãn «Block» → «Toà» (4.734 tin) và tỉnh/thành trên thẻ | không (đọc `offer_price_rank` + `asset_nodes` đã có) | không | **MS5a**, cùng CG7 hoặc ngay sau; có thể gánh vào CG7 nếu Cổng Phạm vi CG7 nới |
| 2 | **HG1** `hang-gia-tren-trang-tin` | màn | T2 | 98.693 có câu «so với N căn cùng phường/dự án, thấp/cao hơn trung vị X%» | CG7 (dùng chung khối hạng) | không | **MS5a**, sau CG7; cần Mạnh chốt chính sách hiện cho mọi tin |
| 3 | **TS1** `thuoc-tinh-nguon-s06` | máy thu → cloud → màn | T3 | nội thất 44.586 · pháp lý 39.066 · hướng 12.616 · tầng 3.757 (trần, theo khoá thô) | RESO-first (ADR-0011), migration máy thu, thêm cột vào CLOUD_ALLOW, DDL cloud | **có**: DDL cloud + nới CLOUD_ALLOW | **MS5c**: làm trước CG12 (CG12 dựng trên TS1 thay vì tự đọc thô). Phần sửa `floor_raw` S06 (3.757) nhỏ, tách ra MS3 được |
| 4 | **VT1** `gan-tin-len-cloud` | máy thu → cloud → màn | T3 | 1.278 toà · 349 phân khu · 33 căn «theo danh bạ», +1.086 tin có dự án | DDL cloud; PL37 dựng trên VT1 | **có**: DDL cloud cho ba bảng `offer_*` + thêm vào FILL | **MS5a** trước PL37 (PL37 cần biết tin nào đã đối chiếu); số tăng theo MS3 khi PL20, PL36 gắn thêm |
| 5 | (đã có) **AC1 + PB4** ảnh | cloud + màn | T3 | 97.584 | PB4 (kho ảnh riêng), NH2 | có (kho ảnh, sync) | giữ **MS5c**; nhiều tin nhất nhưng công lớn nhất |
| 6 | **API1** `data-api-truong-vi-tri` | API | T2 | toà 4.734 · tầng 207 · đường 93.574 · số tầng 24.658 · mặt tiền 30.155 · tên dự án 10.645 trên API | PB12 (lớp đường) | không | **MSA** |
| 7 | **S3D1** `s03-doc-duong-wc` | máy thu | T2 | đường, phòng tắm của S03 (tối đa 3.076; chưa đo được bao nhiêu bài có nêu) | PL13 (bộ đọc) | không | gộp vào PL13 / **MS3** nếu PL13 còn mở; nếu không thì để sau MS5c |
| 8 | **VT2** `vi-tri-ke-thua-danh-ba` | màn (đọc danh bạ trên cloud) | T2 | địa chỉ và toạ độ dự án trên tin: 2.421 hôm nay, tối đa ~11.700 khi danh bạ đủ địa chỉ S07, S08 | VT1 (bảng gắn tin lên cloud), DN4 (danh bạ lên cloud), DA11, DA15 (địa chỉ dự án thành phát biểu) | có, qua VT1 và DN4; VT2 tự nó không thêm DDL | **MS5b**, cạnh DA13 (trang dự án dùng chung khối địa chỉ) |

VT0 và HG1 không cần DDL và đổi số trên màn nhiều nhất trên mỗi đơn vị công: 10.645 và 98.693 tin, chỉ chạm màn Invest. TS1 cho
số lớn kế tiếp nhưng cần lời riêng của Mạnh cho DDL cloud. VT1 cho ít tin hơn nhưng là móng của PL37 và của MS3 trên Invest.

### 3c. Vị trí kế thừa từ danh bạ (Mạnh 30/11)

Nguyên tắc: **vị trí của tin không đọc từ chữ bài, mà kế thừa từ danh bạ.** Tin chỉ cần gắn đúng vào nút sâu nhất biết được
(căn, toà, phân khu, dự án). Địa chỉ (số nhà, đường), toạ độ và phường đi theo danh bạ, mỗi giá trị kèm nguồn công bố (thông
tin dự án là công khai, ROADMAP §3 mục 38). Khi hiện, Trang tin ghép hai phần: «Toà · Dự án · số nhà, đường, phường», ghi
«theo danh bạ».

```
Tin ──gắn──▶ Căn ──thuộc──▶ Toà ──thuộc──▶ (Phân khu) ──thuộc──▶ Dự án
                               │                                    │
                        toạ độ toà (nếu có)         địa chỉ (số nhà, đường), toạ độ, phường
```

- Việc của tin chỉ là gắn. S03 gắn theo tên toà, dự án trong bài và quy ước nhóm; S06 gắn theo mã dự án của nguồn.
- Việc của danh bạ là giữ địa chỉ và toạ độ cho dự án và toà. Sửa ở danh bạ thì mọi tin gắn vào đổi theo.
- Không đụng luật giấu số nhà của tin nhà riêng (FRAMING §3.3): số nhà hiện ra là của dự án, không phải của căn.
- Kèm theo là phép soát gắn sai: phường của tin so với phường của dự án. Hôm nay 233 / 8.754 tin S06 đã gắn dự án nằm khác
  phường của dự án (2,7%), một danh sách soát rẻ, không cần đọc chữ bài. Với S03 phép soát này yếu (66 / 8.369), vì phường
  của tin S03 phần lớn suy từ chính dự án.

**Hôm nay đường này cho được bao nhiêu (tin hiện được):**

| | Tin có dự án | Tin nhận địa chỉ, toạ độ dự án qua danh bạ |
|---|---|---|
| S03 | 3.034 (9 dự án) | 2.104 (69%): 5 / 9 dự án có địa chỉ |
| S06 | 8.692 (334 dự án) | 317 (4%): 6 / 334 dự án có địa chỉ |
| Toà | 1.278 tin S03 gắn toà | 0: 937 toà, chưa toà nào có toạ độ hay địa chỉ; lùi về toạ độ dự án |

Chỗ hở nằm ở danh bạ, không ở tin:
- Danh bạ có 660 dự án, 490 dự án có phường. Bảng chuẩn (dự án, toà, phát biểu thuộc tính) chưa có cột toạ độ hay địa chỉ.
  Toạ độ chỉ lấy được qua bản thô S08 nối vào: 154 dự án.
- S08 có địa chỉ cho 732 dự án và toạ độ cho 719, nhưng mới 159 dự án nối vào danh bạ (bảng nối: 159 «nối», 18 «chưa nối»).
- S07 có địa chỉ và toạ độ cho 112 dự án, chưa dự án nào vào bảng nối (DA11).

**Vì sao không gắn thẳng tin theo toạ độ của tin:** toạ độ S06 là điểm làm tròn. 61% tin S06 dùng chung một điểm với từ 20 tin
trở lên. Thử trên 318 tin căn hộ đã gắn đúng dự án có điểm: 47 tin (15%) nằm trong 300 m quanh điểm dự án, trung vị cách
1.022 m. Khớp tên đường của tin với địa chỉ dự án cũng yếu: 18 / 258 (7%). Toạ độ và đường của tin vì vậy chỉ đáng làm bộ
lọc ứng viên và phép soát, không làm căn cứ gắn. S03 không có toạ độ và không có đường.

Hàng: **VT2** (bảng 3b, thứ tự 8). Phần dữ liệu đã có hàng: DA11 (địa chỉ S07), DA15 (kho thuộc tính dự án), DN4 (danh bạ lên
cloud), DA13 (trang dự án). Đề xuất thêm vào hợp đồng DA15: địa chỉ và toạ độ dự án, toà là field bắt buộc khai, tra RESO trước
(ADR-0011). Phép soát 233 tin khác phường là việc nhỏ, gộp được vào DA14 (chỉ số mức gắn) hoặc DA7.

### 3d. Rà cách ghép theo RESO DD 2.1 (30/11)

Tra thẳng bản máy đọc DD 2.1 tại máy (`research-local/reso/dd-2.1.json`, xem ADR-0013 «Tham chiếu»), rồi đối chiếu với danh
bạ ở máy thu.

**Cách DD 2.1 ghép các bảng:**

```
Property (= một tin) ──UniversalPropertyId──▶ Building (= toà)
   │  UniversalPropertySubId = căn trong toà         │ ComplexId / ComplexName  (phân khu: field, không phải resource)
   │  UnitNumber, UnitFloorLocation                  │ SubdivisionName          (dự án: field, không phải resource)
   │                                                 │ StreetNumber, StreetName, UnparsedAddress, City,
   │                                                 │ StateOrProvince, Latitude, Longitude
   ├─ Media, HistoryTransactional: ghép chung bằng ResourceName + ResourceRecordKey
   ├─ PropertyRooms, PropertyUnitTypes: con của tin qua ListingKey (không phải danh mục căn)
   └─ ListAgent → Member, ListOffice → Office
```

- Tin và toà không có khoá ngoại hay navigation trực tiếp; chúng gặp nhau qua UPI, field có ở cả hai resource.
- Không có resource dự án, phân khu, căn, trục. Dự án, phân khu là field chữ trên `Building`; căn là SubId + `UnitNumber` trên tin.
- **RESO đặt địa chỉ và toạ độ trên `Building`.** `Property` có cùng bộ field địa chỉ, cộng `MapCoordinateSource` (chữ tự do)
  để ghi toạ độ lấy từ đâu. Tin nhận địa chỉ từ toà là đúng chỗ của RESO.
- Lookup `ResourceName` của 2.1 chỉ có Association, Contacts, Member, Office, Property, không có Building, dù `Building` có
  expansion `Media`. Ảnh toà cần giá trị local `Building`, khai như extension.

**So với cách đang làm:**

| Điểm | ADR-0013/0016 | Đang chạy ở máy thu | Đánh giá |
|---|---|---|---|
| Gắn tin → toà, căn | phát biểu UPI trên tin, bộ phân xử chọn (ADR-0016 §5) | `offer_building`, `offer_unit`, `offer_project` là view trên `field_assertions`; 49.321 phát biểu `universal_property_id`, 12.128 `universal_property_sub_id` | đúng RESO |
| Dự án, phân khu | họ Vùng (`asset_nodes`), extension | 660 dự án, 82 phân khu | đúng, vì RESO không có resource dự án |
| Căn, trục, thửa | resource local trong sổ extension | 111.697 căn (diện tích 84.822, phòng ngủ 78.550, hướng 67.895 căn có phát biểu) | đúng |
| **Kế thừa danh bạ → tin** (ADR-0016 §7) | loại hình, diện tích, tầng, phòng, toà, dự án, hướng, toạ độ, vùng | **chỉ `area_id`**: 128.696 tin, cộng 70 toà | **lỗ chính**: đây là lý do màn chỉ có phường |
| Địa chỉ, toạ độ toà | field chuẩn của `Building` | 937 toà, 0 toà có địa chỉ hay toạ độ | thiếu dữ liệu, dù RESO có sẵn chỗ |
| Địa chỉ dự án | chưa khai | bản thô S08: 732 dự án (159 đã nối); S07: 112 (0 đã nối) | thiếu chỗ chứa |
| Cloud | DN4 (danh bạ), VT1 (bảng gắn) | cloud chưa có UPI trên tin, chưa có toà, căn | nên ghép bằng UPI như RESO |

**Đề xuất chỉnh cách làm:**

1. **Địa chỉ, toạ độ đặt trên toà** bằng đúng field DD 2.1 của `Building` (`UnparsedAddress`, `StreetName`, `StreetNumber`,
   `Latitude`, `Longitude`), ghi thành phát biểu có nguồn (S07, S08, S09, S16). Không cần field mới.
2. **Dự án giữ địa chỉ của chính nó làm giá trị dự phòng.** DA15 đang định mở `resource_name` `Subdivision`, `Complex` cho
   `field_assertions`. RESO không có hai resource này, nên khai là extension trong sổ ADR-0016 §11, chỉ cho thuộc tính cấp dự
   án: chủ đầu tư, pháp lý, quy mô, địa chỉ dự án.
3. **Chuỗi kế thừa ba nấc, dùng luật §7 sẵn có:** dự án → toà (chỉ khi toà chưa có địa chỉ riêng) → tin (`StreetName`, `City`,
   `Latitude`, `Longitude`, với `MapCoordinateSource` ghi «danh bạ»). Mỗi nấc là phát biểu `registry_inherit`, không đè; mâu
   thuẫn ra thẻ duyệt (233 tin S06 khác phường dự án là loại này).
4. **Mở kế thừa căn → tin** cho các field đã có trên căn (diện tích, phòng ngủ, hướng). Nút nghẽn là độ sâu gắn (mới 33 tin tới
   căn), nên phần này đi theo MS3, MS4.
5. **Đổi hình VT1 + DN4 cho khớp RESO:** cloud nhận tin mang `UniversalPropertyId` / `UniversalPropertySubId` đã phân xử, và bảng
   `buildings` mang tên toà, `ComplexName`, `SubdivisionName`, địa chỉ, toạ độ; màn ghép hai bảng bằng UPI. Không đưa
   `field_assertions` thô hay view gắn lên cloud. VT2 khi ấy chỉ còn là phần đọc ghép trên màn.
6. Nhãn «Block» trên Trang tin là `Property.BuildingName` (chữ tin đăng): đổi thành «Toà», kèm «theo tin đăng» để phân biệt với
   «theo danh bạ» (VT0).

Hàng chạm: DA15 (khai extension, thêm field địa chỉ), DN4 và VT1 (gộp quanh UPI), VT2 (đọc ghép), ADR-0016 §7 (danh sách field
kế thừa cần bộ phân xử chạy thật, không chỉ `area_id`). Phần mở rộng kế thừa (điểm 3, 4) chưa có hàng: đề xuất **KT1
`ke-thua-danh-ba-mo-rong`** (T2, máy thu, không DDL cloud, dựng trên DA15 + DA11; chèn MS5b trước VT2).

## 4. Việc cần Mạnh quyết ở cổng

1. **Cổng Đáng cho năm hàng mới:** VT0, HG1, TS1, VT1, VT2 (API1, S3D1 là hàng nền, giám sát xếp).
2. **Chính sách hiện (Cổng Phạm vi của HG1):** hiện câu hạng giá «so với N căn» cho **mọi** tin trên Trang tin, hay chỉ cho tin
   máy chấm giá tốt (CG7)? Tin giá cao hơn trung vị có hiện «cao hơn X%» không?
3. **DDL và ghi cloud:** (a) VT1: ba bảng `offer_project`, `offer_building`, `offer_unit` trên cloud, thêm vào FILL; (b) TS1: cột
   nội thất, pháp lý, hướng, tầng mới của `sale_offers` trên cloud, và nới CLOUD_ALLOW.
4. **Chính sách toạ độ tin rao (L13):** giữ ở máy thu (vì toạ độ có thể lộ số nhà, trái FRAMING §3.3), hay cho lên cloud ở mức
   làm tròn cho bản đồ khu?
5. **Thứ tự trong MS5a:** chèn VT0 và HG1 cạnh CG7, và VT1 trước PL37. Việc này làm MS5a dài thêm hai hàng T2 và một hàng T3.
6. **Cổng Đáng cho VT2 và bổ sung hợp đồng DA15:** vị trí của tin kế thừa từ danh bạ (địa chỉ, toạ độ dự án và toà là field
   của danh bạ), hiện trên Trang tin với nhãn «theo danh bạ».
7. **Rà RESO (mục 3d):** duyệt chỉnh DA15 (khai `Subdivision`, `Complex` là extension, thêm địa chỉ dự án), gộp VT1 + DN4 quanh
   UPI, và Cổng Đáng cho KT1 (mở kế thừa danh bạ → tin ngoài `area_id`).

## 5. Chưa đo được

- **Hướng, view, nội thất, pháp lý, đường, phòng tắm của S03:** các trường ấy nằm trong chữ bài; phiên Opus không đọc chữ bài.
  Cần một lượt đếm của model đọc tin, hoặc đếm phát biểu sau khi PL13 / SV2 chạy.
- **Giá trị dùng được trong khoá thô S06:** mới đếm khoá có mặt, chưa đếm giá trị rỗng hay rác. Số ở L7 là trần.
- **View của S06:** không thấy khoá thô riêng; có thể nằm trong `ad_features` hay `pty_characteristics`, chưa mở.
- **Màn thật:** đối chiếu bằng mã (`offer-card.tsx`, `offer-body.tsx`, `offers-public.ts`), chưa bấm trên bản đang chạy.
- **Toạ độ qua data-api:** mã khai `latitude`, `longitude`, nhưng `sale_offers` trên cloud không có hai cột ấy. Chưa gọi API thật
  để xem trả `null` hay lỗi.
- **Số của M5** (`vi-tri-tin-tren-invest-3011.md`, bản chép DB 28/11, 103.806 tin) lệch bản này (98.700) vì khác ngày chụp.
  Tỉ lệ khớp: S06 căn hộ có dự án 35% (M5) so với 34% ở đây; S03 căn hộ có toà danh bạ 1.287 so với 1.278; cloud có dự án qua
  hạng 10.646 so với 10.645. M5 ghi «12.313 tin có dự án»; bản này đếm được 11.731 trên tập hiện được.

## Phụ lục: lệnh đo

Mọi truy vấn chạy trong `BEGIN READ ONLY; SET statement_timeout='90s'; … COMMIT;`, lúc 30/11 khoảng 10:30–11:10Z.

**P0. Tập tin hiện được (`VISIBLE`, dùng chung cho P1–P3):**

```sql
WITH v AS (SELECT o.* FROM sale_offers o
 WHERE o.kind IN ('sale','rent_lt') AND o.property_type IS NOT NULL AND o.property_type <> 'unknown'
   AND o.price_vnd > 0 AND o.area_m2 > 0 AND o.area_id IS NOT NULL
   AND (o.kind <> 'sale' OR o.price_vnd >= 500000000)
   AND (o.kind <> 'rent_lt' OR (o.price_vnd >= 500000 AND o.price_vnd < 500000000))
   AND o.source NOT IN ('S02','S08') AND o.last_seen >= now() - interval '30 days')
```

**P1. Ma trận máy thu (DB máy thu):**

```sql
SELECT v.source, v.kind,
  CASE WHEN v.property_type='apartment' THEN 'can_ho' WHEN v.property_type IN ('house','land') THEN 'nha_dat' ELSE 'khac' END,
  count(*), count(*) FILTER (WHERE p.project_node_id IS NOT NULL) AS du_an,
  count(*) FILTER (WHERE b.subzone_node_id IS NOT NULL) AS phan_khu,
  count(*) FILTER (WHERE b.muc='toa' AND b.status='gan') AS toa_db, count(*) FILTER (WHERE v.block_raw IS NOT NULL) AS toa_chu,
  count(*) FILTER (WHERE u.floor IS NOT NULL) AS tang_db, count(*) FILTER (WHERE v.floor_raw IS NOT NULL) AS tang_chu,
  count(*) FILTER (WHERE u.muc='can') AS can_db, count(*) FILTER (WHERE v.unit_number IS NOT NULL) AS ma_can_chu,
  count(*) FILTER (WHERE v.street_number IS NOT NULL), count(*) FILTER (WHERE v.street_raw IS NOT NULL),
  count(*) FILTER (WHERE v.district_raw IS NOT NULL), count(*) FILTER (WHERE v.bedrooms IS NOT NULL),
  count(*) FILTER (WHERE v.bathrooms IS NOT NULL), count(*) FILTER (WHERE v.stories IS NOT NULL),
  count(*) FILTER (WHERE v.frontage_length IS NOT NULL), count(*) FILTER (WHERE v.price_perm2 IS NOT NULL),
  count(*) FILTER (WHERE r.offer_id IS NOT NULL) AS hang, count(*) FILTER (WHERE r.cap='du_an') AS hang_du_an,
  count(*) FILTER (WHERE v.latitude IS NOT NULL), count(*) FILTER (WHERE v.seller_name IS NOT NULL),
  count(*) FILTER (WHERE v.seller_phone IS NOT NULL), count(*) FILTER (WHERE m.k IS NOT NULL) AS co_anh
FROM v
LEFT JOIN offer_project p ON p.offer_id=v.offer_id AND p.status='mot_du_an'
LEFT JOIN (SELECT DISTINCT ON (offer_id) * FROM offer_building WHERE status='gan' ORDER BY offer_id, (muc='toa') DESC) b ON b.offer_id=v.offer_id
LEFT JOIN (SELECT DISTINCT ON (offer_id) * FROM offer_unit WHERE status='gan' ORDER BY offer_id, (muc='can') DESC, floor NULLS LAST) u ON u.offer_id=v.offer_id
LEFT JOIN (SELECT DISTINCT ON (offer_id) offer_id, cap FROM offer_price_rank ORDER BY offer_id, (cap='du_an') DESC) r ON r.offer_id=v.offer_id
LEFT JOIN (SELECT DISTINCT resource_record_key k FROM media) m ON m.k=v.offer_id
GROUP BY ROLLUP(1,2,3) ORDER BY 1,2,3;
```

Kết quả tổng: 98.700 tin; S03 3.076; S06 95.624; dự án 11.731; phân khu 349; toà danh bạ 1.278; chữ toà 4.734; căn danh bạ
33; chữ mã căn 3.144; số nhà 19.853; đường 93.580; hạng 98.700; hạng cấp dự án 10.647; có ảnh 97.584.

**P2. Cloud:** cùng P0 và cùng các cột của P1 mà cloud có (`block_raw`, `floor_raw`, `street_raw`, `district_raw`, `bedrooms`,
`bathrooms`, `stories`, `frontage_length`, `price_perm2`, `seller_name`, `seller_phone`, hạng qua `offer_price_rank`). Cột của
`sale_offers` trên cloud đọc từ `information_schema.columns`: không có `street_number`, `unit_number`, `latitude`,
`longitude`, `listing_url`; các bảng `offer_project`, `offer_building`, `offer_unit`, `media` vắng. Kết quả tổng: 98.693 tin;
hạng cấp dự án 10.645; chữ toà 4.734; chữ tầng 207; đường 93.574; SĐT 58.799; tên 98.691.

**P4. S05, S01:**

```sql
SELECT source, kind, property_type, count(*), max(last_seen) FROM sale_offers WHERE source='S05' GROUP BY 1,2,3;
SELECT count(*), count(*) FILTER (WHERE last_seen >= now()-interval '30 days'), count(price_listed), count(latitude),
  count(*) FILTER (WHERE jsonb_array_length(photo_urls) > 0), count(bathrooms), count(property_type) FROM listings;
```

**P5. Bảng gắn ở máy thu:** `SELECT status, muc, count(*) FROM offer_building GROUP BY 1,2;` (tương tự `offer_unit`,
`offer_project`; `offer_price_rank` theo `cap`).

**Mã đối chiếu:** `pipeline/sync-cloud.mjs` (FILL, CLOUD_ALLOW, PII_EXCLUDE, SOURCE_EXCLUDE, CHILD_OF_LIVE);
`app/src/lib/offers-public.ts`, `app/src/lib/offers-filters.ts`; `app/src/components/listing/offer-card.tsx`, `offer-body.tsx`;
`data-api/src/routes/listings.ts`; `app/src/lib/deals.ts`, `app/src/components/ops/deal-body.tsx`;
`docs/plan/lo-trinh.json` (origin/main 30/11).

**P3. Khoá thô S06:** nối tin hiện được của S06 (`originating_system_key`) với bản chụp mới nhất trong 30 ngày của bảng stg S06
(theo mã tin), đếm khoá có mặt trong `payload`: `direction`, `balconydirection`, `furnishing_sell`/`furnishing_rent`,
`property_legal_document`, `floornumber`, `block`, `unitnumber`, `apartment_type`, `property_status`, `projectid`,
`number_of_images > 0`. Tên bảng stg ở bản tại máy (tầng A theo tên). Kết quả: 95.616 / 95.616 khớp; nội thất 44.586; pháp lý
39.066; hướng 12.616; ban công 3.219; tầng 3.757; toà 2.767; mã căn 2.556; kiểu căn 25.650; tình trạng 3.053; mã dự án nguồn 13.512.

**P6. Vị trí kế thừa từ danh bạ (máy thu):**

```sql
-- nút dự án có địa chỉ, điểm qua bản thô S08 đã nối
WITH pa AS (SELECT pl.asset_node_id nut, bool_or(s.project_address IS NOT NULL) co_dc, bool_or(s.point_lat IS NOT NULL) co_diem
  FROM project_links pl JOIN (SELECT DISTINCT ON (project_id::text) project_id::text pid, project_address, point_lat
    FROM stg_s08_project ORDER BY project_id::text, fetched_at DESC) s ON s.pid = pl.source_project_id
  WHERE pl.source='S08' AND pl.status='noi' GROUP BY 1)
SELECT v.source, count(*), count(*) FILTER (WHERE pa.co_dc), count(DISTINCT p.project_node_id),
       count(DISTINCT p.project_node_id) FILTER (WHERE pa.co_dc)
FROM v JOIN offer_project p ON p.offer_id=v.offer_id AND p.status='mot_du_an' LEFT JOIN pa ON pa.nut=p.project_node_id GROUP BY 1;
-- khác phường: o.area_id <> ALL(asset_nodes.area_ids) trên tin đã gắn dự án
-- khoảng cách: st_distance(điểm tin, điểm dự án S08) trên tin S06 căn hộ đã gắn; điểm chung: GROUP BY latitude, longitude HAVING count(*) >= 20
```

Kết quả: S03 3.034 / 2.104 / 9 / 5; S06 8.692 / 317 / 334 / 6; khác phường S06 233 / 8.754, S03 66 / 8.369; 318 tin có điểm,
47 trong 300 m, trung vị 1.022 m; khớp đường 18 / 258; 61% tin S06 ở điểm chung từ 20 tin.

**P7. Rà RESO DD 2.1 (tệp tại máy, máy thu):** đọc `fields`, `lookups` của `dd-2.1.json`: đếm field theo resource, field kiểu
`org.reso.metadata.*` (navigation), field khoá (`*Key`, `*Id`), field địa chỉ/toạ độ của `Property` và `Building`, lookup
`ResourceName`, `MapCoordinateSource`. DB máy thu: `pg_class.relkind` của `offer_*` (view); `SELECT method, resource_name,
count(*) FROM field_assertions WHERE retracted_at IS NULL GROUP BY 1,2;` (`registry_inherit`: Property 128.696, Building 70, chỉ
field `area_id`); `SELECT field, count(*) … WHERE resource_name='Property' AND field ~ 'universal'`; `SELECT count(*) FROM buildings`
(937), `units` (111.697).
