# HT117 ca gọi model không chờ máy chủ tên miền — thiết kế

Hàng HT117, tầng T2, dãy P5. Chỉ sửa một ca kiểm, không sửa mã chạy thật.

## Chuyện gì xảy ra

Ca «chưa nối được: nhận cổng đóng và tên miền không có…» ở `agent/tests/goi-model.test.ts` gọi `http://khong-co.invalid/` với hạn 5 giây rồi hỏi hàm
`laChuaNoi`: lỗi này có phải «chưa nối được tới máy chủ» không. Đêm 29/12, ca đỏ 2 trong 3 lượt trọn bộ trên M5, mỗi lần ở khoảng 5.013 ms, và một lần ở
BT34. Chạy lẻ thì đạt.

## Số đo ngày 30/12

Lượt đỏ thật trên M5, lượt ghim `repin-20261229T173130Z-97251`: ca đỏ ở dòng 78 sau 5.013,7 ms; câu hỏi `localhost` ở dòng 77 ngay trước đó đạt. Nhật ký hệ thống của
M5 (`log show`, dịch vụ `mDNSResponder`) cho đúng lượt tra ấy:

| Giờ | Việc |
|---|---|
| 00:36:47,19 | Ca hỏi `khong-co.invalid`; M5 gửi câu hỏi tới máy chủ tên miền IPv6 thứ nhất |
| 00:36:48,21 | Không ai trả lời, gửi lại |
| 00:36:50,26 và 00:36:51,31 | Chuyển sang máy chủ IPv6 thứ hai, hai lần, không trả lời |
| 00:36:53,36 | Chuyển sang máy chủ IPv4, có trả lời «không có tên này» sau 11 ms |

Tổng 6,2 giây, quá hạn 5 giây của ca. Đo thêm:

| Đo gì | Máy | Kết quả |
|---|---|---|
| Tên thường chưa ai tra, lúc mạng khoẻ | M5, Mac mini | 7–35 ms, `ENOTFOUND` của `getaddrinfo` |
| `khong-co.invalid`, lần đầu trong ngày | Mac mini | 3.086 ms; các lần sau 1 ms vì đã nằm trong bộ nhớ đệm |
| Hết hạn trước khi có trả lời | M5, Mac mini | `TimeoutError`, không có `cause`; `laChuaNoi` trả `false` |
| 5 tên thường, đếm truy vấn trong nhật ký hệ thống | M5 | 10 truy vấn ra máy chủ |
| 5 tên nhãn 64 ký tự, cùng cách đếm | M5 | 0 truy vấn, 0–5 ms, vẫn `ENOTFOUND` |
| Máy chủ tên miền trỏ vào địa chỉ không ai trả lời | hộp Debian trên M5 | `khong-co.invalid` 10.020 ms · nhãn 64 ký tự 3 ms |

`rang/do.mjs E1` chạy lại được phép đếm trong nhật ký và ca cũ đỏ vì quá giờ.

Nguyên nhân: ca phải chờ máy chủ tên miền của máy chạy. Khi máy chủ trả lời chậm hơn 5 giây, lỗi nhận về là quá giờ, không phải lỗi tên miền.

`laChuaNoi` không thiếu mã. Quá giờ thì không biết yêu cầu đã đi hay chưa, nên hàm cố ý không nhận là «chưa nối được» và lớp trần tiền giữ mức ước cao nhất.
HT87 đã ký hành vi này.

## Cách làm

Thay tên trong ca bằng tên có nhãn 64 ký tự. Tên miền chỉ cho mỗi nhãn tối đa 63 ký tự, nên `getaddrinfo` thật báo «không có» ngay trên máy, không hỏi máy chủ.
Thêm một câu kiểm lỗi đến từ `getaddrinfo`, để ca không xanh nhờ một lỗi khác. Hạn 5 giây và sáu câu hỏi còn lại giữ nguyên.

## Lối đã loại

- **Nới hạn:** máy chủ tên miền im hẳn thì 10 giây cũng không đủ, và quá giờ vẫn không phải lỗi tên miền.
- **Dựng lỗi bằng tay:** ca sẽ xanh cả khi Node đổi hình dạng lỗi thật.
- **Thay hàm tra tên bằng bản giả:** cùng nhược điểm, thêm phụ thuộc vào ruột của Node.
- **Cho `laChuaNoi` nhận cả quá giờ:** sai tiền, vì yêu cầu có thể đã đi.

## Giới hạn

- Trên macOS, tên mới vẫn mở một kết nối tới dịch vụ tra tên của máy, dù không gửi câu hỏi nào. Dịch vụ ấy treo hẳn thì ca vẫn có thể đỏ.
- Hai máy chủ tên miền IPv6 của M5 lúc trả lời lúc không là chuyện mạng của máy, hàng này không sửa.
- Trên Linux mới đo bằng `getent` trong hộp Debian. Lần chạy ca thật đầu tiên trên Linux là CI của PR.
- Khi máy chủ tên miền chậm hơn hạn của lời gọi thật, sổ tiền vẫn giữ mức ước cao nhất dù yêu cầu chưa đi. Đó là chiều an toàn HT87 đã chọn.
