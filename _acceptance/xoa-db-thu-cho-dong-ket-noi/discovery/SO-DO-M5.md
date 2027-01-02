# Số đo tái hiện trên Postgres thật (M5, 02/01/2027)

`chay-m5.sh` ở `bc060e575`, khe phu-4, 03:57:51Z tới 03:58:26Z, tải 1 phút 7,33 rồi 6,87, cụm dùng một lần.

| Nhánh | Vòng có lỗi rơi ngoài | Lỗi | Phiên còn mở lúc xoá | Xoá lâu nhất |
|---|---|---|---|---|
| tu-nhien: pool, nối thẳng | 0/200 | 0 | 1 | 141 ms |
| tre: pool, lời đóng trễ 300 ms | 10/10 | 50 lỗi 57P01 | 50 | 126 ms |
| client, cùng cổng trễ | 0/10 | 0 | 0 | 17 ms |
| bo-quen: pool không ai đóng | 0/2 (pool có người bắt lỗi) | 0 | 10 | 116 ms |

DB thử còn sót: 0.

- Nguyên nhân đúng như trên giấy: chỉ pool hở, và chỉ khi máy chủ xử lời đóng chậm hơn câu xoá.
- Tỉ lệ đỏ thật KHÔNG đo được: 0/200 vòng đỏ, chỉ một vòng thấy phiên chưa đóng. Trên CI mới có một lượt làm chứng.

# Lượt thử bản sửa (M5, 02/01/2027)

`luot-thu.sh` trên `f79faef4a` cộng hai tệp chưa commit (chính script này và `moc-ca.txt` nó sinh), khe phu-3, 04:23:47Z tới 04:25:23Z, tải 1 phút 8,53 rồi 9,28.
Đây là lượt thử trước khi chấm, không phải bằng chứng của Cổng.

| Phép | Bản mới | Bản cũ, cùng lượt |
|---|---|---|
| E1 pool đóng trễ 300 ms | 0/10 vòng đỏ, không sót, không phải cắt phiên | 10/10 vòng đỏ 57P01 |
| E2 pool không ai đóng | DB mất sau 5.509 ms, in đúng «còn 5 phiên» | cắt sau 115 ms, không in |
| E3 phiên đã đóng hết | trung vị 15 ms | 15 ms; bản chờ cố định 300 ms bị bắt |
| E4 bốn tệp test app | 2, 1, 11, 7 ca xanh, 0 bỏ qua, không sót DB, không lần nào phải cắt phiên | cùng số ca (mốc) |
