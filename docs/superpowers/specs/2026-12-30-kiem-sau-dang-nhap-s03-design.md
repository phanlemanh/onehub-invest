# VH6 báo có bài sau khi quét QR — thiết kế

Hàng VH6, tầng T3, dãy P5, mốc MSD5 (11/01). Chỉ thêm phần đọc; không đổi cách đăng nhập, gateway hay hook. Không migration, không lịch mới, không gọi model.

## Trang hôm nay sai ở đâu

| Chỗ | Vì sao | Căn cứ |
|---|---|---|
| «Đã kết nối» hiện khi kênh mất nối | `zaloLoginStatus` tìm chữ `connected`; `disconnected` cũng chứa chữ ấy | Chạy đúng biểu thức trên bốn dòng mẫu của kho: dòng `disconnected` ra «nối» |
| Báo xong trước khi quét | Trang hỏi trạng thái kênh, không hỏi lượt đăng nhập | Đọc mã |
| Có thể hiện mã QR cũ | `startZaloLogin` lấy tệp ảnh đang có, không so giờ | Đọc mã; tệp ảnh 28/12 19:38 vẫn còn trên đĩa |
| «Mã QR mới» trả lại mã đã chết | Tiến trình cũ còn sống tới khoảng 180 giây nên trang đọc lại tệp cũ, trong khi mã sống 100 giây | Đọc mã của trang, của lệnh đăng nhập và của thư viện |

## Số đo ngày 30/12, chỉ đọc nhật ký hook

- Lần quét 28/12: ảnh QR ghi 19:38:43, bài đầu vào kho 19:39:59, tức 1,3 phút. Nhịp tim 15 phút báo nối lại lúc 19:43. Vì vậy đọc dòng bài, không đọc nhịp tim.
- 21 ngày, 219.831 bài. Số phút phải chờ bài kế, lúc nhịp tim báo kênh nối:

| Khung giờ VN | Quá 10 phút | Quá 15 phút | Quá 30 phút |
|---|---|---|---|
| 07:00–21:59 | 0,5% | 0,5% | 0,4% |
| 22:00–06:59 | 8,2% (1–3 giờ: khoảng 15%) | 2,8% | 0,0% |

  Đã bỏ các đoạn nhịp tim báo rơi, nới 15 phút mỗi đầu. Đoạn rơi ngắn giữa hai nhịp có thể còn lẫn trong số ban ngày.
- Nhật ký 96 MB, không tự cắt.

## Cách làm

1. **Lượt đăng nhập.** `startZaloLogin` ghi giờ khởi, inode và cỡ nhật ký lúc bấm; khi tiến trình kết thúc thì ghi giờ, mã thoát hay tín hiệu vào đúng đối tượng của lượt, nghe cả
   sự kiện `error`. Mã 0 là đã đăng nhập, không bảo đảm kênh đã chạy lại: lệnh nuốt lỗi khi gateway không khởi được kênh. Lượt hỏng trước khi có mã không xoá mốc của lượt thành
   công trước đó.
2. **Mã QR.** Thư viện cho mã sống 100 giây rồi tự đổi mã trong bộ nhớ, còn tệp ảnh chỉ ghi một lần. Vì vậy ảnh chỉ trả trong 100 giây; «Mã QR mới» dừng tiến trình cũ, chờ nó thoát,
   rồi chạy lệnh mới. Hôm nay nút ấy trả lại đúng mã đã chết.
3. **Đọc bài.** Hàm thuần mới `app/src/lib/bai-dau-sau-dang-nhap.ts` nhận chữ nhật ký, mốc, tài khoản, giờ hiện tại; trả trạng thái theo thứ tự ở hợp đồng. Nhận dòng `post 202` có
   `accepted` từ 1 và đoạn ` account=<id> kev=off by=` đúng một lần. 23 trong 595.972 dòng `post 202` có `accepted` bằng 0, tức kho đã có bài ấy.
4. **Cửa sổ đọc.** Từ cỡ lúc bấm trở đi, tối đa 1 MB mỗi lần, giữ phần dòng dở. Chưa có mốc thì không dời chỗ đọc. Bài trong 30 giây trước mốc cũng tính, vì lệnh nhờ gateway chạy lại
   kênh trước khi thoát. 30 giây là chọn, chưa có số đo: nhật ký 28/12 không ghi giờ lệnh thoát.
