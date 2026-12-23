# Bảng phủ ca — DA81

Đếm 23/12/2026, chỉ đọc, trên bản chép DB máy thu ở M5 (20–21/12), bằng `probes/dem-doc-lap.sql` (không dùng mã của lệnh). Lần thu S16 mới nhất có 5.369 mã; 3.046 mã có căn
trong danh bạ, cả 3.046 chưa có thuộc tính S16 nào.

## 1. Loại nhà nguồn khai × căn có ở cloud không

| Nhà | Mã nguồn | Trên cloud | Ngoài cloud | Ô loại nhà |
|---|---|---:|---:|---|
| Cao tầng | APARTMENT | 124 | 0 | ghi căn hộ |
| Cao tầng | SHOP_HOUSE | 7 | 0 | ghi mặt bằng |
| Cao tầng | UNDEF | 5 | 0 | nguồn không khai |
| Thấp tầng | ROW_HOUSE, SEMI_DETACHED_VILLA, DETACHED_VILLA, QUADRUPLE_VILLA | 1.739 | 100 | trên cloud: giữ; ngoài cloud: ghi nhà riêng |
| Thấp tầng | SHOP_HOUSE, SEMI_DETACHED_SHOP, DETACHED_SHOP | 447 | 72 | giữ |
| Thấp tầng | COMMERCIAL_SERVICE | 430 | 0 | ghi mặt bằng |
| Thấp tầng | UNDEF | 14 | 108 | nguồn không khai |
| **Tổng** | | **2.766** | **280** | ghi 661 · giữ 2.258 · không khai 127 |

Bốn khu sẽ rời nếu ghi hết: 1.848 căn của lần thu này, gồm 1.739 nhà thấp tầng và 109 shophouse (Kinh Đô Ánh Sáng 108, Vịnh Thiên Đường 2A 1), không loại nào khác. 109 căn ấy tính vào lý do
shophouse. 430 căn `COMMERCIAL_SERVICE` nằm ở sáu toà khác.

`ROW_SHOP_HOUSE` có trong luật nhưng lần thu này 0 căn: giữ trong test cấy.

111 mã shophouse xây kiểu song lập (61 `SEMI_DETACHED_SHOP`), đơn lập (35 `DETACHED_SHOP`), biệt thự (15 `SHOP_VILLA`) của mọi lần thu: mục 81 ghi chưa chốt thuộc nhóm nào. Lần thu này có 16 căn
(15 và 1), nằm trong 519 căn để trống. `SHOP_VILLA` hôm nay không có dòng trong `LOAI_HINH_S16` và 0 căn ở lần thu này; vẫn đưa vào danh sách giữ để không ai ghi nhầm về sau.

## 2. Ô ghi và ô giữ

| Trường | Dòng ghi | Ô giữ |
|---|---:|---:|
| sàn, thông thuỷ | 3.046 | 0 |
| tim tường | 136 | 0 |
| đất | 2.910 | 0 |
| phòng ngủ | 2.911 | 0 |
| WC | 70 | 0 |
| hướng | 2.748 | 0 |
| loại nhà | 661 | 2.258 |
| **Tổng** | **12.482** | **2.258** |

Ô giữ theo dự án: khu thấp tầng Ocean Park 3 1.594, Ocean Park 2 145; shophouse Ocean Park 3 189, Ocean Park 2 166, Grand Park 151, Ocean Park 1 13.

## 3. Hai lối

| | Trước | Lối 1: giữ | Lối 2: ghi cả loại nhà của khu |
|---|---:|---:|---:|
| Toà bị L4 loại (`v_toa_l4`) | 25 | 25 | 29 |
| Toà ở bản chiếu | 913 | 913 | 909 |
| Căn ở bản chiếu | 310.392 | 310.392 | 306.819 |
| Căn trên cloud có thêm số | | 2.766 | 918 |
| Căn rời cloud | | 0 | 3.573 |

Bản chiếu ở hai lối đo bằng lệnh bản thử trên DB lượt ở M5 (đã xoá). Số dòng ghi của lối 1 là bản thử trừ 519 ô shophouse, và khớp phép đếm độc lập ở mục 2.

## 4. Trạng thái ô loại nhà trước khi chạy

| Ca | Căn hôm nay | Xử lý |
|---|---:|---|
| Chưa có, ghi được | 661 | ghi |
| Chưa có, phải giữ | 2.258 | để trống, đếm, hiện «Chưa chốt loại hình» |
| Đã có từ lượt trước, căn không có trong lần thu này | 84.822 căn | không đụng |
| Đã có từ lượt trước, căn có lại trong lần thu sau | 0 (3.845 căn shophouse sẽ gặp khi S16 thu lại) | giữ giá trị cũ; test cấy |

## 5. Ai đọc đầu ra này phía sau

| Bên đọc | Đọc gì | Đổi gì |
|---|---|---|
| Trang dự án của Danh bạ, máy thu | `v_unit_thuoc_tinh` | thêm 3.046 căn có số; nhãn «Chưa chốt loại hình» |
| Bản chiếu lên cloud, rồi API | `v_chieu_units` (sàn, phòng ngủ, WC, loại nhà) | 2.766 căn có thêm số, 0 căn rời |
| Soát diện tích danh mục với dải của tin (`pipeline/lib/dien-tich-suy-ra.mjs`) | `v_unit_thuoc_tinh` | có thể thêm vài thẻ soát; E1 đếm trước và sau, trần thêm 30 |
| Lệnh bù của DA77 | bảng nạp S16 và phát biểu | không đổi: DA77 đọc bảng nạp nên đã coi các ô này là S16 có số; E1 chạy lại lệnh ấy, phải in thêm 0, rút 0 |
| Giá chủ đầu tư (`v_s16_gia_cdt`) | bảng nạp S16 | không đổi; E1 băm trước và sau |
