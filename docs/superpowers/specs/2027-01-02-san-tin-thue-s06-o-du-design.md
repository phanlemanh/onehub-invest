# HT133 sàn tin thuê S06 ở ô đủ — thiết kế

Ngày 02/01/2027. Hồ sơ: `_acceptance/san-tin-thue-s06-o-du/`. Giám sát giao sáng 02/01, theo audit lộ trình lần 10.

## 1. Chỗ hở

Ô «đủ» của S06 có hai mức: ít nhất 5 vùng và ít nhất 25.000 tin bán. Không mức nào nhìn tin thuê. Từ 05:35 ngày 29/12 tin thuê nhà đất Hà Nội rơi từ
7.468 xuống 150 mỗi lượt. Sáng 02/01 ô ấy vẫn đạt (5 vùng, 29.461 tin bán) trong khi Hà Nội chỉ còn 700 tin thuê. Thước của mốc MSD1 đọc chính ô này.

## 2. Số đo

Nguồn: nhật ký quét S06 trên máy thu, dòng ghi số tin từng mục của từng lượt. Không mở DB. Từ 15/11 (lượt đầu sau khi bỏ trần 25 trang mỗi mục) tới sáng
02/01 có 97 lượt: 88 lượt thường trong 44 ngày và 9 lượt của sự cố. Trước 15/11 mỗi mục bị cắt ở 1.250 tin nên không so được.

Phân bố thường chỉ gồm lượt trọn: cả 44 ngày đều đủ hai lượt, mọi vùng đang bật đều có số, không ngày nào máy tắt hay thu dở. Lượt dở duy nhất là 14:06 ngày 30/12
(máy khởi động lại), nằm trong nhóm sự cố và chỉ có số của Hà Nội cùng một mục bán của TP.HCM.

| Mục tin thuê | Thấp nhất 14 ngày, 15–28/12 | Thấp nhất 44 ngày | Cao nhất | Chín lượt sự cố | Sáng 02/01 |
|---|---|---|---|---|---|
| Hà Nội, nhà đất | 5.276 | 4.481 | 7.468 | 50 – 1.350 | 700 |
| TP.HCM, nhà đất | 10.500 | 10.500 | 10.500 (trần lượt quét) | 10.500 | 10.500 |
| TP.HCM, căn hộ | 10.500 | 10.500 | 10.500 (trần lượt quét) | 10.184 – 10.500 | 10.184 |
| Đà Nẵng, nhà đất | 3.046 | 3.046 | 4.547 | 3.083 – 3.737 | 3.737 |
| Bình Dương, nhà đất | 3.429 | 3.117 | 5.229 | 4.683 – 5.229 | 5.229 |

Mục «nhà đất» của nguồn đã gồm căn hộ. Ở Hà Nội, Đà Nẵng, Bình Dương, số tin riêng biệt của cả thành phố lệch số tin mục nhà đất không quá 32 tin ở mọi lượt, nên
một mức cho mục nhà đất là đủ. TP.HCM thì mục nhà đất chạm trần 10.500, mục căn hộ thêm khoảng 9.200 tới 10.200 tin riêng, nên cần hai mức. Hải Phòng có 0 tới 10
tin thuê, Khánh Hoà 0: không đặt mức.

## 3. Áp ngược các mức

Mỗi hàng lấy một tỉ lệ của lượt thấp nhất trong 14 ngày 15–28/12, làm tròn xuống hàng trăm. «Oan» là một lượt thường trước 29/12 bị ghi lệch.

| Tỉ lệ | Hà Nội | TP.HCM nhà đất | TP.HCM căn hộ | Đà Nẵng | Bình Dương | Lượt oan trên 88 | Lượt sáng oan trên 44 | Lượt sự cố bắt được trên 9 |
|---|---|---|---|---|---|---|---|---|
| một nửa | 2.600 | 5.200 | 5.200 | 1.500 | 1.700 | 0 | 0 | 9 |
| **hai phần ba (đề nghị)** | **3.500** | **7.000** | **7.000** | **2.000** | **2.200** | **0** | **0** | **9** |
| 80% | 4.200 | 8.400 | 8.400 | 2.400 | 2.700 | 0 | 0 | 9 |
| 90% | 4.700 | 9.400 | 9.400 | 2.700 | 3.000 | 26 | 12 | 9 |
| bằng lượt thấp nhất | 5.200 | 10.500 | 10.500 | 3.000 | 3.400 | 52 | 26 | 9 |

Vì sao hai phần ba: nguồn tự lên xuống nhiều. Tin thuê Đà Nẵng giảm một phần ba từ 17/11 tới 28/12 mà không có lỗi nào. Một ngày lệch oan làm chuỗi bảy
ngày của MSD1 đếm lại từ đầu, và hạ mức thì cần lời Mạnh. Chưa có số nào của dịp Tết.

Cái giá: Hà Nội bình thường nay khoảng 7.400 tin, nên phải mất hơn một nửa thì ô mới lệch. Hụt nhỏ hơn là phần của HT121 báo khi một mục thu tụt hẳn.

## 4. Đổi gì

1. `pipeline/sql/470_chuan_dau_ra.sql` trả thêm năm số đo của S06: số tin thuê từng mục ở lượt quét đủ mới nhất của thành phố ấy, đọc từ ghi chú trong manifest
   đã lưu ở bảng bản thu đã nạp, kèm giờ của lượt. Luôn trả đủ năm dòng, số rỗng khi không có. Mã nguồn lọc qua `source_registry` như các câu sẵn có.
   **Bản nào là lượt quét đủ:** mọi bản thu S06 của thành phố, trừ bản có ghi chú bắt đầu bằng `thu-duoi` (bản đuôi) và bản có `hienSo` (bản số người bán). Bản quét
   thiếu ghi chú của một mục thì vẫn là lượt mới nhất và số của mục ấy là rỗng; không được lùi về bản trước.