5. **Trạng thái kênh.** Đọc đúng dòng của tài khoản, kể cả khi có tên trong ngoặc, tách phần sau dấu hai chấm cuối của nhãn theo dấu phẩy. Ba giá trị: nối, không nối, không biết.
6. **Chỗ đặt mã.** `zalo-admin.ts` vẫn chỉ nạp thư viện của Node, vì bốn bộ kiểm đã ký chép riêng tệp này đi chạy. Ghép hàm thuần ở `route.ts`.
7. **Màn.** Hộp QR và hàng tài khoản dùng chung một nhãn. Hỏi 3 giây một lần khi hộp mở, 10 giây khi đóng, hỏi tới hết 60 phút kể cả khi đã có bài (để nhãn tự mất đúng hạn và thấy lượt xin mã từ tab khác). Lúc mở trang hỏi mọi tài khoản.
8. **Runbook.** `docs/ops/de-xuat-van-hanh-on-dinh-1411.md` §6 bước 2 và 3 đổi theo chữ mới của trang.

Trạng thái nằm trong bộ nhớ của app, như tiến trình đăng nhập hôm nay. App khởi động lại thì mất.

## Chỗ khó đảo và cách lùi

Không ghi DB, không ghi tệp nào ngoài nhật ký thao tác đã có. Lùi bằng hoàn lại commit.

<!-- <<<UX-SPEC-TEMPLATE -->
## Đặc tả UX

### 1. Luồng

- Suôn sẻ: hàng tài khoản → «Đăng nhập QR» → quét → «Chờ bài đầu tiên» → «Bài mới đầu tiên lúc 19:39» (điểm ra: «Xong», nhãn ở lại hàng tài khoản)
- Biên: đóng hộp giữa chừng, tải lại trang, nhóm vắng ban đêm
- Lỗi & quay lại: chưa có mã, quét không thành → «Mã QR mới»; quá hạn → ba việc cần kiểm

### 2. Kiểm kê màn

| Màn | MỘT việc của màn | Vào từ / ra tới |
|---|---|---|
| Nguồn dữ liệu | Quản trị tài khoản thu và nhóm | thanh bên / Thu thập |

### 3. Bảng trạng thái

<!-- <<<UX-STATE-TABLE -->
| Trạng thái | Màn | Hiển thị gì | Người làm gì tiếp |
|---|---|---|---|
| ST-qr-cho-quet | Nguồn dữ liệu | mã QR, «Đang chờ quét» | quét bằng điện thoại |
| ST-qr-sinh-ma | Nguồn dữ liệu | khung chờ, «Đang xin mã QR» | chờ |
| ST-qr-het-han | Nguồn dữ liệu | «Mã đã hết hạn» | «Mã QR mới» |
| ST-qr-chua-co-ma | Nguồn dữ liệu | «Chưa có mã QR», lý do thường gặp | xem Thu thập hoặc «Mã QR mới» |
| ST-qr-chua-dang-nhap | Nguồn dữ liệu | «Chưa đăng nhập được» | «Mã QR mới» |
| ST-qr-cho-bai | Nguồn dữ liệu | «Chờ bài đầu tiên», giờ sẽ nhắc | chờ, đóng hộp được |
| ST-qr-co-bai | Nguồn dữ liệu | «Bài mới đầu tiên lúc 19:39» | xong |
| ST-qr-qua-han | Nguồn dữ liệu | «Chưa có bài sau 10 phút» hoặc 30 phút | ba việc cần kiểm |
| ST-qr-khong-vao-kho | Nguồn dữ liệu | «Bài tới máy, chưa vào kho» | kiểm dịch vụ nhận bài, không quét lại |
| ST-qr-mat-noi | Nguồn dữ liệu | «Mất kết nối» | xem Thu thập, làm theo runbook; không quét lại |
| ST-qr-khong-doc-duoc | Nguồn dữ liệu | «Không đọc được nhật ký» | xem Thu thập |
<!-- UX-STATE-TABLE>>> -->

### 4. Hành vi

- Nhãn đổi được đọc lên cho trình đọc màn hình (`role="status"`); hộp giữ phím Tab như hộp đang có.
- Ở 375 px nhãn xuống dòng dưới tên tài khoản, không cuộn ngang.

### 5. Xuất xứ component

| Component | Nấc (dùng / ghép / mở rộng / tạo) | Vì sao (1 dòng) |
|---|---|---|
| Dialog, Badge, Alert, Button, Item | dùng | đều đang có ở trang này hoặc trong bộ ReUI đã cài |
<!-- UX-SPEC-TEMPLATE>>> -->
