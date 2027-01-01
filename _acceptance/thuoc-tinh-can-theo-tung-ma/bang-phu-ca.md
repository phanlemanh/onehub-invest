# Bảng phủ ca — DA80 thuộc tính căn lấy lần thu mới nhất của từng mã (đo 24/12/2026)

Đo 05:10–05:12 giờ VN 24/12 qua khe chấm M5, giao dịch chỉ đọc trên bản chép DB máy thu ngày 20–21/12, bản này chưa có lượt ghi của DA77 và DA81. Bài đo `probes/do-truoc.mjs`, đầu ra
`probes/do-truoc-2412.txt`. Không fixture viết tay. Không ghi mã căn.

Đo bổ sung 06:12 cùng ngày, cũng qua khe M5: `probes/do-bo-sung.mjs`, đầu ra `probes/do-bo-sung-2412.txt`. Lượt này đếm lại các số S16 từng lấy ngày 23/12 bằng khoá quản trị M5; mọi số khớp. Còn hai mốc của
hồ sơ DA81 chưa đếm lại ở đây: 2.258 ô để trống và 3.845 căn shophouse; E8 đếm trước khi ghi bất cứ gì.

## 1. Ô «Chưa vào danh bạ» × dự án

| Dự án | Hôm nay | Theo từng mã | Giây hôm nay | Giây câu mới | Ai đọc phía sau |
|---|---:|---:|---:|---:|---|
| Ocean Park 1 | 4 | 821 | 2,0 · 2,0 | 2,1 · 2,1 | người xem trang dự án của Danh bạ, máy thu |
| Ocean Park 3 | 470 | 1.262 | 2,2 | 2,2 | như trên |
| Ocean Park 2 | 0 | 0 | 2,0 | 2,5 | như trên |
| Grand Park | 0 | 0 | 2,0 · 1,9 | 2,0 · 1,9 | như trên |
| Smart City | 0 | 0 | 2,1 | 2,1 | như trên |
| **Cộng** | **474** | **2.083** | | | |

Câu đếm SQL viết riêng ra đúng 4 → 821 và 470 → 1.262. Ô này chỉ đếm mã đã có trong bảng thuộc tính S16,
nên mã mà nguồn chưa trả thuộc tính (Smart City còn 19.574) không nằm ở đây.

## 2. Mã S08 qua chín lần thu (24/10–19/12)

Ở dự án nối được với S16, tức phần lệnh bù thật sự đọc:

| Ca | Số mã | Hôm nay | Sau hàng này |
|---|---:|---|---|
| Từng thấy | 4.165 | | |
| Thấy hơn một lần | 4.012 | | |
| Rời, không có ở lần thu mới nhất | 785 | mất số ở lượt ghi sau | giữ số, đếm theo ngày thấy lần cuối |
| Rời rồi quay lại | 306 | số mất rồi có lại | số giữ suốt |
| Dự án tụt quá nửa số mã rồi không hồi | 1 dự án | mất số của hơn nửa số căn | giữ số |

Trong 4.165 mã không mã nào bị viết hai kiểu, không mã nào đổi mã dự án ở nguồn. Chọn lần thu theo mã đã chuẩn hoá hay theo mã thô ra cùng 790 ô. Vẫn dùng mã đã chuẩn hoá, vì phần gộp phía sau dùng khoá ấy.

Tính mọi dự án S08 đã nối danh bạ thì 20.414 mã từng thấy, 16.819 còn, 3.595 đã rời.

## 3. Giá trị giữa hai lần thu liền nhau (25.673 lần so mỗi cột)

| Cột | Nguồn sửa số | Thành trống | Trống thành có | Sửa rồi sửa lại |
|---|---:|---:|---:|---:|
| Sàn xây dựng (thấp tầng) | 97 | 0 | 0 | 2 |
| Thông thuỷ | 48 | 0 | 0 | 6 |
| Tim tường | 16 | 0 | 0 | 0 |
| Đất | 15 | 0 | 0 | 2 |
| Hướng | 3 | 0 | 0 | 0 |
| Loại nhà, phòng ngủ, WC | 0 | 0 | 0 | 0 |