2. `scripts/chuan-dau-ra/muc-chuan.json` thêm năm mức loại sàn cho S06, ghi lời duyệt của Mạnh. Viết sau khi Mạnh duyệt.
3. `scripts/chuan-dau-ra/xet.mjs` và `app/src/lib/so-thu-theo-ngay.ts` thêm tên tiếng Việt của năm thước, viết «TP HCM» vì nhãn không được có dấu chấm. Biểu đồ
   chọn đích danh tin bán làm đường chính của S06, không còn dựa vào thứ tự.

Không đổi luật xét: loại «sàn» đã có; số đo cũ hơn hạn tươi của nguồn, hay không có số, thì đã thành «không đo được».

**Vì sao đọc lượt mới nhất, không cộng 36 giờ như tin bán:** cửa sổ 36 giờ lúc 11:00 sáng gộp ba lượt. Ngày 29/12 nó còn hai lượt đủ của 28/12 nên vẫn đạt,
tới 30/12 mới lệch. Đọc lượt mới nhất thì lệch ngay 11:00 ngày 29/12.

**Vì sao mức cố định, không so với bốn lượt trước:** ngày 31/12 tin thuê Hà Nội lên 1.300 từ 700, cao hơn cả bốn lượt trước đó, nên phép so tương đối ghi «đạt» trong khi
còn thiếu khoảng 6.000 tin.

**Chỗ còn che được:** lượt sáng hỏng trọn thì không nạp bản nào, câu đo đọc lượt chiều hôm trước, còn trong hạn 36 giờ nên vẫn ra số ấy. Cảnh báo job hỏng đã có kêu ở
ca này. Siết hạn riêng cho năm thước là thêm một luật xét mới, không làm ở đây.

### Phép đo đã ký phải sửa theo

| Chỗ | Sửa gì |
|---|---|
| `scripts/chuan-dau-ra.test.mjs` bảng mức, khuôn năm | thêm năm dòng mức; lời duyệt nhận năm 2027 |
| cùng tệp, danh sách ca lật từng mức | thêm năm ca |
| `scripts/chuan-dau-ra-moi-dem.test.mjs` danh sách đóng hai thước của S06 | thành bảy thước |
| `scripts/chuan-dau-ra/fixtures/the-gioi-thu.mjs` | thêm bản quét tin thuê cho bốn thành phố |
| `_acceptance/chuan-dau-ra-moi-dem/rang/ban-cu.test.mjs` | cây mã cũ dùng câu đo và tệp mức của chính commit cũ |
| `app/tests/so-thu-theo-ngay.test.tsx` và dữ liệu dựng `so-thu-dong.mjs` | S06 có bảy thước; «và 1 số đo khác» thành 6 |

Ở BT34 chỉ phép đo đổi, hình biểu đồ không đổi; dòng chữ dưới hình S06 dài thêm năm số tin thuê.

**Ghim lại:** BT21, C2, BT34, và BT36 sửa phép đo E11 (không đổi phép đo, chỉ chung vùng). BT21, C2, BT34 đều có phép đo chạy trên dữ liệu thật của máy thu nên gom một lượt, một
đêm, trên máy thu, dưới khoá máy. Ước theo giờ từng lệnh của các lượt ghim 28–30/12: bộ test chung 52 phút, BT21 3, C2 25, BT36 9, BT34 4, tổng khoảng 95 phút. Phép nhìn bằng mắt
của BT34 chạy riêng khoảng 10 phút.

**Lịch ghim (giám sát phán 02/01):** trọn lượt trên Mac mini dưới khoá `s4`, trong khung 22:00 tới 02:50, trần 120 phút, nên khởi muộn nhất 00:50. Không tách bộ test sang M5: lượt ghim
của kit 3.12.0 chạy mọi bộ test và mọi phép đo trên cùng một máy, và pin thiếu một phép đo thì bị từ chối.

**Nhìn lại BT34 E9:** một tác tử mới chụp từ bản chạy trên M5. Thẻ bằng chứng của HT133 nêu năm số thêm ở dòng chữ dưới hình S06, kèm ảnh trước và sau.

## 5. Giờ giấc

- Bước đo chạy mỗi ngày một lần, từ 11:00. Gộp và kéo `main` trước 11:00 ngày 16/01 thì bảy ngày 17–23/01 đều được đo theo mức mới, đọc ngày 24/01.
- ZC43 S06 trang hỏng không mất cả mục phải chạy trước và có một lượt đủ, sớm nhất sáng 04/01. Hà Nội chưa hồi thì ô ghi lệch ngay ngày đầu và mốc MSD1 chưa đếm.
- Lùi: hoàn lại PR, kéo `main`. Không migration, không ghi DB.

## 6. Khác HT121 chỗ nào

| | HT133 sàn tin thuê S06 ở ô đủ | HT121 báo khi một mục thu tụt hẳn |
|---|---|---|
| Trả lời câu | Nguồn hôm nay có đạt chuẩn không | Có chuyện vừa xảy ra không |
| So với | Mức cố định, Mạnh duyệt | Bốn lượt ngay trước |
| Lúc nào | Mỗi ngày một lần, 11:00 | Trong vài phút sau mỗi lượt |
| Ai thấy | Trang Ops và thước MSD1 | Người nhận cảnh báo |
| Hụt 30–50% | Không thấy | Thấy |
| Hụt kéo dài nhiều tuần | Vẫn lệch | Cảnh báo giữ mở theo nền trước khi tụt |
