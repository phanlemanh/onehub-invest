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