Nguồn sửa số là có thật nhưng hiếm; nguồn bỏ trống chưa xảy ra. Vì vậy «lấy dòng mới nhất của mã» và «lấy số khác trống mới nhất của từng ô» ra cùng một kết quả ở cả chín tuần. Chọn cách
đầu, đơn giản hơn; ca bỏ trống vẫn có luật và có test.

## 4. Phát lại chín tuần: thêm, rút mỗi lượt

| Lần thu | Đọc theo dự án: ô · thêm · mất | Đọc theo từng mã: ô · thêm · mất · đổi số |
|---|---|---|
| 24/10 | 595 | 595 |
| 01/11 | 928 · 354 · 21 | 949 · 354 · 0 · 2 |
| 07/11 | 942 · 24 · 10 | 961 · 12 · 0 · 0 |
| 14/11 | 712 · 10 · 240 | 984 · 23 · 0 · 0 |
| 21/11 | 712 · 12 · 12 | 747 · 6 · 243 · 1 |
| 28/11 | 717 · 15 · 10 | 754 · 7 · 0 · 2 |
| 05/12 | 736 · 36 · 17 | 786 · 32 · 0 · 1 |
| 12/12 | 741 · 14 · 9 | 790 · 4 · 0 · 3 |
| 19/12 | 723 · 6 · 24 | 790 · 0 · 0 · 1 |

- Theo từng mã, căn rời bảng hàng không còn làm mất ô nào. Lần mất duy nhất (243) là hướng ở Ocean Park 2 tụt dưới 90%: 79 trên 88.
- Lượt đầu sau lượt ghi của DA77: thêm 67 ô, rút 0, đổi 0. Theo trường: Grand Park phòng ngủ 17, Ocean Park 2 sàn 25, đất 25.
- 67 trong 790 ô là của 42 căn đã rời bảng hàng, thấy lần cuối từ 24/10 tới 12/12.
- Nhóm gần ngưỡng nhất: hướng Ocean Park 2, 83 trên 93, giữ 292 ô chưa ghi.

## 5. S16 và S10

| Nguồn | Hôm nay | Sau hàng này |
|---|---|---|
| S16 | bốn lần thu: 27/11 5.369 mã, 24/11 511, 18/11 95.798, một lần không giờ 5.369 (không mã nào chỉ có ở lần này); lệnh ghi chỉ thấy lần 27/11 trên tổng 101.167 mã; phần tính «ô S16 đã có số» của lệnh bù đã đọc theo từng mã từ DA77 | lệnh ghi thấy đủ; so với số đang sống: 424.046 ô trùng, 0 ô đổi, 0 ô mất, 14.569 ô mới đều thuộc 3.046 căn của DA81; sau DA81 còn 0; phòng cho lần thu sau. Không căn nào mang hai mã |
| S10 | 0 dự án nối, 0 ô | 0 ô; luật có sẵn cho lúc DA79 nối |

Ô loại nhà mà DA81 để trống: S16 vẫn có số ở bảng nạp nên lệnh bù coi là «S16 đã có», không lấp từ S08 hay S10.

## 6. Bên đọc phía sau

| Bên đọc | Đổi không |
|---|---|
| Ô phủ và lưới của trang dự án Danh bạ | ô «Chưa vào danh bạ» đổi; 67 ô trống của lưới có số |
| Bản chiếu `v_chieu_units`, `v_toa_l4` lên cloud | không: migration 181 chặn số bù |
| `v_s16_gia_cdt` | không: đã đọc theo từng mã, chỉ S16 |
| Soát diện tích danh mục (`dien-tich-suy-ra`) | có thể: đọc `v_unit_thuoc_tinh` gồm cả số bù, nên căn được bù phòng ngủ vào trung vị theo toà và số phòng; hôm nay 32 nhóm lệch; E8 đếm trước, sau, tăng không quá 30 như DA81 |
| Nhãn «Chưa chốt loại hình» (DA81) | đổi cách đọc: theo lần thu mới nhất của từng mã |
| Dựng danh bạ S16 (`s16-dung`), S09 | ngoài phạm vi, vì đọc `v_s16_can` là mọi lần thu |
